# Plan: Einstellungen, Scheibe für Scheibe

> Auftrag von Fernando, 30.12.2026: die Einstellungen erweitern, sicher machen, verbessern, verschönern;
> gründlich in der Sache, sparsam in der Arbeit. Dieser Plan baut nichts. Er sagt, was zu bauen ist, in
> welcher Reihenfolge, und woran man erkennt, dass eine Scheibe fertig ist.
>
> Stand der Messung: `main` `3534cf6` (v33.173). Zeilennummern gelten für diesen Stand von `index.html`.
> Gelesen wurde gezielt (der Bildschirm `#screen-settings`, Zeilen 7213 bis 8079, und die Funktionen dahinter),
> nicht die ganze Datei. Was nur vermutet ist, steht als **Verdacht** da und wird in seiner Scheibe zuerst gemessen.

## Zuerst: der Kasten „Läuft demnächst ab“ aus dem Foto

| Frage | Antwort | Fundstelle |
|---|---|---|
| Prüft der Kasten den echten Stand? | **Nein.** Ein Eintrag der Art `datum` ist ein fester Text mit einem Messdatum („Gemessen am 10.11.2026“). Die App fragt nichts ab. | `GS_FRISTEN`, 112779; `gsFristenStand`, 112915 |
| Warum verlangt er die Migration noch? | Der Satz „Vorher die Migration 20261110_sicherheit_quiz_punkte.sql anwenden“ steht fest im Eintrag `quiz_jahrespro`. `docs/RISIKEN.md` Zeile 30 sagt dagegen: „Angewandt am 23.12.2026“. Zwei Stellen, zwei Aussagen; der Prüfstand `risiko_check` R4 hält nur das Datum gegeneinander, nicht den Satz. | 112811 bis 112820 |
| „in 1 Tagen“ | Ein Satzmuster für alle Zahlen: `_gsSatz('in {1} Tagen', e.tage)`. Dazu rundet die Rechnung (`Math.round`): ab dem Mittag des Vortags steht dort „in 0 Tagen“ und „Fällig“, nach dem Termin „in -3 Tagen“. | 112977; 112928 |
| Sehen das nur Admins? | **Ja.** Die Karte wird nur in `openAdminPanel` gezeichnet, und das beginnt mit `gsIsAdmin()`. Die Frage „Admin?“ liest einen Spiegel im Gerätespeicher (`gs_is_admin`, `gs_user_role`). Wer den von Hand setzt, sieht die Hülle des Panels; die Zahlen darin kommen vom Server und werden dort verweigert. Die Fristen-Texte selbst stehen ohnehin im öffentlichen Repo. Ein Geheimnis steht nicht darin: `GS_MODEL_VISION` ist ein Name, kein Wert. | 114058, 114130; 9200 |
| Was stört trotzdem? | Der Text ist für Entwickler geschrieben (Dateinamen, Funktionsnamen, „Edge-Secret“). Fernando ist Besitzer, nicht Entwickler: er braucht „was heisst das, was muss ich tun“. Und der Kasten hat eine feste helle Farbe (`#eceff1`), im Nachtmodus ein heller Block. | 112994 |

**Eilig:** Der Termin im Kasten ist morgen, 31.12., 23:00 UTC. Dann vergibt der Server dreimal ein Jahr Pro an die
Ersten der Quiz-Rangliste. Die Migration ist laut `docs/RISIKEN.md` seit dem 23.12. angewandt. Dieselbe Zeile sagt aber
auch: „Die Lösungen sind weiter öffentlich lesbar“ (Frage `brett:2026-11-11-a814`, an Fernando, ohne Antwort). Ob die
Vergabe so laufen soll, war Fernandos Entscheidung: **sie läuft** (Frage 1 am Ende, beantwortet am 30.12.2026). Von hier nicht nachgemessen.

---

## A · Bestandsaufnahme

**Der Bildschirm:** 9 Gruppen, 53 Zeilen, 53 verschiedene Handler. Es gibt schon einen Prüfstand
(`scripts/einstellungen_check.js`, 1'058 Zeilen) und ein altes Audit (`docs/EINSTELLUNGEN-AUDIT.md`, 03.09.2026,
Stand v32.31): 48 Meldungen, 24 bestätigt und alle behoben, 11 widerlegt, Nr. 48 nie gemessen. Was dort widerlegt
ist, fasst dieser Plan nur mit einer neuen Messung an.

