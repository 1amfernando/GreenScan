### 2026-12-24 - ohne Nummer: Der Scan-Verlauf nennt eine tödlich giftige Art „Tödlich giftig“

**Anlass:** Brett 852d. Die Scan-Karte nennt Stufe 5 „Tödlich giftig“, der Verlauf nannte sie „Stark giftig“.

**Geändert:** nur Stufe 5 in `openScanHistoryDetail`. Das Wort kommt aus `_gsToxWort` (v33.149), also in fr/it/en/es dasselbe wie auf der Karte.

**Bleibt so:** Bei Stufe 2 und 3 nennt der Verlauf das stärkere Wort als die Karte. Angleichen hiesse abschwächen, das entscheidet Fernando.

**Geprüft:** `scan_check` SL35 (vorher rot) · `i18n_check`.

**Offen:** nichts
**Nicht geprüft:** die Übersetzungen selbst; sie liegen in der Datenbank.
