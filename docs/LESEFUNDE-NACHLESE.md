# Lese-Prüfung PR #382 (Nachlese S1+S2, v33.103) — 08.12.2026

Kopf `6f8dbbe`, Vergleich gegen main `805e841`. Zwei unabhängige Leser (Linse „Normalfall bleibt gleich“,
Linse „keine Warnung geht verloren, keine Entwarnung behauptet“), je Fund zwei Skeptiker, die ihn selbst
nachgestellt haben (Playwright, alt gegen neu, echte Funktionen, Netz und Speicher gestellt).

**Ergebnis: kein Blocker.** Normalfall unverändert (828 Detail-Ansichten, 0 Abweichungen; Lader, Favoriten,
Sammlungen, „weitere laden“; Wörterbücher ohne Prototyp nur per Eigenschaftszugriff; Laufzeit des Laders
bei leerem Speicher 5–6 ms → 0,1–0,2 ms). Warnungen: 130 Detail-Fälle (26 Warntexte × 5 Stufen), keine Stufenwarnung
verloren, keine Entwarnung als Zusage; `_gsLinaSicherheit` / `_gsLinaGiftGenannt` byte-gleich; Wikipedia-Härtung
(WK-2/4/5, G8) hielt.

## Funde (alle bestätigt; Schwere nach den Skeptikern)

| # | Fund | Schwere | Regression gegen main? | Wohin |
|---|---|---|---|---|
| N1 | **Scan-Chat-System-Prompt trägt „Essbar: true“ aus dem Rohfeld der KI**, wenn die Art nicht in der Liste steht — die Karte sagt für denselben Scan „❔ Essbar nicht geprüft“. `_gsScanChatGift` (index.html ~40250) → `openScanChat` / `sendScanChat`. Auf main stand „Essbar“ nicht im System-Prompt (die Kontext-Nachricht wurde in `sendScanChat` herausgefiltert). `_gsLinaSicherheit` greift hier nicht (Art ohne Eintrag, tox null). Die „0/5“-Entwarnung bei KI-Stufe 0 stand schon auf main; neu ist nur „Essbar: true“. NL-4 schreibt den Satz als erwarteten Wert fest — gegen die Regel der Karte ungemessen. | klein–wichtig (2 : 2) | ja, enger Fall | **A0** |
| N3 | **N3-Ausnahme schützt nur `tox ≥ 1` oder `toxic === true`**; eine KI-Warnung nur als Text (`warning` / `lookalike`, tox null oder 0) fällt weg, wenn eine Community- oder Listenart dasselbe Binomen trägt. Widerspruch zu R2 im selben PR (`!gsWarnungLeer(...)`) und zum Commit-Titel. Gleiche Bedingung steht in `_gsArtSchonDa` („warnt“) — beide Stellen ändern, sonst speichert `gsAutoEnrichNewSpecies` (≥ 75 %) den Steckbrief weiter nicht. Auf main fiel jeder dieser Fälle weg (4 von 4), N3 mildert das. `toxic` kommt über `_gsBelegAusScan` gar nicht an (nur `tox`). | klein (2 : 2) | nein | **A0** |
| N5 | Eine Art mit `toxic === true` ohne Stufe zeigt die Warnung nur im Beleg und im Filter, oben keine Stufenzeile. | klein | nein | A0 (optional) |
| N6 | Zwei widersprüchliche Toasts bei vollem Gerätespeicher („nur bis zum Neuladen“ und „ist gespeichert“). | klein | nein, vorbestehend | Brett |
| N7 | `_gsNormLat` streicht ein `x` mitten im Wort vor einem Leerzeichen (`.replace(/[×x]\s/g,' ')`, 18 Einträge, u. a. *Hedera helix* → „hedera heli“). Beidseitig gleich verfälscht, in den Fällen kein Fehlergebnis; Kollision nur denkbar. Nicht Teil des Diffs, aber `_gsLatTeile` / `_gsGattungInListe` / `_gsArtSchonDa` stützen sich neu darauf. Vorschlag: `/(^|\s)[×x]\s/g` + Fälle (*Hedera helix*, *Mentha × piperita*). | klein | nein | nächste Scheibe |
| N8 | Schnellpfad des Laders greift nur bei leeren Ablagen; mit bestätigten Listenarten-Scans bleibt der schwere Pfad (kein Gewinn, keine Regression). Aussage „Normalfall schneller“ gilt nur ohne gespeicherte Scans. | klein | nein | Text |
| N9 | Lina-Wächter (`_gsLinaGiftArten`) überspringt `_unverified` → eigene Arten mit KI-Warnung zählen nicht. Byte-gleich zu main, nicht schlimmer geworden. | info | nein | A1b prüft; Entscheidung Fernando |
| N10 | „Steckbrief“ → „KI-Antwort“ für alle Nutzer: prüfen, ob der Satz über `_t` / Phrasen-Sammlung läuft (fr/it/en/es). | info | — | A0 prüft (`i18n_check`) |
| N11 | Toter Zweig `_fremdText` in `gsTrainingAntwort` (R2-Frühausstieg greift vorher); `agg.` / `s.l.` nicht als Unterart-Kürzel; Diagnosefelder `geladen`/`entfernt` bei `unveraendert` sind Bestand statt Änderung. | info | nein | Brett |

## Entscheidung des Koordinators

N1 und N3 sind **keine Blocker**: keine Stufenwarnung geht verloren, die Karte behauptet keine Entwarnung, die
Lücken sind enger als auf main (dort fielen die Fälle ganz weg). Weil ein Push auf den Kopf die CI (~55 min)
und das Einmergen von #370 neu auslösen würde, gehen N1, N3 und N5 als **A0 an den Anfang von Scheibe A (v33.105)**
— als erste Änderung mit eigenen Fällen (Prompt-Text eines ungeprüften Pilzes mit `edible: true`; Text-Warnung gegen
gleichnamige Community-Art in `nimm` UND `_gsArtSchonDa`; je Gegenprobe). Das ist eine Bedingung für das Merge von A,
nicht für #382.