| Nr | Schwere | Befund | Fundstelle | Scheibe |
|---|---|---|---|---|
| A1 | hoch | Fristen-Kasten zeigt einen überholten Auftrag (siehe oben); Karte und `RISIKEN.md` widersprechen sich, kein Prüfstand merkt es | 112811 bis 112820; `docs/RISIKEN.md` 30 | 1 |
| A2 | mittel | Tage-Rechnung: „in 1 Tagen“, „in 0 Tagen“ ab Mittag des Vortags, negative Tage nach dem Termin; ein jährlicher Termin muss von Hand aufs nächste Jahr gezogen werden | 112928, 112977 | 1 |
| A3 | mittel | Fristen-Text in Entwicklersprache; fester heller Hintergrund | 112779 ff., 112994 | 2 |
| A4 | hoch | **Messlücke:** `a11y_check` und `render_check` besuchen die Einstellungen nie (`TABS` ohne `settings`). Bedienbarkeit, Überlauf und Kontrast dieses Bildschirms misst kein Lauf. Audit Nr. 48 (drei Flächen kippen nicht mit dem Nachtmodus) ist seit September offen | `scripts/a11y_check.js` 32; `scripts/render_check.js` 20 | 3 |
| A5 | hoch | Einstellungen zwischen zwei Geräten: jede Änderung schickt den **ganzen** Block; ein Gerät mit altem Stand dreht die Wahl des anderen zurück. Zwei offene Befunde auf dem Brett | `gsPrefsPushNow`, 111656 ff.; `brett:2026-12-02-df7a`, `brett:2026-12-02-2c1e` | 4 |
| A6 | mittel, **Verdacht** | Benachrichtigungen: `gsSavePushSettings` sieht die Antwort des Servers nicht an; `gsPushPause` meldet „für 7 Tage pausiert“, die Pause setzt aber der Server durch. Ohne Empfang wäre das eine Zusage ohne Wirkung. Audit Nr. 5 war dazu ❌ (widerlegt), die Pause kam später: erst messen | 111314 bis 111320; 111330 bis 111340 | 5 |
| A7 | mittel | „Meine Daten als Datei“ (Export) sieht jede Person, „Daten importieren“ nur ein Admin (`admin-only-row`). Wer seine Datei sichert, kann sie nicht zurückspielen. Absicht ist nirgends belegt | 7781, 7789 | 6, Frage 2 |
| A8 | mittel | Import überschreibt alles, ohne vorher eine Sicherheitskopie anzulegen und ohne zu zeigen, was in der Datei steckt; das Datum der Datei wird ungeprüft angezeigt („Invalid Date“ möglich) | `importUserData`, 66827 bis 66860 | 6 |
| A9 | niedrig | „Alle Daten löschen“: der Dialog sagt nicht, dass man danach abgemeldet ist, und bietet vorher keine Sicherung an | 66905 bis 66920 | 6 |
| A10 | mittel | Aufbau: die Gruppe „Datenschutz & Daten“ trägt rund 20 Zeilen aus fünf Themen (Lina, Hilfe, App-Tour, Organisationen, Klassen, Sammlungen, Sicherung, Export, Löschen, Admin). „Mein Standort“ und „Wetter-Standort“ stehen in zwei verschiedenen Gruppen. Ein Bereich „Konto“ fehlt: Passwort und Konto löschen liegen im Profil | 7628 bis 7830; 7316, 7666; 99839 | 7 |
| A11 | mittel | Entwicklertext für **alle** Nutzer im Benachrichtigungs-Panel: „Backend prüft cron 07:00 + 19:00 UTC“, „seit v32.54“. Dazu Wörter wie „Smart-Push“, „Arten in DB“, „Schweiz Focus“ | 7503; 7468, 7880, 7884 | 9 |
| A12 | niedrig | `initSettingsScreen` wendet Nachtmodus, Schriftgrösse und Farbe je zweimal an; Status-Sätze („✅ Erlaubt“, „Kein Standort gesetzt …“) gehen nicht durch `_gsSatz`; feste Farben (`#2e7d32`, `#c62828`, `#e65100`) statt der Themen-Variablen; im Bildschirm 23 feste Hex-Farben | 66014 bis 66027; 66084, 66116; 66090, 66108, 66118 | 8, 9 |
| A13 | niedrig, **Verdacht** | Sprache „Auto“ lädt die App sofort neu, ohne `_gsAppRuhig()` zu fragen (§6: was nur im Arbeitsspeicher liegt, ginge verloren) | `gsHandleLangChange`, 18980 bis 18983 | 5 |
| A14 | niedrig | „Status wird geladen …“ an drei Zeilen ohne Rückfall, wenn nie eine Antwort kommt (Verdacht; in Scheibe 8 messen) | 7446, 7469, 7576 | 8 |
| A15 | Hinweis | Eigener KI-Schlüssel liegt im Klartext im Gerätespeicher (`ps_api_key`), `saveApiKey` nimmt jede Zeichenkette. Nur Admin-Zeile; Audit Nr. 31 ❌. Kein Auftrag ohne neue Messung | 92058 bis 92063 | keine |

**Was gut ist und bleiben muss:** der Schalter „Sicherheits-Warnungen“ ist seit v29.21 entfernt, eine Giftwarnung
lässt sich nicht abschalten (Kommentar bei 7612). Die Nutzungsmessung ist Opt-in mit Vorgabe „aus“ (7630 ff.).
Die Datenverbindung lässt sich in der App nicht umbiegen (91726 ff.). Der Push-Schreiber kennt den vollen Speicher (111292).

---

## B · Die Scheiben

