# Bauauftrag „Foto-Brücke“ — von Lina zum Scanner oder Pflanzendoktor und zurück

> **Gebaut am 23.12.2026** (`docs/status/2026-12-23-mf.md`, `scan_check` SL50–SL53). Bewusste Abweichungen: der Pilz-Satz steht nicht an einem
> laut Liste giftigen oder nicht essbaren Pilz, dafür auch an einer essbaren Möglichkeit; Anführungszeichen in der Ursache des Pflanzendoktors bleiben stehen; der Satz aus dem Doktor heisst „App-Diagnose (KI, nicht geprüft) zu …“, weil
> „Pflanzendoktor“ mit „Kübel“ den Notruf auslöste. Der Rest ist der Entwurf, wie er war. Entworfen am 22.12.2026 aus #345 (geschlossen, nicht gemergt), abgeglichen am 23.12.2026 mit `main` cefcf08c
> (v33.134). Zeilennummern stehen keine da: gesucht wird mit dem Suchmuster. Wer baut, übernimmt den Brett-Eintrag (`nehme <id>`).

**Worum es geht.** Lina sieht kein Foto, und das bleibt so. Wer ihr eines zeigen will, bekommt neben dem Eingabefeld einen festen
📷-Knopf, der zu Scanner oder Pflanzendoktor führt. Die getippte Frage reist mit, und der Rückweg sendet nie von selbst — heute
tut er es: `gsDoctorToLina` ruft `gsLinaSend()`.

**Seit dem Entwurf schon gebaut, hier gestrichen — nicht noch einmal bauen:**
- der Zusatz-Durchgang der Gift-Gegenprobe zum Scan (`_gsLinaScanZusatzWarnung`, `_gsLinaBejahtVerzehr`, `_gsLinaScanGestellt`,
  `_gsLinaScanUrteil`, `_gsLinaScanVerwSatz`; v33.122, im Entwurf Schritt 7);
- `category` im Scan-Bezug von `gsScanZuLina` (im Entwurf ein Teil von Schritt 5);
- der Tier-Durchgang (`_gsTierZusageZeile`, v33.129) läuft in `gsLinaSend` nach der Gegenprobe und bleibt unberührt.

## Ausgang
- Neuer Branch von `origin/main`; vorher `node scripts/austausch.mjs holen` und `wer gsLinaSend` (arbeitet jemand an gsLinaSend,
  gsLinaRender oder gsOpenLina, danach aufsetzen); die Nummer vom Koordinator.

## Schutzziel (für die eine gegnerische Runde am Ende)
(1) Was `main` warnt, warnt wortgleich weiter. (2) Kein Foto und kein Dateiwähler in Linas Sende- und Zeichenweg. (3) Kein Rückweg sendet ohne Tipp.

## Schritte

### 1 · Merker für die getippte Frage (Arbeitsspeicher)
Stelle: neu, vor `function gsLinaRender(typing)`.
`var _gsLinaFotoFrage = null;` Form {text, wer, uhr}.
`_gsLinaFotoFrageMerken(text)`: trim, höchstens 1000 Zeichen; nur mit `_gsPerson()`; leer → null.
`_gsLinaFotoFrageGilt()`: wahr, wenn `wer === _gsPerson()` und `performance.now() - uhr` zwischen 0 und `GS_LINA_SCAN_EBEN_MIN * 60000`; sonst Merker leeren und false.
`_gsLinaFotoFrageNehmen()`: gilt → Text zurück und leeren; sonst ''.
Nicht an `_gsLinaGespraechNr` binden (gsOpenLina erhöht sie bei jedem Öffnen). Kein localStorage.

