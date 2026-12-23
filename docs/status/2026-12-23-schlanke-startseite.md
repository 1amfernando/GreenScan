### 2026-12-23 kein Bump - schlanke Auslieferung, Scheibe 2: die Startseite geht ohne Kommentare und Einrückung hinaus

**Anlass:** `index.html` besteht zu einem Viertel aus Kommentaren und Einrückung (gepackt zu einem Drittel). Jeder erste Besuch und jedes Update lädt das mit.

**Gebaut:** `scripts/schlank.py` (nur Python-Standardbibliothek) nimmt den Inline-Skripten und Stilen Kommentare und den Leerraum
an Zeilenanfang und Zeilenende. `scripts/bau.py` ersetzt damit `dist/index.html`. Die Quelle und die Version sind unverändert, sie
läuft weiter ohne Build. Kein Minifier: kein Name und kein Token ändert sich.
- **Jede Zeile bleibt an ihrem Platz.** Ein Fehlerbericht mit „Zeile 41'483“ meint dieselbe Zeile der Quelle; nur die Spalte stimmt nicht mehr.
- Lizenzkommentare und alles ausserhalb der Blöcke bleiben, auch HTML-Kommentare. Der Wert einer Custom Property (`--name: …`) bleibt roh, denn `getPropertyValue` gibt ihn so heraus.
- Ist eine Stelle nicht sicher zu lesen (Division oder regulärer Ausdruck?), bleibt der ganze Block, wie er ist, und der Bau nennt Zeile und Grund.
  Heute betrifft das keinen; ein Stil (Zeile 85) ist schon dicht.
- Scheitert `schlank.py` oder hat das Ergebnis eine andere Zeilenzahl (leer, abgeschnitten), geht die Quelle unverändert hinaus, der Bau läuft durch, und `auslieferung_check` wird rot.

**Gemessen:** 7'665'286 → 5'652'607 Bytes roh, 2'213'314 → 1'470'119 gepackt (zlib, −34 %). Der ganze Bau dauert rund 2 s.

**Prüfstand:** `auslieferung_check` verlangte bisher Bytegleichheit. Neu hält der Fall „schlank“ beide Fassungen gegeneinander: gleiche Zeilen,
gleicher Text ausserhalb der Blöcke, jedes Skript Baum gegen Baum (Parser von ESLint), jeder Stil Token für Token, beides auf derselben Zeile, Lizenzvermerke vollzählig, gepackt mindestens 20 % kleiner.
Elf Eingriffe an einer kleinen Seite müssen rot werden, und ein `schlank.py`, das nichts schreibt, darf keine leere Startseite ausliefern. Ohne Parser meldet er „nicht prüfbar“ (Exit 2), nie grün.

**Gegenprobe auf dem Mac:** 82 heikle Schnipsel mit erwarteter Ausgabe; alle 13 Skripte vorher und nachher ohne Syntaxfehler in JavaScriptCore; alle 13
Bäume gleich mit dem Parser Esprima aus macOS; dazu alle übrigen JS-Dateien des Repos durch denselben Zerleger, jede, die Esprima lesen kann (125 von 131), mit gleichem Baum.

**Im Browser verglichen, bei 375 px, bisherige gegen schlanke Fassung:** alle 15 Seiten, fünf Artenseiten (darunter drei Pilze) und je sieben Seiten
auf Französisch, Italienisch und Englisch. Text, Zahl der Elemente, berechnete Stile und Masse sind gleich. Abweichungen gab es nur, wo eine Zahl gerade hochzählt oder Kartenkacheln noch laden; kein Skriptfehler während des Durchlaufs.

**Gegengelesen von drei Prüfern, 13 Funde.** Keiner macht die heutige Auslieferung falsch. Behoben sind zehn, jeder mit einem Fall in der Selbstprobe:
- *Zerleger las HTML nicht ganz wie der Browser:* geschütztes Leerzeichen hinter `</script`, Kommentarende `--!>`, `type` in einem anderen Attribut oder ohne
  Leerraum davor, Stile in `xmp`, `noscript` und Verwandten, dazu selbst gefunden `<!x …>`. Und der Wert einer mehrzeiligen Custom Property.
- *Bau:* eine leere Datei aus `schlank.py` wäre hinausgegangen.
- *Prüfstand:* verschobene Umbrüche in Skript und Stil und ein fehlender Lizenzvermerk blieben grün; `<script>` in einem Attribut und `</SCRIPT>` gaben Fehlalarm.

Bewusst so gelassen: Die Sprachliste, die die App aus ihrem Quelltext liest, hat einen Eintrag weniger (1'599 → 1'598), er stammte aus einem Kommentar.
Die Spalte in Fehlerberichten gilt für `dist/index.html`. Die Android-App trägt weiter die Quelle, das Web die schlanke Fassung desselben Quelltexts.

**Rückweg:** Umgebungsvariable `GS_BAU_ROH=1` beim Hoster, dann neu bauen: `dist/index.html` ist wieder die Quelle.

**Offen:** brett:2026-12-22-70eb9ccb — bei Cloudflare wirkt es erst nach den Klicks aus Scheibe 1 (STATUS §2)
**Nicht geprüft:** `auslieferung_check` unter echtem Node mit espree (hier mit nachgebildetem Node und Esprima grün; die CI fährt ihn) · ein echtes Telefon · Python 3.8 (hier 3.9, die Syntax ist gegen 3.8 gehalten) · die Bau-Abbilder der Hoster · die Grösse mit Brotli, so wie die Hoster ausliefern