**Für jede Scheibe gilt** (aus `CLAUDE.md`, hier nur die Kurzform für die bauende Sitzung):

- Ein PR, einzeln mergbar, Draft. Die Versionsnummer vergibt der Koordinator; vor dem Bump fragen.
- Der Fall kommt vor dem Code und ist gegen den alten Stand rot. Jeden Teil der Reparatur einzeln zurückbauen: bleibt der Fall grün, misst er nichts.
- Lokal nur die genannten Prüfstände; alle fährt die CI.
- Vor dem ersten Edit: `git fetch origin main`, `node scripts/austausch.mjs holen`, `node scripts/austausch.mjs wer <Funktion>`.
- Nur Deutsch. Jeder neue Satz geht durch `_gsSatz`, damit die anderen Sprachen später ohne Umbau folgen.
- **Nie anfassen:** Linas Gift- und Notfall-Schutz, `_gsNotfall*`, `gsIstGiftig`, `gsIstEssbar`, `_gsArtAnzeige`. Keine Scheibe baut einen Schalter, der eine Warnung oder die 145 abschaltet.
- 🔒 heisst: braucht Fernandos eigenes Ja (Datenbank, Edge Functions, `supabase/`, `.github/workflows/`, `_headers`, Datenschutz-Wortlaut). Ohne Ja wird dieser Teil nicht gebaut; der Rest der Scheibe schon.

**Modelle:** Haiku 5.5 für Mechanisches (suchen, zählen, verschieben, Farben ersetzen). Sonnet 5.6 für Code mit Prüfstand-Fall.
Fable nur für Wortlaut, den Nutzer lesen, und für die eine Gegenprüfung an einer Sicherheitslinie.
**Grösse:** klein = bis rund 150 geänderte Zeilen samt Fall; mittel = bis rund 400; gross = darüber (gibt es hier nicht, sonst teilen).

### Reihenfolge

| Nr | Scheibe | Art | Grösse | Modell | 🔒 |
|---|---|---|---|---|---|
| 1 | Fristen-Kasten sagt die Wahrheit | Fehler | klein | Sonnet | nein |
| 2 | Fristen-Kasten in Klartext, nur für Admins belegt | Fehler, Sprache | klein | Sonnet, Wortlaut Fable | nein |
| 3 | Die Prüfstände besuchen die Einstellungen; Schutzfall „keine Warnung abschaltbar“ | Stabilität | klein | Sonnet | nein |
| 4 | Einstellungen reisen je Schlüssel | Stabilität | mittel | Sonnet | nein |
| 5 | Zusagen bei Benachrichtigungen und Neuladen | Stabilität | klein bis mittel | Sonnet | nein |
| 6 | Importieren und Löschen mit Netz und doppeltem Boden | Sicherheit der Daten | mittel | Sonnet | nein |
| 7 | Aufbau neu ordnen | Ordnung | mittel | Haiku, Abnahme Sonnet | nein |
| 8 | „Alles in Ordnung?“: Status für alle | Erweiterung | mittel | Sonnet | nein |
| 9 | Deutsch fertig und schön: Wortlaut, Nachtmodus, Farben | Verschönern | mittel | Haiku, Wortlaut Fable | nein |
| 10 | Datenschutz an einem Ort | Erweiterung | mittel | Sonnet, Wortlaut Fable | 🔒 Wortlaut |
| 11 | Echter Stand vom Server im Fristen-Kasten | Erweiterung | klein | Sonnet | 🔒 Migration |

Die Scheiben 1 bis 6 sind Sicherheit und Stabilität. 1, 3 und 4 berühren verschiedene Stellen und können gleichzeitig
laufen. 7 verschiebt viel HTML: während 7 läuft, fasst keine andere Scheibe die Zeilen 7213 bis 7910 an; 8 bis 10 kommen danach.

### Scheibe 1 · Der Fristen-Kasten sagt die Wahrheit

- **Ziel:** Der Eintrag `quiz_jahrespro` verlangt nichts mehr, was erledigt ist. Tage stimmen sprachlich und rechnerisch. Ein jährlicher Termin rechnet sein nächstes Datum selbst.
- **Dateien:** `index.html` (`GS_FRISTEN`, `gsFristenStand`, `_gsAdminFristenHtml`), `scripts/risiko_check.js`, `docs/RISIKEN.md`.
- **Bauen:**
  1. `quiz_jahrespro`: `was` und `tun` auf den Stand von `RISIKEN.md` Zeile 30 (angewandt am 23.12.2026, was offen bleibt). Neues Feld `jaehrlich: true`: liegt der Tag hinter uns, gilt derselbe Tag im nächsten Jahr.
  2. Tage als Kalendertage (Mitternacht zu Mitternacht, kein `Math.round` über Stunden). Sätze: „heute“, „morgen“, „in N Tagen“, „seit N Tagen überfällig“ (bei 1: „seit gestern“).
  3. Ein Eintrag kann `erledigt: { am, beleg }` tragen; dann zeigt die Karte „Erledigt am …“ statt des Auftrags, und er zählt nicht zu „brauchen Aufmerksamkeit“.
