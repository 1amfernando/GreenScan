### 2026-12-22 v33.126 — Navigation ohne Sprünge, Zurück-Taste auf jeder Ebene, Fehlerkorrekturen, Texte ohne leere Versprechen

**Auftrag:** Fernando, 22.12.2026: „Das Navigieren auf jeder Seite soll sehr smooth sein und darf keine Bugs haben.“ Dazu aus dem Auftragsbuch A1, A2,
A9 (Text), A11, A13, A-07, B-03, R-01, R-02 und Teile von A17. Ein Zweig aus drei Arbeiten (Navigation, Bugfixes, Texte).

**Navigation (`index.html`):**
- Ein Bildschirmwechsel hat EINE Bewegung (.2 s: vor von rechts, zurück von links, Reiter von unten). Vorher liefen 3–18 zugleich, und `both`
  liess auf bis zu 17 Elementen einen `transform` stehen. Bildschirme mit `position:fixed`-Teilen blenden nur.
- Kamera: sie geht mit ihrem Bildschirm oder Fenster aus, und nach dem Verlassen fängt keine mehr an. Vorher lief sie nach „Zurück“ aus der
  Diagnose weiter und startete auf der Startseite, wenn man den Scanner vor der Browser-Frage oder beim Kamerawechsel verliess.
- „Mehr“ war 101 px zu breit (vier fehlende `</div>`); die Stufe stand fest auf „Naturentdecker“.
- „Wissen“ behält die Lesestelle, auch ganz unten; Rezepte und Heilmittel zeichnen sofort statt nach dem Cloud-Abruf.
- Was man im Menü oder in den Mitteilungen antippt, öffnet nach 30 statt 180–250 ms. Die Mitteilung „Community-Feedback“ führte von anderen Bildschirmen aus nirgends hin.
- Abhaken: „Heute fällig“ und Liste ziehen nach rund 0,5 statt 1 s nach. Der Aufgaben-Zettel sitzt unten rechts und schliesst bei einem Tipp daneben.

