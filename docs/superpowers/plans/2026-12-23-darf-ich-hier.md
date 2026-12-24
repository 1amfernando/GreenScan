# Darf-ich-hier-Ampel Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Auf der Karte zeigt ein Knopf, was am angetippten Punkt gilt, ohne je eine Erlaubnis zu geben.

**Architecture:** Eine reine Auswertefunktion (Antwort + Datum → Zustand), davor eine Abfrage bei `api3.geo.admin.ch`, dahinter ein Block im Karten-Popup von `gsCreateMap`. Alles in `index.html`.

**Tech Stack:** Vanilla JS, Leaflet, GeoAdmin `identify`, Playwright-Prüfstand.

**Spec:** `docs/superpowers/specs/2026-12-23-darf-ich-hier-design.md` (freigegeben am 23.12.2026)

## Global Constraints
- Zustände: `rot`, `gelb`, `grau`, `unklar` („nicht prüfbar“). Kein Grün.
- Gesendet wird erst auf den Knopfdruck. Neben dem Knopf: „Der genaue Punkt geht an swisstopo.“
- Grau sagt: „Nichts gefunden. Das ist keine Erlaubnis.“
- Jede Antwort: „Kantonale Schontage und Höchstmengen sind nicht geprüft“ und die Quelle.
- Serverwerte durch `escHtml`, Links durch `_gsSafeLink`; neue Texte als `_t`-Schlüssel in `GS_I18N_JS_STRINGS`.
- Enthält der PR App-Code, verliert sein Titel `[CF-Pages-Skip]` (sonst geht der Merge nie live).

## Review Focus
1. Offline, HTTP 400, unlesbares JSON → `unklar`, nie `grau`.
2. Punkt ausserhalb der Schweiz (kein Kanton) → `unklar`.
3. Zweiter Punkt angetippt, bevor die erste Antwort kommt → alte Antwort verworfen.
4. Schiessanzeige ohne Datum, oder heute nicht in der Liste → `gelb`, nie `grau`.
5. Datum um Mitternacht: „heute“ ist der Tag in `Europe/Zurich`.

---

### Task 1: Bedingungen lesen und Schiesszeiten messen
**Files:** Modify: die Spec (Abschnitt „Vor dem Bau zu klären“)
- [ ] FSDI-Nutzungsbedingungen im Wortlaut lesen (Abfrage-Grenze, Quellenangabe). Sind die Hosts gesperrt: Freigabe beantragen; ohne Wortlaut nicht ausliefern.
- [ ] An einem Objekt mit `kein_schiessen: false` das Format von `zeit_von`/`zeit_bis` messen.
- [ ] Ergebnis in die Spec, Commit.

### Task 2: Auswertung
**Files:** Modify: `index.html` (neben `gsCreateMap`) · Test: Create `scripts/sicherheit/96_darf_ich_hier.js` (Form wie `97_empfaenger.js`)
**Interfaces — Produces:** `_gsDihAuswerten(results, heute)`; `results` = `[{layerBodId, attributes}]` oder `null`; `heute` = `'TT.MM.JJJJ'`;
Rückgabe `{zustand, kanton, gebiete:[{art, name, link, zeiten}]}`.
`zeiten` = `'HHMM–HHMM'` aus `zeit_von`/`zeit_bis` am heutigen Index.
Namen aus `gebietsname | wrz_name | name | label | bezeichnung`; Link aus `refobjblatt | url_de`.
- [ ] Fälle schreiben (K = Kantonstreffer `ch.swisstopo.swissboundaries3d-kanton-flaeche.fill`, `ak:'VS'`):
  - `null` → `unklar`; `[]` → `unklar`; `[K]` → `grau`
  - K + Pärke `kategorie:'SNP'` → `rot`; K + anderer Park → `gelb`
  - K + `ch.vbs.schiessanzeigen` mit `belegungsdatum:['23.12.2026'], kein_schiessen:[false]` → `rot`
  - dieselbe mit `[true]`, mit anderem Datum, mit `belegungsdatum:null` → `gelb`
  - K + Jagdbanngebiet → `gelb`, `name` und `link` gesetzt
- [ ] `node scripts/sicherheit_check.js` → rot (Funktion fehlt).
- [ ] Funktion schreiben, Lauf grün, Commit.

### Task 3: Abfrage
**Files:** Modify: `index.html` (auch Erklärung in der App), `_headers` (`connect-src` + `https://api3.geo.admin.ch`), `privacy.html` §4, `scripts/sicherheit/97_empfaenger.js` (`HOSTS`: `'api3.geo.admin.ch': { name: 'swisstopo' }`)
Beide Texte: Der genaue angetippte Punkt geht auf Knopfdruck an swisstopo.
**Interfaces — Produces:** `_gsDihUrl(lat, lng) -> string`; `async _gsDihPruefen(lat, lng) -> Ergebnis aus Task 2` (wirft nie).
Ebenen: `all:` + `ch.bafu.bundesinventare-jagdbanngebiete, ch.bafu.wrz-wildruhezonen_portal, ch.bafu.waldreservate, ch.pronatura.naturschutzgebiete, ch.bafu.schutzgebiete-paerke_nationaler_bedeutung, ch.bafu.bundesinventare-hochmoore, ch.bafu.bundesinventare-flachmoore, ch.bafu.bundesinventare-auen, ch.vbs.schiessanzeigen, ch.swisstopo.swissboundaries3d-kanton-flaeche.fill`.
Parameter: `geometryType=esriGeometryPoint, sr=4326, geometry=lng,lat, tolerance=0, imageDisplay=1000,1000,96, mapExtent=5.9,45.8,10.6,47.9, returnGeometry=false, lang=de`. Aufruf über `window._gsFetch`, Zeitlimit 10000 ms. **Nicht** `_gsOrtGrob`.
- [ ] Fälle: Adresse enthält alle zehn Ebenen und den ungerundeten Punkt; gestelltes `_gsFetch`, das wirft, `ok:false` liefert oder kein `results` hat → `unklar`.
- [ ] rot → Code → grün → Commit.

### Task 4: Knopf und Anzeige
**Files:** Modify: `index.html` (`gsCreateMap`, Popup; `GS_I18N_JS_STRINGS`)
**Interfaces — Consumes:** `_gsDihPruefen`. **Produces:** `async gsDihZeigen()` (Punkt aus `window._gsPendingPin`, Ziel `#gs-dih`).
- [ ] Vorher: `node scripts/austausch.mjs wer gsCreateMap`; ändert noch ein Branch die Funktion, jene Sitzung anschreiben.
- [ ] Fälle (Popup echt öffnen, Text lesen): vor dem Knopf keine Anfrage; Hinweis sichtbar; jeder Zustand zeigt seinen Satz und den Schontage-Satz; Name `<img src=x onerror=…>` wird Text; zwei Punkte, erste Antwort kommt zuletzt → sie erscheint nicht.
- [ ] rot → Code (laufende Nummer je Anfrage) → grün → `node scripts/i18n_check.js` → Commit.

### Task 5: Datenschutz, Version, Abschluss
**Files:** Modify: `sw.js`, `docs/status/<Datum>-<Kürzel>.md`, `STATUS.md` §1
- [ ] `node scripts/austausch.mjs naechste`, Version beim Koordinator holen, `node scripts/_bump.js --von … --nach …`, Eintrag in `GS_RELEASES`.
- [ ] `bash scripts/pruefstaende.sh` → grün. Bildschirmfoto je Zustand. PR-Titel ändern, Commit, Push.