- **Abnahme:** Mit fester Uhr gerendert: 30.12. 08:00, 30.12. 18:00, 31.12. 09:00, 01.01. 09:00. Kein „in 1 Tagen“, kein „in 0 Tagen“, keine negative Zahl; am 01.01. zeigt `quiz_jahrespro` den 31.12. des neuen Jahres. Der Text der Karte nennt die Migration nicht mehr als Auftrag.
- **Prüfstand:** `risiko_check` R4 um die vier Uhrzeiten erweitern (gelesen wird die gerenderte Karte). Neuer Fall R5: trägt eine Zeile in `RISIKEN.md` „Angewandt am“, darf `tun` des Eintrags mit demselben Datum kein „anwenden“ mehr verlangen. Gegenprobe: alten Text zurück, R5 rot.
- **Modell / Grösse:** Sonnet, klein.

### Scheibe 2 · Fristen-Kasten in Klartext, Admin-Tor belegt

- **Ziel:** Fernando liest in zwei Sätzen, was los ist und was er tun muss. Die Technik steht eingeklappt darunter.
- **Dateien:** `index.html` (`GS_FRISTEN`, `_gsAdminFristenHtml`), `scripts/admin_check.js`, `scripts/risiko_check.js`.
- **Bauen:** je Eintrag ein Feld `klartext` (was heisst das für mich, ein Satz) und `schritt` (was ich tue, ein Satz, ohne Dateinamen); `was`, `tun`, `quelle` wandern in ein `<details>` „Für Entwickler“. Hintergrund über Themen-Variablen statt `#eceff1`. Die neun Klartext-Sätze schreibt Fable (gs-autor), der Bauer setzt sie ein.
- **Abnahme:** Die sichtbare Karte (Details zu) enthält keinen Dateinamen, keinen Funktionsnamen, kein „Secret“, kein „Migration“. Im Nachtmodus Kontrast mindestens 4,5:1 für jeden Text der Karte.
- **Prüfstand:** `risiko_check` R4b (Muster-Suche im sichtbaren Text, guter und schlechter Fall). `admin_check`: ohne Admin-Spiegel öffnet `openAdminPanel` nichts, und `#gs-admin-fristen-sec` steht nicht im Dokument; mit von Hand gesetztem Spiegel und verweigernden Server-Antworten stehen keine Nutzerdaten im Panel.
- **Modell / Grösse:** Sonnet, klein.

### Scheibe 3 · Die Prüfstände besuchen die Einstellungen

- **Ziel:** Was die folgenden Scheiben umbauen, ist vorher gemessen. Und ein Fall hält fest, dass die Einstellungen nie eine Warnung abschalten.
- **Dateien:** `scripts/a11y_check.js`, `scripts/render_check.js`, `scripts/einstellungen_check.js`; `index.html` nur für das, was dabei rot wird und klein ist.
- **Bauen:**
  1. `settings` in beide `TABS`; die Schalter sind `opacity:0; width:0; height:0`, die Messung nimmt dort das sichtbare Schalter-Element (Audit Zeile 1578 beschreibt die Falle).
  2. Audit Nr. 48 messen (drei Flächen im Nachtmodus). Was rot ist und in wenigen Zeilen zu beheben, beheben; der Rest als Befund aufs Brett, mit Anker.
  3. Schutzfall in `einstellungen_check`: Für jeden Schalter und jede Auswahl des Bildschirms gilt nach dem Umstellen: ein giftiger Fund zeigt weiter seine Warnung, und ein Notfallsatz liefert weiter die 145. Der Fall liest die Bedienelemente aus dem Dokument, damit ein neuer Schalter automatisch mitgemessen wird.
- **Abnahme:** Beide Prüfstände besuchen den Bildschirm in hell und dunkel; der Schutzfall ist rot, sobald man probeweise einen Schalter an eine Warnung hängt (Gegenprobe im PR beschrieben).
- **Prüfstand:** `a11y_check`, `render_check`, `einstellungen_check`, `contrast_check`.
- **Modell / Grösse:** Sonnet, klein.

### Scheibe 4 · Einstellungen reisen je Schlüssel

- **Ziel:** Zwei Geräte drehen einander keine Einstellung mehr zurück (`brett:2026-12-02-df7a`, `brett:2026-12-02-2c1e`).
- **Dateien:** `index.html` (`gsPrefsPushNow`, `_gsPrefNachschieben`, bei Bedarf `gsPrefsPull`), `scripts/sync_check.js`.
- **Bauen:** Der Push schickt nur die geänderten Schlüssel (`patch.prefs = { [k]: wert }`); der Server mischt schon je Schlüssel der obersten Ebene (`v27_03_user_prefs_save.sql`, nur lesen). Mehrere Änderungen im Entprell-Fenster werden gesammelt, nicht überschrieben. Kein Server-Teil.
- **Abnahme:** Gerät A stellt den Senioren-Modus an, Gerät B (ohne Abruf dazwischen) den Mondkalender aus: danach trägt der Server beides, und beide Geräte zeigen beides. Zwei Änderungen innerhalb von 800 ms kommen beide an. Abgemeldet geht nichts hinaus.
- **Prüfstand:** `sync_check` (neuer Fall neben H15), `einstellungen_check`. Vorher `grep -n "gsPrefsPushNow\|gsPrefsPull" docs/CLAUDE-TAGEBUCH.md docs/memory/*.md`.
- **Modell / Grösse:** Sonnet, mittel. Eine gegnerische Runde (gs-gegenpruefer) mit dem Schutzziel „keine Einstellung geht still verloren“.

