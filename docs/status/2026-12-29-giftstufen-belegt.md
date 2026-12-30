### 2026-12-29 (giftstufen-belegt) - v33.176: Belegte Giftstufen für bekannte Giftpflanzen aus der Buch-Einlese

**Stand:** v33.176 (Zweig `claude/giftstufen-belegt`, Basis `ed6f84103d4a0fa3f1a6f1476d4998e7b686a500` = v33.172)
**Nachtrag 30.12. (CI zu #495, drei rote Fälle):**
- **Offline-Antwort:** „¿es venenosa la hiedra?“ brachte die Giftnummer. Dahinter steckte ein alter Fehler: Ohne Netz (oder wenn die KI ausfällt) nahm
  `getSmartAnswer` den ersten Eintrag, dessen Name irgendein Wort mit der Frage teilt, auch das „V“ aus „Schneebeere V“. Eine zweite Prüfung verwarf das meiste
  wieder, darum blieb Lina bei 1'926 von 3'377 Artnamen stumm; zu 16 von 358 giftigen Arten kam trotzdem eine harmlosere („Rehkopf-Schirmling“ → „Rötender
  Schirmling, essbar“), und hinter der Zeile „Wenn jemand etwas gegessen hat …“ sah sie die Karte gar nicht. Jetzt entscheidet allein der strenge Vergleich
  (`_gsArtDerFrage`): jeder der 3'377 Namen bekommt seine Karte; passen mehrere Arten („Nieswurz“, „Steinpilz oder Satansröhrling“), die giftigste mit einem Satz dazu.
  Alt gegen neu über 4'540 Fragen: keine Karte ging verloren, 38 nennen eine tiefere Stufe, jedes Mal weil nun genau die gefragte Art dasteht. Fall N1m, auf v33.174 rot.
- **Prüfstand:** Die Feier „Level Up!“ fiel wegen der Punkte aus einem neuen Fall in den Kamera-Fall; `robust_check` zeigt sie nicht mehr.
- **Notiz:** die Nummer steht jetzt in der Überschrift.

**Offen:** brett:2026-12-29-6f1a0b15, brett:2026-12-29-6f1a0b16, brett:2026-12-30-6f1a0b1d
**Nicht geprüft:** ein echtes Telefon; keine Fachperson hat die Warnsätze gelesen. (Die Fälle, die beim Bauen niemand fahren konnte, sind nachgemessen, siehe unten.)
**Schliesst:** brett:2026-12-23-b520a232 (= Codex-Auftrag 25 „Giftpflanzen in die Liste")

## Worum es ging

Die Artenliste führt 1'409 Einträge aus einem eingescannten Bestimmungsbuch. Seit v33.172 sagt die App
dort „Einstufung offen" und „Nicht essen" — aber unter ihnen stehen **bekannte Giftpflanzen**: Tabak,
Kaiserkrone, Goldlupine, Besenginster, Gelbe Narzisse, Pestwurz, Gnadenkraut. Sie alle standen auf
Stufe 0, ohne Warnsatz. „Nicht geprüft" ist für eine Pflanze, deren Giftigkeit seit Jahrzehnten
dokumentiert ist, zu wenig.

## Was jetzt drin steht

**118 Einträge tragen eine belegte Stufe und einen eigenen Warnsatz.** Je Eintrag nennt
`docs/GIFTSTUFEN-BUCH.md` die Quelle, die sie trägt, und EINE Tabelle leitet aus dem Wortlaut der Quelle
die Stufe ab.

| Stufe | Einträge | Beispiele |
|---|---|---|
| 1 · Leicht giftig | 30 | Hartheu (7 Arten), Träubel, Läusekraut, Platterbse (9 Arten) |
| 2 · Mässig giftig | 57 | Schwertlilie (7), Braunwurz (7), Seide (6), Pestwurz, Ochsenzunge, Geissblatt |
| 3 · Giftig | 20 | Besenginster, Robinie, Kronwicke, Kreuzdorn, Rainweide (Liguster), Schachbrettblume, Narzisse |
| 4 · Stark giftig | 7 | Goldlupine, Winterling, Gnadenkraut, Giftlattich, Spitzklette (3) |
| 5 · Tödlich giftig | 4 | Virginischer Tabak, Bauern-Tabak, *N. latissima*, Weisse Lupine |

**Nicht eingestuft:** 9 geprüfte Einträge bleiben auf Stufe 0, weil keine tragfähige Quelle etwas sagt
oder eine gute Quelle sie ungiftig nennt (FD0956, FD0965, FD0966, FD0992, FD0994, FD0998, FD1106,
FD1186, FD0842). Sie bleiben „Einstufung offen" und sagen weiter „Nicht essen".

## Wie geprüft wurde

Je Gruppe ein Rechercheur, danach ein **unabhängiger Gegenprüfer**, der jede genannte Quelle selbst
geöffnet und versucht hat, die Aussage zu widerlegen. Ergebnis: **110 × „hält", 8 × „hält mit Änderung",
0 × widerlegt**. Fünf Stufen wurden vom Gegenprüfer **angehoben** (FD0210, FD0212, FD0660, FD0661 je +1;
FD1231 Pestwurz von 2 auf 3), **keine gesenkt**. Bei dünnem Beleg gilt die tiefere Stufe — mit Warnsatz.

Jeder Warnsatz enthält „nicht essen" und die Nummer 145 (Tox Info Suisse), ist höchstens 150 Zeichen lang,
beginnt nicht mit „Kein" und benutzt keines der Wörter, die `GS_SAISON_SCHUTZ` als Naturschutz liest.
Längster Satz: 143 Zeichen.

## Was am Code geändert wurde

1. **`data/plants.v1.js`** — 118 Einträge: `tox`, `toxic` (ab Stufe 2), eigener `warning`, und statt des
   Vorlagensatzes der Satz „Keine Verwendung — dieser Eintrag ist als giftig eingestuft.". `edible`
   stand schon überall auf `false` und bleibt es. Neue Adresse an 8 Stellen, zusammen mit den Doppelgängern
   `?v=23`, Prüfsumme `e54eee2cebaa722c` in der Tafel von `robust_check`.
2. **`index.html`, `gsArtenKorrigieren`** — der Block, der das Verwendungsversprechen wegnimmt, greift
   jetzt **ab Stufe 1** und bei **beiden** Vorlagensätzen (vorher nur ab Stufe 2 und nur beim Kraut-Satz).
   Das ist ein Schutz für den nächsten Eintrag: gemessen trifft die Ausweitung auf dem heutigen Stand
   **genau 0 fremde Einträge**. Die Daten sagen es seit diesem Paket selbst.

## Prüfstände

- **Neu:** `robust_check` „Giftlinie · Daten · jede Art mit belegter Giftstufe traegt sie auch". Tafel mit
  118 Mindeststufen (nur `>=`, höher darf jederzeit jemand gehen), Wortregeln des Warnsatzes, und —
  nachdem der Lader der App wörtlich auf die echte Datei angewandt wurde — keine Verwendungszusage und
  kein „ungeprüft" mehr. Dazu drei Gegenproben (alter Zustand, Warnsatz mit Schutzwort, Laderprobe).
  **Gemessen: auf `main` (ed6f8410) rot mit 123 Verstössen, auf der Änderung grün.**
- **Nachgezogen:** `scan_check` NG26 prüft die 26 Baum-Einträge jetzt in zwei Töpfen — 18 ungeprüft, 8 mit
  belegter Stufe ab 2 und Warnsatz; „Ungiftig" darf weiterhin bei keinem der 26 stehen. Die Zahl der
  ungeprüften Einlese-Einträge ist 1'291 statt 1'409 (= 1'409 − 118).
- **Nachgezogen:** `scan_check` NG2 nimmt als Beispiel für „nie geprüft" vier Einträge, die es geblieben
  sind (FD0667, FD0719, FD0809, FD0353 statt FD1076, FD0204, FD0964, FD0991; im Chat das Salzkraut), und prüft **zusätzlich**,
  dass eine Pflanze mit belegter Stufe auf Karte, im Chat und offline den Gift-Satz zeigt.
- **Unverändert grün:** `robust_check` „kein Eintrag ab Stufe 3 nennt in uses eine Zubereitung" (310 → 341
  Einträge ab Stufe 3, 0 Verstösse).

## Nachgemessen am 29.12. (beide Giftpakete zusammen, `claude/giftpflanzen-warnen`)

Alle 175 Prüffälle, die eine geänderte Art nennen, liefen im WebKit-Messplatz auf v33.172 und auf diesem Stand (`robust`, `nutzersicht`, `save`,
`kalender`, `planer`, `sensor`, `scan`; Uhr auf den 1.9.2025 gestellt, wo der Prüfstand das tut). **Nur mit diesem Paket rot: 0.** 12 kann der Messplatz auf
beiden Ständen nicht herstellen (voller Speicher, dunkles Bild, Beispieldaten im Kalender); dort sagt die CI das letzte Wort.

**In den Daten wurde nichts milder, in der Wirkung an einer Stelle schon.** Gefunden hat es der Vergleich, nicht das Lesen:

- **Hahnenfuss:** „Ja, Hahnenfussblätter kannst du essen“ bekam keine Warnung mehr. Vier Wasser-Hahnenfüsse heissen in der Buch-Einlese nur „Hahnenfuß“
  und tragen jetzt Stufe 1; damit galt der Name in Linas Gegenprobe als geprüft harmlos. Buch-Einträge sprechen dort jetzt nicht mehr gegen eine
  Warnung (`_gsLinaGiftArten`). Gemessen über alle Muster: gegen v33.172 fehlt keines, 48 kamen dazu, alle von den neu belegten Arten.
- **Lattich, Wacholder, Sumach, Mohn:** Sechs Einträge trugen nur den Gattungsnamen. „Lattich“, in der Schweiz ein Salat, führte darum zum Giftlattich
  (Stufe 4), „Wacholder“ zum Zwerg-Wacholder. Sie heissen jetzt, wie die Art heisst: Giftlattich, Zwerg-Wacholder, Virginischer Wacholder,
  Perückenstrauch, Gelber und Roter Hornmohn. An der Stufe ändert das nichts.
- **Porree und Spargel:** Ihre wilden Schwestern nennen jetzt Herbstzeitlose und Nieswurz. Damit galt auch das Gemüse im Beet als „nur ansehen“, und
  im Januar stand an 10 von 31 Tagen dieselbe Schwarzwurzel im Saison-Tipp. Bei einem Gemüse zählt jetzt sein eigener Eintrag (`_gsFundArtRechnen`),
  wie es `_gsSaisonMarke` für die Rückrichtung schon hielt. Gemessen an allen 1'144 essbaren Namen in 12 Monaten gegen v33.172: 0 lockerer, 35
  strenger, durch diese Regel ändern sich genau zwei. Der Nüsslisalat warnt selbst und bleibt „nur ansehen“.

**Neue Wächter:** Lina 11 kennt „Lattich“, „Wacholderbeeren“ und „Sumach“ als Lebensmittel und „Giftlattich“ und „Tabakblätter“ als Gift; HS10 kennt
Porree, Spargel, ihre wilden Schwestern und den Nüsslisalat.

**Beispiele nachgezogen:** NG1 (Tabak galt als „nie geprüft“), NG2 (las im Chat über den Satz hinaus), Lina 26 (am Deckel bleibt jetzt die Aussage
ganz), `nutzersicht_check` E22 (der Spitzwegerich nennt neu den Fingerhut, das harmlose Beispiel ist jetzt die Hängebirke), Lina 18 (Sauerampfer und
Spitzwegerich sind „nur ansehen“; dafür Labkraut und Katzenminze), Lina 20 und 21b (die Rosskastanie warnt jetzt zu Recht; „ß“ und „ss“ sind ein Name).

**Dabei gefunden und behoben (`_gsLinaNamenVor`):** Linas Zeile zur Artenliste hat einen Deckel. Seit v33.172 werden dafür die Namen gekürzt, aber nur
dort, wo sich die Arten widersprechen. Waren sie sich einig, riss der Deckel hinten ab: bei „Schneeglöckchen“ mitten in „nicht geprüft“, bei
Tierfragen zu 20 Namen am Rat, nachzufragen. Jetzt gilt die Regel in allen Zweigen; über alle 3'372 Namen und drei Frageformen ist die Aussage ganz.

## Nach der Gegenlese (29.12., abends)

Eine unabhängige Gegenlese fand acht Punkte. Alle sind behoben:

- **Die Suche wurde leiser:** „Hahnenfuss“ zeigte zuerst einen Wasserhahnenfuss mit Stufe 1 statt einen mit Stufe 3, denn alle 13 Karten heissen gleich. Bei gleichem
  Namen steht jetzt der gepflegte Eintrag zuerst, dann der giftigere.
- **Roh bleibt roh:** Eine belegte Stufe macht aus einem Buch-Rohling keinen gepflegten Eintrag. Das Quiz fragte „Wann hat Schneeglöckchen Hauptsaison?“ und wertete „Ganzjährig“ als
  richtig; unter 20 Rohtexten fehlte „nicht geprüft“. Der Lader setzt den Merker jetzt auch bei ihnen, das Quiz lässt sie aus.
- **Dieselbe Art, zwei Stufen:** 17 Einträge unter heutigem Namen standen tiefer (Pestwurz 1 statt 3, Perückenstrauch „Keine bekannten Risiken“). Sie sind angehoben.
- **Falsche Namen:** „Diptam“ war der Götterbaum, „Kaiserkrone“ die Schachbrettblume, „Mohn“ der Saat-Mohn.
- **FD0842 (Felsenmispel)** ist wieder „nicht geprüft“: eine einzige Quelle, und unter dem heutigen Namen stehen essbare Früchte in der Liste.
- **Sätze:** „Ähnliche Wildpflanzen können essbar sein“ steht bei keiner Giftpflanze mehr. Der Acker-Gauchheil heisst „giftig“ statt „schwach giftig“ (die Liste führt ihn mit
  Stufe 2), und beim Parasol steht der tödliche Rehkopf-Schirmling wieder dabei.

Neuer Fall `scan_check` GB1; `robust_check` „Giftlinie · Daten“ vergleicht zusätzlich die heutigen Namen.

## Grenzen

- Für Stufe 5 bei Bauern-Tabak (FD1075) gibt es keinen Todesfall unter genau diesem Namen; sie stützt sich
  auf dasselbe Gift wie beim Virginischen Tabak. Wer einen eigenen Todesfall verlangt, setzt 4.
- FD1074 (Giftbeere) trägt nur die Einstufung einer Tier-Datenbank; Vergiftungen beim Menschen sind nicht
  belegt. Darum 2 und nicht 3.
- Keine Fachperson (VAPKO, Tox Info Suisse) hat die 118 Warnsätze gelesen.