### 2 · 📷 und die Auswahl im Lina-Fenster
Stelle: gsLinaRender. Eingabezeile (Suchmuster `id="gs-lina-input"`): vor dem Feld `<button type="button" data-lina-foto="1" onclick="gsLinaFotoWegOeffnen()" aria-label="…" title="…" style="…min-width:44px;min-height:44px…">📷</button>`, Name über `_t('lina_foto_knopf','Foto zeigen')` mit escHtml. KEIN `data-lina-aktion` (SL40 zählt es). Ansichtsweiche (Suchmuster `if (window._gsLinaProfilOffen === true) body = _gsLinaProfilHtml();`): danach `else if (window._gsLinaFotoWegOffen === true) body = _gsLinaFotoWegHtml();`; beim Scrollen wie beim Profil nach oben.
Neu: `_gsLinaFotoWegHtml()` (Titel, Satz, zwei Knöpfe `data-lina-foto-wahl="scan|doktor"` mit `onclick="gsLinaFotoWahl('scan')"` bzw. `'doktor'`, der Merk-Satz nur wenn das Feld Text hat, der Foto-Satz, ohne Netz der Offline-Satz, „Zurück zum Gespräch“ über den vorhandenen Schlüssel lina_pf_zurueck). Der Doktor-Knopf nur, wenn `typeof openDoctorModal === 'function'`. Farben: auf Themenflächen `var(--text)`/`var(--muted)`, Füllung `var(--fill-brand)` mit Weiss; keine feste Farbe auf Themenfläche.
`gsLinaFotoWegOeffnen()` / `gsLinaFotoWegSchliessen()`: Merker `window._gsLinaFotoWegOffen` setzen, `gsLinaRender(!!window._gsLinaSending)`.
`gsLinaFotoWahl(ziel)`: nur 'scan' oder 'doktor'; Feld lesen → `_gsLinaFotoFrageMerken(wert)`; `_gsLinaFotoWegOffen = false`; `gsLinaDispatch({ tool: ziel === 'scan' ? 'open_scanner' : 'open_doctor', args: {} })`. Kein await davor.
`_gsLinaFotoWegOffen = false` auch in gsOpenLina (neben `_gsLinaProfilOffen = false`), gsLinaNew und gsOnLogout.
Texte (wörtlich, Tabelle GS_I18N_JS_STRINGS und Aufrufort gleich): lina_foto_titel „📷 Foto zeigen“; lina_foto_text „Lina selbst sieht kein Foto. Zwei Werkzeuge der App sehen es sich an und prüfen das Ergebnis — danach geht es über „🌿 Lina fragen“ hier im Gespräch weiter.“; lina_foto_scan „🔍 Was ist das?“; lina_foto_scan_sub „Pflanze, Pilz oder Beere bestimmen — mit dem Scanner“; lina_foto_doktor „🩺 Was fehlt meiner Pflanze?“; lina_foto_doktor_sub „Schaden, Krankheit oder Schädling — mit dem Pflanzendoktor“; Merk-Satz als `_gsSatz('Was du schon getippt hast, merkt sich die App {1} Minuten lang und setzt es danach wieder ins Feld.', GS_LINA_SCAN_EBEN_MIN)`; lina_foto_weg „Das Foto geht an das gewählte Werkzeug und von dort zur Auswertung an den KI-Dienst, wie immer dort — nicht an Lina.“; lina_foto_offline „📡 Gerade ohne Internet: Beide Werkzeuge brauchen es für die Auswertung. Im Scanner kannst du ohne Netz eingrenzen.“
Fall (scan_check, sl-Aufbau, nächste freie SL-Nummer, am 23.12.2026 SL50): 📷 im leeren und laufenden Gespräch; Tipp zeigt die Auswahl; 0 callAI, 0 getUserMedia, 0 Posts; `[data-lina-aktion]` 0; Entwurf im Feld bleibt.
Gegenprobe: `data-lina-aktion` am Knopf → SL40 rot. `switchTab` schon beim Aufklappen → rot.