### Scheibe 5 · Zusagen bei Benachrichtigungen und beim Neuladen

- **Ziel:** Ein Schalter und ein Satz gelten erst, wenn die Wirkung da ist.
- **Dateien:** `index.html` (`gsSavePushSettings`, `gsPushPause`, `gsHandleLangChange`), `scripts/versprechen_check.js` oder `scripts/einstellungen_check.js`.
- **Bauen (erst messen, A6 und A13 sind Verdacht):**
  1. Fall: Server lehnt den PATCH ab oder ist nicht erreichbar. Zeigt die App dann „pausiert“ oder ein abgewähltes Häkchen, obwohl der Server weiter schickt? Ist der Fall gegen `main` grün (die Zusage stimmt schon), wird der Teil mit diesem Beleg geschlossen und nichts gebaut.
  2. Sonst: `_gsSchreibOk(r)` prüfen; bei einem Nein den Zustand davor wiederherstellen und einen Satz sagen. Ein Netzfehler ist kein Nein: dann „wird nachgeholt, sobald wieder Empfang da ist“ und wirklich nachholen (`markDirty` trägt die Wahl schon im Abgleich; prüfen, ob das den Server-Wert in `push_subscriptions` erreicht).
  3. Sprache „Auto“: vor `location.reload()` `_gsAppRuhig()` fragen wie der Update-Weg (§6).
- **Abnahme:** Drei Lagen je Schalter (Server ja, Server nein, kein Netz); in jeder stimmt, was auf dem Bildschirm steht, mit dem überein, was der Server hat oder bekommen wird.
- **Prüfstand:** `versprechen_check`, `einstellungen_check`, `speicher_check` (der volle Speicher bleibt abgedeckt).
- **Modell / Grösse:** Sonnet, klein bis mittel.

### Scheibe 6 · Importieren und Löschen mit Netz und doppeltem Boden

- **Ziel:** Kein Knopf der Einstellungen kann Daten ohne Rückweg zerstören.
- **Dateien:** `index.html` (`importUserData`, `_gsBackupEinspielen` nur lesen, `gsConfirmClearAllData`, `clearAllData`), `scripts/backup_check.js`, `scripts/einstellungen_check.js`.
- **Bauen:**
  1. Vor dem Einspielen zeigt der Dialog, was in der Datei ist: Datum (ungültig heisst „unbekannt“), App-Version, Zahl der Gärten, Pflanzen, Tagebuch-Einträge, und daneben, was jetzt auf dem Gerät ist.
  2. Vor dem Überschreiben legt die App eine Sicherheitskopie des jetzigen Stands an (über den vorhandenen Export-Weg `_gsBackupDaten`, in IndexedDB; ein Stand, der nächste ersetzt ihn). Nach dem Import eine Zeile „Import rückgängig machen“, sieben Tage lang. Schlägt die Kopie fehl (Speicher voll), sagt der Dialog das, und die Person entscheidet.
  3. „Alle Daten löschen“: der Dialog sagt, dass man danach abgemeldet ist, und bietet „Erst sichern“ an.
  4. Wenn Fernando Frage 2 mit Ja beantwortet: „Daten importieren“ wird für alle sichtbar. Ohne Antwort bleibt die Zeile, wie sie ist.
- **Abnahme:** Import einer gültigen Datei, danach „rückgängig“: der Stand ist byte-gleich mit vorher (verglichen wird der Gerätespeicher). Präparierte Datei (falsche Form, fremde Ids, Auszeichnung in Namen): nichts wird geändert bzw. das Sieb `_gsListeEinspielen` greift wie bisher. Voller Speicher: keine Erfolgsmeldung.
- **Prüfstand:** `backup_check`, `speicher_check`, `sicherheit_check` (die Fälle zum Backup-Sieb bleiben grün).
- **Modell / Grösse:** Sonnet, mittel. Eine gegnerische Runde, Schutzziel „die einzige Kopie geht nie verloren“ (§3.5, „eine Warteschlange, die aufgibt, ist ein Löschweg“).

### Scheibe 7 · Aufbau neu ordnen

