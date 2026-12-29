### 2026-12-25 - v33.168: Lina weiss, welcher Tag heute ist, und sagt, was ansteht

**Anlass:** Vier Punkte, von der Koordination zu einem Paket zusammengelegt.
- Im Auftrag an die KI stand nirgends das heutige Datum, nur „Jahreszeit: Winter“. Für „Erinnere mich am Freitag“ verlangt er aber eines. Die KI hat den Tag geraten, und die
  Rückfrage zeigte ihn ohne Wochentag und ohne Jahr. „Habe gestern gegossen“ landete bei heute (brett 08fc).
- „Mir fällt auf“ (Frost, notierte Schädlinge, nächste Ernte) stand nur in einem leeren Gespräch. Lina geht aber meist mit dem letzten auf (brett 1bb8becb).
- Lina kann nichts selbst eintragen, sie zeigt eine Karte. Sagte sie nur „Klar, mache ich!“ und es kam keine, erfuhr das niemand (brett d726).
- „Meine Funde“ und Lina nannten eine gespeicherte „Blaue Glockenblume“ weiter „sammelbar“, obwohl der Eintrag des Blauen Eisenhuts vor genau dieser Verwechslung warnt. Der
  Saison-Tipp fragt das seit v33.167 (brett 4eb24dcb).

**Geändert:**
- Das Datum steht mit Wochentag in jeder Anfrage: Lina (mit und ohne Einblick), Scan-Chat, Sprachmodus. Die Rückfrage zu einem Termin nennt den Wochentag, und das Jahr, wenn es
  nicht dieses ist. Ein Termin, der mehr als 90 Tage zurückliegt, wird nicht eingetragen.
- Die Karten kennen einen früheren Tag: Giessen, Notizen, Schädlinge und Krankheiten. Wer heute schon gegossen hat, behält das. Ein Tag in der Zukunft oder ein unlesbarer gibt
  einen Satz. Ist nur der Tag bekannt, zeigen Kalender, Pflegeverlauf und Pflanzen-Stimme keine Uhrzeit, und die Sensor-Bestätigung urteilt nicht.
- Unter dem letzten Gespräch steht nach dem Öffnen der wichtigste Hinweis, die übrigen hinter „+1 Hinweis“. Er geht mit der nächsten Nachricht. Unter einem Notfall, in einem Gespräch
  aus dem Verlauf und ohne Einblick steht er nie. An die KI geht nichts davon.
- Bittet die Person um einen Eintrag, eine Änderung oder eine Erinnerung und kommt keine Karte, schreibt die App darunter: „Damit ist noch nichts eingetragen oder geändert.“ Dasselbe,
  wenn Lina behauptet, es getan zu haben. Nicht, wenn sie absagt, zurückfragt oder nur den Kalender vorliest, und nie neben einem Notfall.
- Jede offene Karte trägt die Zeile „Noch nichts geändert — erst dein Tipp speichert.“
- Nennt eine Giftpflanze (Art ab Stufe 3) die Art eines Fundes als Doppelgänger, heisst er „nur ansehen“: Blaue Glockenblume, Rapunzel-Glockenblume, Rosmarin, Weisse Rübe,
  Scharlach-Johannisbeere. Ein Gemüse behält „sammelbar“ (Schwarzwurzel, Chinakohl). Der Saison-Tipp bleibt an allen 366 Tagen derselbe.

**Geprüft:** `sensor_check` „Lina 33“ und „Lina 34“ auf dem echten Weg (gestellte Antwort → Karte → Tipp → Speicher), „Lina 24c“ und „Lina 35“, `datum_check` T11 um 01:30 in der
Schweiz. `scan_check` HS10 am Block in „Meine Funde“ und an Linas Zeile. Ohne dieses Paket sind alle sechs rot. 97 Gegenproben, jede einzeln rot. Die Kette in `gsLinaSend` vor den Karten (Gift-Gegenprobe, Scan-Bezug, Tier-Zeile, Notfall) ist Byte
für Byte die alte.

**Offen:** brett:2026-12-25-6ce93614 — im Scan-Chat und im Sprachmodus sagt es die App noch nicht, dass nichts eingetragen ist
**Nicht geprüft:** ob ein Fund selbst gepflanzt ist: Das steht an keinem Fund, die Ausnahme für Gemüse hängt am Namen. Ob die echte KI aus dem heutigen Datum den richtigen Tag rechnet; deshalb nennt die Rückfrage den Wochentag. Wie Lina wirklich antwortet: an 72 fremden Paaren aus
Bitte und Antwort erkennt die App 59, die übrigen 13 nicht. Ein echtes Telefon und ein Vorleseprogramm.