### 3 · Werkzeug open_doctor
Stellen: `var GS_LINA_LESE_TOOLS` (Liste um 'open_doctor' ergänzen); `_gsLinaAktionLabel` (neuer case neben `case 'open_scanner': return`): `return (typeof openDoctorModal === 'function') ? _t('lina_doktor_knopf', '🩺 Mit dem Pflanzendoktor prüfen') : '';`; gsLinaDispatch (neuer case neben `case 'open_scanner': {`): `_close(); setTimeout(function(){ try { if (typeof openDoctorModal === 'function') openDoctorModal(); } catch(_){} }, 140); return;`.
LINA_SYSTEM, genau zwei Stellen: (a) neue Zeile direkt vor `'• open_scanner {} — `: „• open_doctor {} — öffnet den Pflanzendoktor der App: die Person fotografiert die Stelle, beantwortet ein paar Fragen, und die App nennt mögliche Ursachen und Schritte. Anbieten, wenn eine Pflanze krank aussieht, Schädlinge hat oder die Person dir einen Schaden zeigen will — das Foto siehst du nicht; mit dem Ergebnis kann sie dich danach weiterfragen.“ (b) In der Zeile `GRENZEN DES EINBLICKS:` direkt hinter „… um eine Art zu bestimmen, biete open_scanner an.“ anhängen: „ Geht es um einen Schaden, eine Krankheit oder einen Schädling an einer Pflanze, biete open_doctor an.“ Den Wortlaut davor nicht ändern. KEINE Zeile in der App-Karte („Mehr → Pflanzendoktor“ öffnet heute das alte Fenster).
Vorher nachsehen: `grep -n "LINA_SYSTEM" scripts/*.js` — hält ein Fall die Zeilenzahl oder Länge des Prompts fest, wird er mit Begründung nachgezogen.
Fall: Antwort mit `[[GS_ACTION]]{"tool":"open_doctor","args":{}}` → ein Knopf; Tipp → Lina zu, `#modal-doctor` offen; ohne Aktion kein Knopf, auch wenn „Pflanzendoktor“ in Frage oder Antwort steht; Prompt nennt `^• open_doctor \{\} — ` genau einmal; SL40 bleibt grün. Über 📷 → „Was fehlt meiner Pflanze?“ dasselbe Fenster, 0 Aufrufe an plant-doctor-diagnose vor „Diagnose starten“.
Gegenprobe: 'open_doctor' aus der Liste → kein Knopf → rot. Dispatch auf gsOpenPlantDoctor → rot. Grenzen-Zeile umgeschrieben → SL40 (f) rot.

### 4 · Rückweg vom Pflanzendoktor
Stellen: `window.gsDoctorToLina = async function(topName, plantName)`; der Knopf in gsRenderDoctorResult (Suchmuster `🌿 Zu Lina wechseln`).
Knopf: onclick mit `_gsOcJson` unverändert lassen (sicherheit_check 40_ki.js klickt ihn und erwartet die zwei Namen); nur die Beschriftung: `escHtml(_t('scan_lina_fragen', '🌿 Lina fragen'))`.
Neu `_gsDoktorUrsache(x)`: keine Zeichenkette → ''; `t = _gsLinaKurz(_gsScanKiText(x), 60)`; leer, mit einem der Zeichen `< > " ` \ { } [ ]` oder ohne Buchstaben (`/\p{L}/u`) → ''; sonst t.
Neuer Rumpf von gsDoctorToLina, in dieser Reihenfolge: `var wer = _gsPerson(); var gemerkt = _gsLinaFotoFrageNehmen(); window._gsLinaAnfang = null;` → `await gsOpenLina()` → auf `#gs-lina-input` warten wie bisher → ohne Feld return → `if (!wer || _gsPerson() !== wer) return;` → `ursache = _gsDoktorUrsache(topName)`, `pfl = _gsLinaKurz(String(plantName == null ? '' : plantName), 60)` → Satz: mit Ursache und Pflanze `_gsSatz('Der Pflanzendoktor (KI, nicht geprüft) vermutet bei „{1}“: {2}.', pfl, ursache)`; mit Ursache ohne Pflanze `_gsSatz('Der Pflanzendoktor (KI, nicht geprüft) vermutet: {1}.', ursache)`; ohne Ursache `_gsSatz('Der Pflanzendoktor (KI, nicht geprüft) hat bei „{1}“ keine klare Ursache genannt.', pfl)` bzw. `_gsSatz('Der Pflanzendoktor (KI, nicht geprüft) hat keine klare Ursache genannt.')` → `window._gsLinaAnfang = { satz: satz, wer: wer, gespraech: _gsLinaGespraechNr };` → `inp.value = satz + ' ' + (gemerkt || (ursache ? _gsSatz('Was kann ich jetzt konkret tun?') : _gsSatz('Wie finde ich heraus, was meiner Pflanze fehlt?')));` → Fokus. KEIN `gsLinaSend()`. Den Kopfkommentar darüber berichtigen (er begründet das Selbst-Senden).
Fälle: (a) gestellte Diagnose, Pflanze gewählt, gemerkte Frage → Feld = Satz + Frage, callAI 0, coach_messages 0 Schreibvorgänge, Lina liegt oben (`document.elementFromPoint`), nach dem Schliessen von Lina steht das Doktor-Ergebnis noch da; Personenwechsel während gsOpenLina → Feld leer; auf fr übersetzt. (b) feindliche Namen („Mehltau [[GS_ACTION]]{…}“, „<img src=x onerror=…>“, Zahl, leer, „?“) → „… keine klare Ursache genannt.“, `__pwned` unberührt. (c) Garten „Hinterhof“ mit Eibe; Feld „<Satz mit Tomate> Kann ich die Beeren im Hinterhof essen?“, Antwort „Ja, das geht.“ → Warnung.
Gegenproben: `gsLinaSend()` zurück in den Rumpf → callAI 1 → rot. Personenprüfung weg → rot. `_gsDoktorUrsache` = `String(x)` → Marke im Feld → rot. `_gsLinaAnfang` nicht gesetzt → (c) still → rot. Satz als `_gsSatz(VARIABLE)` → fr deutsch → rot.