- **Ziel:** Jede Zeile steht dort, wo man sie sucht. Nichts ändert sein Verhalten.
- **Neue Gruppen:** Konto & Abo · Standort (mit „Wetter-Standort“) · Darstellung · Benachrichtigungen · Garten & Pflanzen · KI & Scanner (mit „Lina“ und „KI-Dienst-Status“) · Datenschutz · Daten & Sicherung · Gemeinschaft (Organisationen, Klassen, Sammlungen) · Hilfe (FAQ, App-Tour) · Rechtliches · Über · Verwaltung (nur Admin, eigene Gruppe statt verstreuter Zeilen).
- **Dateien:** `index.html` (nur 7213 bis 7910 und die Gruppen-Schlüssel der Übersetzung), `scripts/einstellungen_check.js`, `scripts/wiring_check.js`.
- **Bauen:** nur verschieben. Jede `id`, jeder Handler, jedes `data-i18n` bleibt. Neue Gruppentitel über `_gsSatz` bzw. `data-i18n` mit deutschem Rückfall.
- **Abnahme:** Vorher und nachher dieselbe Menge an `id`s und Handlern im Bildschirm (gezählt, im PR genannt). Die Suche findet jede Zeile unter ihrem alten Wort. Für Nicht-Admins ist die Gruppe „Verwaltung“ samt Titel nicht da.
- **Prüfstand:** `einstellungen_check` (neuer Fall: jede Zeile genau einmal, in genau einer Gruppe), `wiring_check`, `a11y_check`, `render_check`.
- **Modell / Grösse:** Haiku verschiebt, Sonnet nimmt ab; mittel.

### Scheibe 8 · „Alles in Ordnung?“: Status für alle

- **Ziel:** Oben in den Einstellungen sieht jede Person auf einen Blick, ob ihre App gesund ist, in ihrer Sprache und ohne Technik. Das ist der Status-Schub.
- **Dateien:** `index.html` (neue Liste `GS_STATUS` nach dem Muster von `GS_FRISTEN`, eine Karte im Bildschirm), `scripts/einstellungen_check.js`.
- **Bauen:** höchstens sieben Zeilen, jede mit den vier Zuständen des Hauses (in Ordnung, bald, fällig, nicht bekannt mit Grund) und einem Knopf zur Abhilfe: Version aktuell · KI erreichbar (`gsKiVerfuegbar`) · Abgleich (letzter Erfolg, Ausstehendes) · letzte Sicherung · Speicher · Benachrichtigungen (Erlaubnis und Server-Abo) · Standort. Keine neue Abfrage an den Server: gelesen wird, was die App schon weiss. Die drei „wird geladen …“-Zeilen bekommen einen Rückfall („nicht bekannt“, mit Grund), wenn keine Antwort kommt.
- **Abnahme:** Jede Zeile in jedem ihrer Zustände hergestellt und vom Bildschirm gelesen; „keine Daten“ ist nie „in Ordnung“. Die Karte kostet beim Öffnen der Einstellungen keine Netz-Anfrage (gezählt).
- **Prüfstand:** `einstellungen_check`, `perf_check`, `nutzersicht_check`.
- **Modell / Grösse:** Sonnet, mittel.

### Scheibe 9 · Deutsch fertig und schön

- **Ziel:** Die Einstellungen sind auf Deutsch vollständig, einheitlich und in beiden Farbmodi sauber.
- **Dateien:** `index.html` (7213 bis 7910, `initSettingsScreen`), `scripts/i18n_check.js`, `scripts/contrast_check.js`.
- **Bauen:**
  1. Wortlaut-Durchgang (Fable liefert eine Tabelle alt, neu; Haiku setzt ein): keine Versionsnummern, kein „Backend“, „cron“, „UTC“, „Key“, „DB“, „Health“, „Reminder“ in Texten für Nutzer; „Smart-Push“ bekommt einen deutschen Namen (Vorschlag: „Erinnerungen aufs Gerät“; Frage 3). Admin-Zeilen dürfen technisch bleiben.
  2. Jeder Status-Satz aus `initSettingsScreen` durch `_gsSatz`.
  3. Die 23 festen Hex-Farben und die drei in `initSettingsScreen` durch Themen-Variablen; die doppelten `apply*`-Aufrufe (66014 bis 66027) auf je einen.
  4. Die Sprachwahl bleibt. Wenn Fernando Frage 4 mit Ja beantwortet, tragen die vier anderen Sprachen den Zusatz „(in Arbeit)“.
- **Abnahme:** Die Wortliste von Punkt 1 findet im sichtbaren Text des Bildschirms (ohne Admin) nichts. Kontrast mindestens 4,5:1 in hell und dunkel für jede Zeile. Sichtbar gleich bis auf die geänderten Wörter und Farben (`render_check` vorher, nachher).
- **Prüfstand:** `i18n_check`, `contrast_check`, `a11y_check`, `render_check`, `nutzersicht_check`.
- **Modell / Grösse:** Haiku, Wortlaut Fable; mittel.

### Scheibe 10 · Datenschutz an einem Ort 🔒 (Wortlaut)

