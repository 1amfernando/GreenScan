### 2026-12-30 (liegengebliebenes) - Nicht gemergte Arbeit geprüft, zwei Stücke auf main neu angelegt

**Gemessen gegen `main` `8e0e0c28` (v33.173); danach `ae2aabec` (v33.174) eingezogen, Konflikt nur in der Quiz-Antwort:**

| Zweig / PR | Warum nicht gemergt | In main | Fehlt | Empfehlung |
|---|---|---|---|---|
| #436 `ccr-ec8bbd66-mc9h8r` | Entwurf; seine vorläufige Nummer v33.140 ging am 23.12. an die Notfall-Erkennung; 4 Konfliktdateien | Von „Heute“ nur die gebündelte Liste (anderer Bau); Quiz-Fotos und „Wohnung \| Garten“ nicht | Ein Ort für die Pflanzen · „Heute“: Zurücknehmen, Zeile aufklappen, Glocke nur Mitteilungen · Fotos im Quiz · 59 Bildfragen (`docs/QUIZ-BILDFRAGEN.sql`) | **neu bauen** (gross) |
| #402 `claude/quiz-ein-urteil` | wartete darauf, mit #436 zusammen hinauszugehen | vorher nichts davon (4 Fälle in `quiz_check` rot) | nichts mehr: hier neu angelegt, ohne Konflikt | **übernommen**, PR verwerfen |
| #431 `claude/pilz-vertrauen-d09b03` | CI rot (neun Übersetzungsschlüssel, brett:2026-12-23-c8b2ae23), alter Stand | nichts | ersetzt durch `claude/pilz-hinweis` (selbst noch nicht in main); von dort bewusst weggelassen: Expertenknopf. Der Schritt „Verwechslungskandidat?“ fehlt auch dort | **verwerfen** |
| `claude/focused-volta-3uhkvp` | nie ein PR; Konflikte nach dem 23.12. | 0 der Fix-Commits (Zeilen und `git apply` gemessen) | alle; vergeben als Codex-Auftrag 28 (`docs/codex/AUFTRAEGE.md`), kein Codex-Branch dafür vorhanden | **übernehmen** durch Codex; hier nur 28g |
| `claude/scheibe-5b-plan-karte` | ist gemergt | alles (0 eigene Commits) | nichts | **verwerfen** |
| `ccr-5e705a36-jveaak` | ist gemergt | alles (0 eigene Commits) | nichts | **verwerfen** |
| `claude/quirky-newton-nsllvb` | ist gemergt | alles (0 eigene Commits) | nichts | **verwerfen** |

**Auf diesem Branch neu angelegt (ohne Versionsnummer, ohne Release-Zeile):**
- Tagesfrage: ein Urteil, eine Quote (aus #402). `quiz_check` nach dem Einziehen 31 von 31 mit Postgres; vorher gegen main 4 rot. Die doppelte Erklärung hat v33.174 schon behoben.
- 3D-Modell: sechs weitere Wörter gelten als Ess-Zusage (`699d084b`, Codex 28g). `modell3d_check` M4 auf main rot (Artischocke), danach grün.

Beim Bump braucht es einen Eintrag in `GS_RELEASES` für beide.

**Offen:** nichts
**Nicht geprüft:** ein echtes Telefon; eine echte Antwort eines angemeldeten Kontos; die 44 Punkte von focused-volta einzeln als Fehler auf main (nur, ob ihre Änderung da ist); `offline`, `scan`, `sensor` und `apk` nicht gefahren; `sicherheit` lief grün vor dem Einziehen von v33.174, nicht noch einmal danach.