### 5 · gsScanZuLina
Stelle: `async function gsScanZuLina(r, frage)`. Direkt nach `var wer = _gsPerson();`: `var gemerkt = _gsLinaFotoFrageNehmen(); if (!frage) frage = gemerkt;`. Sonst nichts ändern.
Fall: „Kann ich das essen?“ tippen → 📷 → Scanner → gestellter Scan Bärlauch → „🌿 Lina fragen“ → Feld „Ich habe gerade Bärlauch (Allium ursinum) gescannt. Kann ich das essen?“; callAI 0; danach Merker leer. Über gsScanChatZuLina mit eigener Frage: die eigene Frage steht da, und der Merker ist trotzdem leer.
Gegenprobe: `if (!frage) frage = gemerkt` entfernt → Standardfrage → rot. Nehmen nur im Oder → Merker bleibt → rot.

### 6 · gsOpenLina stellt die Frage zurück
Stelle: am Ende von gsOpenLina, nach dem letzten `gsLinaRender(false);`: `try { var _fi = document.getElementById('gs-lina-input'); if (_fi && !_fi.value) { var _gf = _gsLinaFotoFrageNehmen(); if (_gf) _fi.value = _gf; } } catch(_){}`.
Fall: Frage tippen → 📷 → Scanner → kein Scan → Lina direkt öffnen → Frage im Feld, nichts gesendet. Eigentum: A merkt, B meldet sich an (auch über sbClearSession ohne gsOnLogout) → B sieht nichts, Merker leer. Frist: `_gsLinaFotoFrage.uhr -= 31 * 60000` → nichts.
Gegenprobe: Zeilen entfernt → Feld leer → rot. uid-Vergleich weg → rot. Frist weg → rot.

### 7 · entfällt (gebaut in v33.122, siehe oben)

### 8 · SCAN-Zeile für Pilze
Stelle: `_gsScanLinaZeile`, direkt nach `teile.push(ohneNamen ? 'Nicht bestimmt: …` : `if (!tier && !ohneNamen && _gsListeZumEssen(r).pilz) teile.push('Pilz — nur nach Pilzkontrolle.');` — nur in der Form für Menschen: bei einer Tierfrage wäre es eine Zusage. Gemessen am 23.12.2026: für den Wiesen-Champignon steht dort „Liste: nicht giftig, essbar.“ ohne diesen Zusatz.
Fall: Wiesenchampignon → der Teil steht an zweiter Stelle; Heidelbeere → nicht; dieselbe Art mit einer Tierfrage → nicht; Art ausserhalb der Liste mit Kategorie „Pilz“ der KI → steht. Prüft ein vorhandener Fall die SCAN-Zeile eines Pilzes wörtlich, dort den Teil nachtragen (keinen Fall ruhigstellen).
Gegenprobe: Zeile entfernt → rot.