- **Ziel:** Eine Gruppe, die alles zeigt und steuert, was das Gerät verlässt.
- **Dateien:** `index.html`, `scripts/einstellungen_check.js`, `scripts/nutzersicht_check.js`.
- **Bauen:** die vorhandenen Schalter an einer Stelle: Nutzungsmessung · Linas Einblick (heute nur in Linas Fenster, `gsLinaEinblickSchalten`, 107460) · Scan-Verlauf · Erfolge im Feed · Live-Standort. Darunter „Was verlässt mein Gerät?“: eine Liste, erzeugt aus derselben Quelle, die `sicherheit_check` 97_empfaenger gegen die Datenschutztexte hält, damit sie nicht auseinanderläuft. Jeder Schalter sitzt weiter dort, wo sein Wert entsteht (§3.7); hier steht nur ein zweiter Griff an denselben Schreiber.
- **🔒:** Jeder Satz, der etwas zusagt („geht nie an …“), ist Datenschutz-Wortlaut. Fable schlägt vor, Fernando gibt frei (wie FUER-FERNANDO §33). Ohne Freigabe: nur die Schalter, ohne neue Zusagen.
- **Abnahme:** Jeder Schalter hier und sein Original zeigen nach jedem Umstellen denselben Wert. `sensor_check` „Lina · Einblick ehrlich“ bleibt grün. Für jeden Satz der Liste gibt es einen Fall, der ihn misst (Muster E31).
- **Prüfstand:** `einstellungen_check`, `sensor_check`, `nutzersicht_check`, `sicherheit_check`.
- **Modell / Grösse:** Sonnet, Wortlaut Fable; mittel.

### Scheibe 11 · Echter Stand vom Server im Fristen-Kasten 🔒 (Migration)

- **Ziel:** Wo es geht, fragt der Kasten nach, statt ein Messdatum zu zeigen. Das ist die eigentliche Antwort auf „der Kasten prüft den echten Stand nicht“.
- **Dateien:** `supabase/migrations/<neu>.sql` 🔒, `index.html` (`gsFristenStand`, Admin-Abruf nach dem Muster `_gsAdmHole`), `scripts/admin_check.js`, `scripts/rls_check.js`.
- **Bauen:** eine lesende Funktion nur für Admins, die für eine feste, im Rumpf stehende Liste von Marken „da“ oder „nicht da“ meldet (Funktion, Trigger, ein Recht). Sie nimmt kein Argument und führt keinen fremden Text aus. Ein Eintrag in `GS_FRISTEN` kann `marke: '<name>'` tragen; kommt „da“, zeigt die Karte „Erledigt, soeben geprüft“. Kommt keine Antwort, bleibt das Messdatum mit dem Zusatz „nicht geprüft“ (nie grün ohne Antwort).
- **🔒:** Die Migration wendet Fernando an. Bis dahin gilt Scheibe 1 (der Prüfstand hält Karte und `RISIKEN.md` zusammen). Der Client-Teil ist so gebaut, dass er ohne die Funktion still beim Messdatum bleibt; er kann vor der Migration gemergt werden.
- **Abnahme:** drei Lagen (da, nicht da, keine Antwort) vom Bildschirm gelesen; ein Nicht-Admin bekommt von der Funktion nichts (`rls_check`).
- **Prüfstand:** `admin_check`, `rls_check`, `risiko_check`.
- **Modell / Grösse:** Sonnet, klein.

### Danach (Vorrat, noch nicht geschnitten)

„Auf Vorgaben zurücksetzen“ je Gruppe · Suche mit Synonymen („dunkel“ findet „Nachtmodus“) · Tief-Links auf eine Zeile ·
Voreinstellungen „Einsteiger / Geübt“ · Abgleich der Benachrichtigungs-Wahl aus `push_subscriptions` zurück aufs Gerät.
Jede davon nur mit einem gezählten Anlass (`CLAUDE.md`, „Nichts überbauen“).

---

## C · Der Intelligenz-Schub für die ganze App

Fünf Ideen, die auf dem aufbauen, was da ist (Artenliste, Scanner, Lina, Kalender, Sensoren, Wetter). Keine braucht
ein grösseres Modell; alle machen die App klüger, indem sie **eigene Beobachtungen** nutzt und **sagt, woher sie etwas weiss**.

