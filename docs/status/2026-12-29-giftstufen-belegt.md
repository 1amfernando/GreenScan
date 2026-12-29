# 2026-12-29 — Belegte Giftstufen für bekannte Giftpflanzen aus der Buch-Einlese

**Stand:** v33.NNN (Zweig `claude/giftstufen-belegt`, Basis `ed6f84103d4a0fa3f1a6f1476d4998e7b686a500` = v33.172)
**Offen:** brett:2026-12-29-6f1a0b15, brett:2026-12-29-6f1a0b16
**Nicht geprüft:** Der lokale Läufer braucht am Rechner eine Freigabe, die beim Bauen niemand erteilen konnte — gemessen sind nur die Fälle ohne Browser (beide `robust_check`-Gift-Fälle, Syntax aller geänderten Dateien, Prüfsumme und Adresse, Brett-Regeln). Nicht lokal gemessen: `scan_check` NG2/NG26 und die übrigen Reihen, `offline_check` 23b, `nutzersicht_check` E9, `data_check`; ebenso ungeprüft: keine Fachperson (VAPKO, Tox Info Suisse) hat die 119 Warnsätze gelesen.
**Schliesst:** brett:2026-12-23-b520a232 (= Codex-Auftrag 25 „Giftpflanzen in die Liste")

## Worum es ging

Die Artenliste führt 1'409 Einträge aus einem eingescannten Bestimmungsbuch. Seit v33.172 sagt die App
dort „Einstufung offen" und „Nicht essen" — aber unter ihnen stehen **bekannte Giftpflanzen**: Tabak,
Kaiserkrone, Goldlupine, Besenginster, Gelbe Narzisse, Pestwurz, Gnadenkraut. Sie alle standen auf
Stufe 0, ohne Warnsatz. „Nicht geprüft" ist für eine Pflanze, deren Giftigkeit seit Jahrzehnten
dokumentiert ist, zu wenig.

## Was jetzt drin steht

**119 Einträge tragen eine belegte Stufe und einen eigenen Warnsatz.** Je Eintrag nennt
`docs/GIFTSTUFEN-BUCH.md` die Quelle, die sie trägt, und EINE Tabelle leitet aus dem Wortlaut der Quelle
die Stufe ab.

| Stufe | Einträge | Beispiele |
|---|---|---|
| 1 · Leicht giftig | 31 | Hartheu (7 Arten), Träubel, Läusekraut, Platterbse (9 Arten) |
| 2 · Mässig giftig | 57 | Schwertlilie (7), Braunwurz (7), Seide (6), Pestwurz, Ochsenzunge, Geissblatt |
| 3 · Giftig | 20 | Besenginster, Robinie, Kronwicke, Kreuzdorn, Rainweide (Liguster), Kaiserkrone, Narzisse |
| 4 · Stark giftig | 7 | Goldlupine, Winterling, Gnadenkraut, Giftlattich, Spitzklette (3) |
| 5 · Tödlich giftig | 4 | Virginischer Tabak, Bauern-Tabak, *N. latissima*, Weisse Lupine |

**Nicht eingestuft:** 8 geprüfte Einträge bleiben auf Stufe 0, weil keine tragfähige Quelle etwas sagt
oder eine gute Quelle sie ungiftig nennt (FD0956, FD0965, FD0966, FD0992, FD0994, FD0998, FD1106,
FD1186). Sie bleiben „Einstufung offen" und sagen weiter „Nicht essen".

## Wie geprüft wurde

Je Gruppe ein Rechercheur, danach ein **unabhängiger Gegenprüfer**, der jede genannte Quelle selbst
geöffnet und versucht hat, die Aussage zu widerlegen. Ergebnis: **110 × „hält", 8 × „hält mit Änderung",
0 × widerlegt**. Fünf Stufen wurden vom Gegenprüfer **angehoben** (FD0210, FD0212, FD0660, FD0661 je +1;
FD1231 Pestwurz von 2 auf 3), **keine gesenkt**. Bei dünnem Beleg gilt die tiefere Stufe — mit Warnsatz.

Jeder Warnsatz enthält „nicht essen" und die Nummer 145 (Tox Info Suisse), ist höchstens 150 Zeichen lang,
beginnt nicht mit „Kein" und benutzt keines der Wörter, die `GS_SAISON_SCHUTZ` als Naturschutz liest.
Längster Satz: 143 Zeichen.

## Was am Code geändert wurde

1. **`data/plants.v1.js`** — 119 Einträge: `tox`, `toxic` (ab Stufe 2), eigener `warning`, und statt des
   Vorlagensatzes der Satz „Keine Verwendung — dieser Eintrag ist als giftig eingestuft.". `edible`
   stand schon überall auf `false` und bleibt es. Neue Adresse `?v=22` an 8 Stellen, Prüfsumme
   `d064eed727ecad3b` in der Tafel von `robust_check`.
2. **`index.html`, `gsArtenKorrigieren`** — der Block, der das Verwendungsversprechen wegnimmt, greift
   jetzt **ab Stufe 1** und bei **beiden** Vorlagensätzen (vorher nur ab Stufe 2 und nur beim Kraut-Satz).
   Das ist ein Schutz für den nächsten Eintrag: gemessen trifft die Ausweitung auf dem heutigen Stand
   **genau 0 fremde Einträge**. Die Daten sagen es seit diesem Paket selbst.

## Prüfstände

- **Neu:** `robust_check` „Giftlinie · Daten · jede Art mit belegter Giftstufe traegt sie auch". Tafel mit
  119 Mindeststufen (nur `>=`, höher darf jederzeit jemand gehen), Wortregeln des Warnsatzes, und —
  nachdem der Lader der App wörtlich auf die echte Datei angewandt wurde — keine Verwendungszusage und
  kein „ungeprüft" mehr. Dazu drei Gegenproben (alter Zustand, Warnsatz mit Schutzwort, Laderprobe).
  **Gemessen: auf `main` (ed6f8410) rot mit 123 Verstössen, auf der Änderung grün.**
- **Nachgezogen:** `scan_check` NG26 prüft die 26 Baum-Einträge jetzt in zwei Töpfen — 18 ungeprüft, 8 mit
  belegter Stufe ab 2 und Warnsatz; „Ungiftig" darf weiterhin bei keinem der 26 stehen. Die Zahl der
  ungeprüften Einlese-Einträge ist 1'290 statt 1'409 (= 1'409 − 119).
- **Nachgezogen:** `scan_check` NG2 nimmt als Beispiel für „nie geprüft" vier Einträge, die es geblieben
  sind (FD0667, FD0719, FD0809, FD0353 statt FD1076, FD0204, FD0964, FD0991), und prüft **zusätzlich**,
  dass eine Pflanze mit belegter Stufe auf Karte, im Chat und offline den Gift-Satz zeigt.
- **Unverändert grün:** `robust_check` „kein Eintrag ab Stufe 3 nennt in uses eine Zubereitung" (310 → 341
  Einträge ab Stufe 3, 0 Verstösse).

## Was noch nicht geprüft ist

Der lokale Läufer braucht am Rechner eine Freigabe, die beim Bauen niemand erteilen konnte. Gemessen sind
darum nur die Fälle, die **ohne Browser** laufen (die beiden `robust_check`-Gift-Fälle, Syntax aller
geänderten Dateien, Prüfsumme und Adresse). **Nicht lokal gemessen:** `scan_check` NG2/NG26 und die
übrigen Reihen, `offline_check` 23b, `nutzersicht_check` E9, `data_check`. Die volle Reihe macht die CI.

## Grenzen

- Für Stufe 5 bei Bauern-Tabak (FD1075) gibt es keinen Todesfall unter genau diesem Namen; sie stützt sich
  auf dasselbe Gift wie beim Virginischen Tabak. Wer einen eigenen Todesfall verlangt, setzt 4.
- FD1074 (Giftbeere) trägt nur die Einstufung einer Tier-Datenbank; Vergiftungen beim Menschen sind nicht
  belegt. Darum 2 und nicht 3.
- FD0842 (Felsenmispel) stammt aus dem Codex-Fund, hat **eine** Quelle und keine zweite Gegenprüfung —
  darum die unterste Stufe.
- Keine Fachperson (VAPKO, Tox Info Suisse) hat die 119 Warnsätze gelesen.