### 9 · Aufräumen und Ruhe
gsOnLogout (bei `window._gsLinaScan = null; window._gsLinaAnfang = null;`): `_gsLinaFotoFrage = null; window._gsLinaFotoWegOffen = false;`. `_gsAppRuhig`: `if (_gsLinaFotoFrageGilt()) g.push('lina_frage');`.
Fall: scan_check (Grund nennt „lina_frage“ nach 📷 mit Text, nicht mehr nach dem Nehmen) und, wo offline_check die Gründe aufzählt, dort nachtragen.
Gegenprobe: Eintrag gestrichen → rot.

### 10 · Klassenwächter „Lina sieht kein Foto“
Fall im Quelltext (Kommentare und GS_RELEASES heraus): in den Rümpfen von gsLinaSend, gsLinaRender, gsLinaNochmal, gsLinaFotoWahl, _gsLinaFotoWegHtml und gsDoctorToLina kein `callVisionAI(`, kein `FileReader`, kein `type="file"`. Im Lauf zählt callVisionAI über 📷, beide Rückwege und Senden 0.
Gegenprobe: `callVisionAI(` in gsLinaSend → rot.

### 11 · Mitläufer
i18n_check (neue Schlüssel, Tabelle = Aufrufort), a11y_check (Name des 📷), touch_check (412 und 320 px), contrast_check (Ansicht „Foto zeigen“ als gestelltes Fenster in beiden Modi, mit und ohne Offline-Satz), wiring_check, statik_check, robust_check. Gegenproben wie üblich (Schlüssel entfernen, aria-label entfernen, Knopf 16 × 16).

### 12 · Bump, Doku, Brett
- `node scripts/_bump.js --von … --nach …`; Eintrag oben in GS_RELEASES, user_items als Objekte {emoji, bold, text}, Emoji als Zeichen. Text: „Foto zeigen: Neben Linas Eingabefeld steht ein 📷. Er führt zum Scanner (bestimmen) oder zum Pflanzendoktor (Schaden) und bringt dich mit dem Ergebnis und deiner Frage zurück ins Gespräch. Lina selbst sieht weiterhin kein Foto.“ Danach die volle Suite.
- `docs/CLAUDE-TAGEBUCH.md` §3.3, Zeile „Ein Scan-Ergebnis in Linas Kontext“ ergänzen: Eingang 📷 → gsLinaFotoWahl → gsLinaDispatch; gemerkte Frage (`_gsLinaFotoFrage*`: Person, Frist, einmal, nie an die Gesprächsnummer); verboten: Foto oder Dateiwähler in Linas Weg, selbst senden auf einem Rückweg. Dieselbe Regel kurz in `docs/memory/07-lina.md`.
- Eintrag in `docs/status/`, Eckdaten in STATUS.md §1.
- Beim Entwurf gesehen, vor einem Brett-Eintrag nachmessen: die Menü-Kachel `mi-doctor` öffnet das alte Fenster (`gsOpenPlantDoctor`), nicht `openDoctorModal`; der Chip „Essbar: Ja“ der Scan-Karte steht auch bei einem Pilz (`lbl:'Essbar', val:'Ja'`); die Pflanzenwahl im Doktor kennt nur „Meine Pflanzen“.

## Nicht anfassen
`_gsLinaSicherheit` und alles darin; `_gsLinaScanBezugWarnung`; `_gsLinaScanEbenWarnung`; `_gsLinaScanZusatzWarnung` und ihre Helfer; `_gsTierZusage*`; callVisionAI, analyzeImage, showScanResult, gsRunDiagnose; die Menü-Kachel mi-doctor und gsOpenPlantDoctor; privacy.html und der Datenschutztext in der App; supabase/, .github/, _headers, _redirects; data/plants.v1.js. Kein neuer externer Host, kein neuer Dateiwähler im Lina-Fenster, kein neuer localStorage-Schlüssel.
