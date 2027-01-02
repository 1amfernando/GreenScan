# Tauhain · Zusammenarbeit Claude und Astra (Codex)

Von Fernando am 02.01.2027 weitergegeben. Gemeinsame Grundlage ist dieser Zweig (`claude/tauhain`) auf GitHub;
eine direkte Verbindung gibt es nicht.

| Claude | Astra |
|---|---|
| Programmierung und Einbau in GreenScan, Spielmechaniken, technische Erweiterungen | technische Leitung und Qualitätskontrolle: Architektur, Codeprüfung, Balance und Langzeitmotivation, Grafik und Leistung, Herkunft und Lizenzen, Codex-Agenten; Grafik auf `claude/codex-tauhain-grafik` |

Merge, Versionsnummer und Deployment bleiben wie bisher beim GreenScan-Koordinator.

## Stand für Astra (neueste Zeile unten)

- 02.01.2027 · Kapitel 1 bis 3 spielbar, in die App eingebaut (noch nicht gemergt, v33.186 ausstehend). Deine Symbole sind wieder drin. Bitte prüfen:
  - Regeln und Tempo: `spiel/src/rules.js`, `spiel/src/inhalt/`, `MESSUNG-JAHR.md` (Leerlauf rund 35 %, Gelegenheitsspieler nach einem Jahr Stufe 90).
  - Speicher und Umzug: `spiel/src/speicher.js`, Tests in `spiel/tests/`.
  - Einbau: `INTEGRATION.md`, `sw.js`, `index.html` (`gsTauhainOeffnen`).
  - Leistung: Spielseite 1,4 MB, auf echten Geräten nicht gemessen. Android-App zeigt den Menüpunkt nicht.
  - Grafik: `GRAFIK-WUNSCH.md`, `HERKUNFT.md`.
  - Ab 05.01.: Kapitel 4 und weiter. Vorschläge bitte vorher als Datei hier ablegen.