| Idee | Nutzen | Aufwand | Risiko | Erster kleiner Schritt |
|---|---|---|---|---|
| **1 · Naturgedächtnis.** Die App merkt sich je Ort und Jahr, wann etwas geschah (erste Blüte, Austrieb, Ernte, letzter Frost), aus Scans, Tagebuch und erledigten Aufgaben. | Kalender und Lina rechnen mit dem eigenen Garten statt mit Durchschnittswerten: „bei dir blüht der Holunder meist zehn Tage später“. Mit jedem Jahr besser. | mittel | Datenschutz (Ort): bleibt auf dem Gerät und im eigenen Konto, gerundet wie §3.7 | Ein Ereignis („erste Blüte“) aus vorhandenen Tagebuch-Einträgen ableiten und im Kalender als eigene Zeile zeigen. Kein Server. |
| **2 · Woher weiss ich das?** Jede Auskunft trägt ihre Herkunft: geprüfter Eintrag, Messwert, eigene Beobachtung oder Vermutung der KI. | Vertrauen, und der stärkste Schutz gegen falsche Sicherheit. Die Giftlinie wird dadurch strenger, nie milder: eine Vermutung darf nie entwarnen. | klein bis mittel | Anzeige darf keine Warnung abschwächen; Fälle gegen `main` | Unter Linas Antwort eine Zeile „Gestützt auf: …“ aus den Datenzeilen, die schon mitgehen (`GS_LINA_ZEILEN_RANG`). |
| **3 · Die App lernt aus dem, was du tust.** Giess- und Pflege-Abstände passen sich an: wer regelmässig früher giesst, bekommt einen Vorschlag; Wetter und Messwerte zählen mit. | Weniger falsche Erinnerungen, weniger Wasser. Reine Rechnung auf dem Gerät, keine KI-Kosten. | klein | Ein Vorschlag, nie eine stille Änderung | Für eine Pflanze mit mindestens fünf erledigten Giess-Aufgaben den gemessenen Abstand neben den eingestellten schreiben, mit „übernehmen?“. |
| **4 · Naturwert des Gartens.** Je Garten: Anteil heimischer Arten, Blühlücken im Jahr (Monate ohne Nahrung für Bestäuber), Vorschläge aus der Artenliste, die die Lücke schliessen. | Das Fernziel im Kleinen: nicht nur pflegen, sondern mit der Natur arbeiten. Sichtbarer Fortschritt statt Punkte. | mittel | Erst messen, ob die Artenliste Blühmonate und „heimisch“ dicht genug trägt (`docs/ARTEN-DATEN.md`); sonst zeigt die Karte Lücken, die keine sind | Zählen, wie viele der 3'369 Arten Blühmonate und Herkunft tragen. Liegt es unter rund 80 %, zuerst die Daten. |
| **5 · Beobachtungen für die Forschung.** Wer will, gibt eigene Funde und Blühdaten in einem offenen Standardformat weiter (Darwin Core), zuerst nur als eigene Datei. | Aus vielen Gärten wird ein Messnetz für Phänologie und Artenvielfalt. Hier liegt der Weg zu „hilft uns, mit der Natur zu arbeiten“. | klein (Datei), gross (Weitergabe) | 🔒 Jede Weitergabe an Dritte braucht Fernandos Ja, die Datenschutztexte und gerundete Orte | Export „Meine Beobachtungen“ als Darwin-Core-CSV aus dem vorhandenen Export-Dialog. Verlässt das Gerät nur von Hand. |

**Reihenfolge:** 2 zuerst (klein, stärkt die Sicherheitslinie), dann 3 (klein, sofort spürbar), dann 1 (Grundlage für 4 und 5).

---

## Offene Ja/Nein-Fragen an Fernando

1. ~~**Jahres-Pro am 31.12., 23:00 UTC:** Soll die Vergabe an die Quiz-Top-3 laufen, obwohl die Lösungen laut `RISIKEN.md` weiter öffentlich lesbar sind (`brett:2026-11-11-a814`)?~~ **Beantwortet von Fernando am 30.12.2026: Ja, die Vergabe läuft.** Die Frage zu den öffentlich lesbaren Lösungen selbst bleibt auf dem Brett offen. Scheibe 1 zieht den Termin danach aufs nächste Jahr.
2. **Import für alle:** Darf jede Person ihre eigene Sicherungsdatei wieder einspielen (heute nur Admins)? Empfehlung: Ja, zusammen mit Scheibe 6.
3. **„Smart-Push“ umbenennen** in „Erinnerungen aufs Gerät“ (oder dein Wort)? Empfehlung: Ja.
4. **Andere Sprachen kennzeichnen:** Sollen Français, Italiano, English, Español in der Sprachwahl „(in Arbeit)“ tragen, bis Deutsch fertig ist? Empfehlung: Ja.
5. **Scheibe 11:** Darf eine kleine lesende Datenbank-Funktion nur für Admins dazukommen, damit der Fristen-Kasten den echten Stand abfragt? Du wendest die Migration selbst an. Empfehlung: Ja, nach Scheibe 1.
6. **Scheibe 10:** Gibst du den Wortlaut der Datenschutz-Sätze frei, bevor sie gebaut werden? (Ohne Freigabe kommen nur die Schalter.)

## Nicht geprüft

- Die Live-Datenbank: der Stand der Migration stammt aus `docs/RISIKEN.md` und aus Fernandos Lese-Abfrage vom 30.12., nicht aus einer eigenen Messung.
- A6, A13, A14 sind Verdacht aus dem Lesen; ihre Scheiben messen zuerst.
- Warum „Daten importieren“ nur Admins gezeigt wird (keine Begründung gefunden; nicht in der Geschichte gesucht).
- Die Admin-Fenster hinter den Einstellungen (Schlüssel, Kosten, Dashboard) ausser dem Fristen-Kasten; dafür gibt es `admin_check`.
