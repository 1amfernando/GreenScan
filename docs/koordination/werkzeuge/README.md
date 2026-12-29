# Messwerkzeuge der Koordination (Stand 29.12.2026)

Gebaut für die Gift-/Notfall-Prüfung („nur der neue Code, gezielt, mit Gegenprobe“, Prüfregel 13.12.2026). Kein Teil der App.

**Satz-Vergleich main ↔ Kopf (Notfall-Erkennung):**
```
export GS_PW=/opt/node-tools/node_modules/playwright TZ=UTC
git worktree add --detach <ort>/main origin/main ; git worktree add --detach <ort>/kopf <Kopf-ID>
node docs/koordination/werkzeuge/stufe.js <saetze.json> <ort>/main <ort>/kopf [ausgabe.json]
```
`LEISER` = `main` dringend, Kopf nicht (ein verlorener Notruf?), `LAUTER` = neu dringend (Fehlalarm? jeden einzeln lesen), `NURFRAGE_NEU_TRUE` = die Nur-Frage-Beruhigung greift neu. Ein Browser zugleich (eine Maschine für alle Sitzungen).

**Geschützte Funktionen byte-gleich?** `node geschuetzt.js <main/index.html> <kopf/index.html> _gsArtAnzeige _gsVorsichtigste gsMatchScanToDb _gsNotfallStufe …` (braucht `acorn` unter `/opt/node-tools/node_modules`).

**Satzmengen** (`saetze/`): `gegenlese_saetze.json` (148 Sätze der Funde zu #489), `kuebel_runden_30820.json.gz` (`gunzip -k`, 30'820 Sätze der drei Kübel-Gegenlesen), `notfall_neu.json` (52 frische Notfallsätze, 6 Sprachen), `harmlos_neu.json` (69 harmlose Sätze mit denselben Wörtern), `garten_neu.json` / `putz_laut.json` / `putz_ruhig.json` („weggeputzt“ in Gartenarbeit vs. Tier/Kind).
Lehre: eine frische Satzmenge schreibt, wer den Code noch nicht gesehen hat; nach einem Fund kommen die gefundenen Sätze als feste Menge dazu.