**Zurück (Android-Taste, Escape, Pfeil):**
- `switchTab` legte jeden Zurück-Schritt wieder auf den Stapel (Karte → Garten → Zurück → Karte → Zurück → Karte). Jetzt wirkt jeder Druck.
- Der Verlauf trägt je offener Schicht EINEN Eintrag (`gsBack` 0, 1, 2 …), angelegt nur nach einem echten Tipp, vorhandene werden wiederverwendet.
  Vorher stand genau einer da, nach jedem Zurück neu und ohne Tipp angelegt: Chrome überspringt solche Einträge, der zweite Druck hintereinander
  schloss die App ([Regel](https://chromium.googlesource.com/chromium/src/+/refs/heads/main/docs/history_manipulation_intervention.md)).
  Eigene Schritte haben ein festes Ziel (Navigation-API): Mit `history.go(-1)` allein kam bei einem trägen Browser derselbe Schritt zweimal,
  und die App verliess sich selbst (nachgestellt, Fall „Träger Browser“). Ein überzähliger Eintrag geht erst im zweiten Takt zurück (rund 0,25 s):
  „Zu Garten“ schliesst den Steckbrief und öffnet gleich Tab und Formular.
- „Mehr“ und der Aufgaben-Zettel zählen als Schicht. 16 Fenster am `<body>` (Pläne, Baum-Planer, Freunde, Routen, Scan-Detail, Admin …) sind
  angemeldet; vorher nahm Zurück, was UNTER ihnen lag (meist den Tab), und sie blieben offen. Galerie und Wetterwarnungen zählten nach dem Schliessen weiter als offen. Wer ein neues
  Fenster an `<body>` hängt, ruft `gsRegisterOverlay` (Fall in `android_check`).

**Fenster-Ordnung:** eine Regel, `_gsNachVorn` — was zuletzt aufgeht, liegt vorn (Fall „Fenster-Ordnung“ in `android_check`). Vorher:
- „Ähnliche Arten“ schliesst die Artenseite und öffnet sie nach 100 ms neu. Das Ausblenden blieb hängen: Das Fenster war offen, unsichtbar, und
  fing jeden Tipp ab. Ebenso verschwanden Wetter, Tagesquiz, Rangliste und Scan-Verlauf, wenn man sie sofort wieder öffnete.
- Nach etwas Benutzung ging ein Fenster HINTER dem auf, aus dem es kam (Art → Rezept): Beide trugen noch die Ebene vom letzten Mal.
- Ein Fenster aus `#app` lag hinter jedem Vollbild (Pilzsaison → Pilzkarte, Galerie → Artenseite). Jetzt liegt es vorn, danach ist das Vollbild wieder da.
- Zurück verglich nur die Ebenen-Zahl und schloss das Fenster UNTER einem Dialog am `<body>`. Ein Tab-Wechsel aus einem Fenster liess das darunter stehen.

**Adressen (`_redirects`, `404.html`, `sitemap.xml`, `sw.js`):**
- `/privacy` (verlangt der Play Store), `/install` und `/datenschutz` liefen live im Kreis: Cloudflare leitet `/x.html` auf `/x`, die Regel zurück.
  Die Regeln sind weg; beide Hoster liefern saubere Adressen von selbst (Netlify gemessen an `/assets/icons/preview`, das keine Regel hat).
- Kein Rückfall `/* → index.html` mehr: falsche Adressen bekommen `404.html` mit Status 404.
- Sitemap: `/`, `/install`, `/privacy`. hreflang auf `?lang=` (widersprach canonical), Cache-Metas und die falsche Kachel-Zeile sind entfernt.
- Worker: Install und der stille Abruf alle 12 Stunden legen keine UMGELEITETE Antwort mehr ab (offline scheiterte damit z. B. `/install`).

**Fehler:**
- „Marktplatz konnte nicht geladen werden“, Feed-Fehler und Karten-Hinweis kommen nur noch auf dem eigenen Bildschirm.
- Eingabefelder ohne Beschriftung: das `<label>` davor wird verknüpft, sonst gilt der Platzhalter; der Name zieht beim Sprachwechsel mit.
- Kopfzeilen (B-03): in Saisonkalender, Community, Rezepte und Heilmittel hatte ein `</div></div>` den Kopf zerlegt. Auf Karte und Marktplatz brechen
  die Knöpfe in eine eigene Zeile um. Der gewählte Monat ist beim Öffnen sichtbar; Chip-Reihen laufen weich aus.
- Lesbar: „Lokale Saison-Tipps“ im Dunkelmodus, BlattFänger im Hellen, Monats-Schild und „Letzte …“-Zeilen im Saisonkalender.
- BlattFänger wird beim Betreten gezeichnet, sein 30-Sekunden-Takt ruht anderswo. Er kommt nicht ins Menü;
  ein Nachfolger („Samenflug“) entsteht in einem eigenen Zweig.
- „Mein Plan“: ohne Verbindung und für Gäste stand „0 von 0 übrig“; zahlende Abos lesen statt „unbegrenzt“ ihr Tageslimit (Pro und Lifetime
  2000, alte Plus-Abos 200).
- Der Lichtmesser schreibt „Schätzung aus N Messpunkten“ statt einer Prozentzahl, die niemand gemessen hat.
- „Wissen“: sechs Reiter (Pilze, Wassergarten, Vögel, Alpen, Zimmer, Besucher) zeigten nur ihren Titel, `showWissen` kannte sie nie. Sie sind weg,
  bis ihre Register geprüft sind (Auftrag G-03); Darstellung und Detailkarten bleiben im Code.
- Pilz-Steckbrief: führt die Artenliste der App den Pilz als giftig, steht ihre Warnung jetzt auch dort (Speise-Morchel: „Roh giftig“; im Register fehlt es).
- Tote Tipps (jedes Bedienelement auf 15 Bildschirmen und in den Fenstern einmal geklickt): Die Pflanzenkarte klappte erst beim zweiten Tipp auf,
  „Heute fällig“ tat bei offenem „Garten“ nichts, in der Saison öffnete die zweite gleichnamige Karte die erste, auf der Karte sah man den
  gewählten Filter nicht, im Notfall-Kasten waren 145 und 144 nicht anrufbar.
- Vorleseprogramme: In 40 Fenstern meldete sich der Titel als Knopf ohne Wirkung (der Rand des Fensters trägt ein `onclick`).
- „Was ist neu“ galt als gelesen, wenn die App nach dem Update den alten Tab wiederherstellte. Jetzt kommt es beim nächsten Start wieder.
- „Üben“ (Tagesquiz) ging seit v33.28 unsichtbar auf und fing jeden Tipp ab: `opacity:0` am Fenster, und `openModal` setzt die Deckkraft nie.
- Galerie: Nach dem Löschen eines Scans öffnete jede Kachel den falschen; sie trägt die Nummer im Verlauf und wurde nicht neu gezeichnet.
- Baum-Planer: Wer ihn während des Ladens schloss, liess die 3D-Schleife für immer laufen.
- Startbildschirm: die eingebauten Karten behalten den Text der App; die Tabelle `onboarding_highlights` nannte weiter „4342 Schweizer Arten“.

**Gefährliche Faustregeln** (standen so auf main; vier Leser haben alle Wochenfakten und die Arten mit Giftwort gelesen):
- Bärlauch: „Knoblauchgeruch = Bärlauch“ stand in Wochenfakten, zwei Rezepten (r_n019, r_m015), in den Artentexten (P001, H013, P030 Maiglöckchen), im eingebauten Quiz und als Beispiel im KI-Auftrag. Der Geruch haftet nach dem
  ersten Blatt an den Händen (BfR, 04.04.2023). Jetzt überall: jedes Blatt einzeln, Geruch UND eigener Stiel. Alle 26 Bärlauch-Rezepte tragen dieselbe Warnung
  vor Herbstzeitlose und Maiglöckchen; bei vieren fehlte jede, eines sagte nur „Wie oben“.
- Pilze: „kein Ring am Stiel = Gifthäubling“ (er trägt einen), „Daumentest“ bei Täublingen, „Der Geruch ist der beste Test“ beim Knollenblätterpilz, „Erkennbar am süssen Mandelgeruch“.
  76 Pilz-Einträge der Artenliste nennen den gefährlichen Doppelgänger jetzt richtig, überhaupt oder auch in der Warnung (Parasol und Zucht-Champignon: „Keine bekannten Risiken“; Wiesenchampignon: nur der Karbol-Champignon).
- Pflanzen: dasselbe bei 47 Einträgen (Bärlauch, Doldenblütler, Enzian, Wacholder, Heidelbeere). „Immer Geruch prüfen“ als einziger Rat gegen den Schierling ist weg.
  Zusammen 132 Arten mit geänderten Texten, 124 mit neuer Warnung; `tox`, `toxic`, `edible` unverändert.
  „Antitumoral“ und „gegen Krebszellen“ sind bei sieben Pilzen weg.
- Kräuter, Knoblauch und Pilze in Öl: „2 Wochen bei Zimmertemperatur“, „3 Monate haltbar“ (Botulismus; das BfR rät von jeder Vorratshaltung ab, Mitteilung 001/2016).
  Jetzt Kühlschrank, wenige Tage, nicht auf Vorrat: 13 Öl-Rezepte und 4 Pestos.
- Falsches in den Wochenfakten: Winterwanderwege sind pink signalisiert (Weiss-blau-weiss ist der Alpinwanderweg), eine angenommene Biodiversitäts-Initiative gab es nie,
  „vollständig geschützt“ ist kantonal verschieden.

**Texte** (Regel: `docs/REDAKTION.md`):
- Werbung: „#1“, „98%“, „100% offline“, „500 Rezepte“, „über 3’100“ / „4330+“ entfernt oder berichtigt (3368 Arten). „Offline“ sagt nur noch, was ohne Netz geht.
- Preise: „unbegrenzt“ heisst jetzt „bis 2000 pro Tag“ (Grenze im KI-Tor); „Plus CHF 3.90“, „= 6 Jahre Pro gratis“ und das Angebot, einen eigenen
  API-Key zu hinterlegen, sind weg.
- Gesundheit: 266 von 521 Wochenfakten sind überarbeitet: „traditionell“ statt „wirkt“ oder „klinisch belegt“, keine Wirkzahl und kein Nährwert-Vergleich ohne Quelle.
  Sieben Heilmittel nennen weiter „Klinisch belegt“, sie warten auf eine Fachperson. Die Store-Grafik (`store-assets/`) nennt noch 4'342 Arten.
- „Meine Daten als Datei“ sehen alle (bisher „Daten exportieren“, in den Einstellungen nur für Admins). Die Datei enthält nur eigene Daten (auch
  bei den Rezepten: 0,4 statt 449 KB), keinen API-Key und kein Token.
- `ß` → `ss` in allen sichtbaren Wörtern von `index.html` (43 Stellen); ältere Übersetzungen mit `ß` werden weiter gefunden.

**Gemessen** (Testdaten; ein nachgebauter Prüfstand im Browser, weil auf diesem Rechner Node fehlt):
- `robust_check` 65 von 66 („CI-Teile“ braucht Node, von Hand nachgerechnet), `android_check` 18 von 18. Alle 33 neuen Fälle (25 und 8) sind auf main rot; „Gefahrentexte“ findet dort 19 Befunde.
- `einstellungen`, `i18n`, `wiring`, `data`, `storage`, `backend`, `render`, `contrast`, `versprechen`, `ingest`, `sensor_push` und `rezept_link`: grün.
- `speicher`, `save`, `planer`, `datum`, `loeschung`, `risiko`, `sync`, `nutzersicht`, `tour`, `backup`, `admin`, `nutzung` und `schluessel`: grün. Aus `sicherheit` die Teile 40 und 95.
- `scan`, `escape`, `touch`, `a11y`, `kamera` und `kalender`: rot blieb nur, was der Nachbau nicht kann (kein Netz, keine Tabulator-Taste, keine
  Kamera, eine Seite, die in `scan` mitten in den Lina-Fällen hängen bleibt), auf main ebenso. Das entscheidet die CI.
- Fünf Runden Gegenlesen (Code, Testfälle, Texte, alle Wochenfakten, die Arten mit Giftwort), jeder bestätigte Fund ist eingebaut.
- Die Zurück-Logik lief in 360 Zufallsfolgen gegen den endgültigen Code: kein Druck ins Leere, keiner verliess die App bei offenem Fenster.
- Klick-Durchgang über 15 Bildschirme und 34 Fenster (in „Über“ ohne die Knöpfe der einzelnen Versionsnotizen): kein JS-Fehler, jeder gefundene tote Tipp ist behoben.

**Offen:** brett:2026-12-22-aa722c92 · brett:2026-12-22-6f1a0b06 (Wochenfakten eilen dem Jahr voraus, sichtbar ab März) · brett:2026-12-22-6f1a0b07 (essbare Einträge, denen der tödliche Doppelgänger ihrer Gattung ganz fehlt) · neue deutsche Sätze stehen in FR/IT/EN auf Deutsch, bis im Admin die Übersetzungen bestellt sind · `www.green-scan.ch` hat keinen DNS-Eintrag (A3, nur Fernando) · Heilmittel-Texte: Prüfliste für eine Fachperson.
**Nicht geprüft:** ein echtes Telefon (Zurück-Taste, Screenreader) · die Adressen live (nach dem Ausliefern: `curl -I` auf `/privacy`, `/install`, `/datenschutz`,
`/impressum`) · die Server-Grenze live · Prüfstände, die Postgres, Java oder Deno brauchen (die CI fährt sie).
