# Tauhain · Stand (neueste Zeile unten)

- 02.01.2027 · **M1**: alter Garten zieht um (V1 unverändert + Sicherung), Kapitel 1 mit Blumenweg öffnet die Wildblumenwiese; dort vier Felder (6 Arten, Blühzeit aus dem Katalog), Monatswahl, zwei Nisthilfen, vier Gäste mit Begründung; gespeichert und neu geöffnet. Geprüft: 15 Tests, Browser-Durchgang (Chromium 320/390/844/1280).

- 02.01.2027 · **M2**: Tempo begrenzt (Ernte-XP je Art 10 und je Tag 32, Aufträge 5, Truhe 10), Uhr-Rückstellung gibt keinen zweiten Tag; Jahreslauf mit 8 Profilen × 20 Varianten (`MESSUNG-JAHR.md`): alle Korridore getroffen, keine Doppelbelohnung, Wiese nie blockiert. 20 Tests und Browser-Durchgang grün.

- 02.01.2027 · **M3**: Landschaften sind jetzt Daten (`spiel/src/inhalt/gebiete.js`); Kapitel 3 «Wald» mit 8 Pilz- und Moosarten aus dem Katalog, Totholz oder Laubhaufen, 4 Gästen, Pilzpfad; Ortswechsel zwischen Garten, Wiese und Wald. 22 Tests, Browser-Durchgang und Jahreslauf grün (Wiese fertig ab Tag 22, Wald ab Tag 53 bei 5×10).

- 02.01.2027 · **Einbau in die App** (Fernandos Ja, 02.01.): Spielseite `assets/tauhain/1/`, Menü «Tauhain» und Menüsuche, Rückweg-Knopf, offline über `sw.js`, Spielstand übersteht Abmelden. Herkunft aller Grafik: `HERKUNFT.md` . Geprüft lokal: 22 Tests, `tests/durchgang.cjs`, `tests/einbau.cjs` (CSP aus `_headers`, offline, Abmelden). Versionssprung und PR folgen nach «push frei» des Koordinators (v33.186). **Danach Stopp bis 05.01., 09:00 UTC.**

- 02.01.2027 · **Aussehen von Codex** (Fernando: «Arbeite mit astra»): die gemalten Symbole aus dem Paket sind wieder drin, die Ersatz-SVG gelöscht; Vorher-Nachher bei 390 × 844 gegen das Paket verglichen. Spielseite jetzt 1,4 MB. Was an Grafik fehlt: `GRAFIK-WUNSCH.md`.

## Offen

- Ab **05.01.** (eigener Auftrag): Kapitel 4 und weiter; bei jeder Änderung am Spiel neuer Ordner `assets/tauhain/<n>/` (`werkzeug/ausliefern.mjs`, `index.html`, `sw.js`, Tafel in `robust_check`).
- Android-App: der Menüpunkt ist dort ausgeblendet, `android/build.sh` packt die Spielseite noch nicht ein.
- Tiergäste tragen nur Gruppennamen (Biene, Assel …): für Tierarten gibt es im Repo keine Quelle. Für die 60 Tiere braucht es eine oder Gruppennamen.
- Beim Gelegenheitsspieler liegt Stufe 90 nach einem Jahr; alles bleibt erreichbar, dauert aber gut anderthalb Jahre.
- Leerlauf rund 35 % der 30-Sekunden-Schritte: der Aufgabenpool und die Wochenprojekte fehlen noch.
- Danach: Kapitel 4 bis 12, die zwei Ereignisse je Landschaft, Katalog (150 Freischaltungen, 250 Arten, 60 Tiere …) mit maschinellem Katalogbericht, Aufgabenpool, Wochenprojekt, Offline/Einbau.
- Nicht geprüft: echte Geräte, iOS Safari, Bildrate, Speicher, Flugmodus, CSP von GreenScan.
- Fehlende Grafik: siehe `GRAFIK-WUNSCH.md`; Gäste-Marker sind System-Emoji.
