### 2026-12-25 - v33.170: „Mein Standort“ sagt, was mit dem Ort geschieht

**Anlass:** Im Fenster stand „Dein Standort wird ausschliesslich lokal auf deinem Gerät gespeichert. Keine Weitergabe.“ Das stimmte nicht. Fernando hat dem neuen Wortlaut am 25.12.2026 zugestimmt.

**Neu:** „Dein Ort wird mit deinem Konto gesichert und bleibt auf diesem Gerät, auch wenn du dich abmeldest. An den Wetterdienst und die Ortssuche geht er nur auf etwa 1 km gerundet, bei einer Bestimmung an die KI auf etwa 100 m. Mehr steht in der Datenschutzerklärung.“

**Dazu behoben:** Der Garten-Scan (`gsRunGardenScan`) schickte den gespeicherten Ort ungerundet an die KI. Jetzt geht er wie bei einer Bestimmung auf drei Nachkommastellen; der gespeicherte Ort bleibt genau.

**Geprüft:** `nutzersicht_check` E31 startet die App, setzt den Ort im Fenster, geht jeden Weg, liest die Anfragen, die wirklich hinausgehen, und meldet ab. Jede Aussage im Satz wird gegen das Gemessene gehalten; elf Gegenproben, jede einzeln rot. `daily-push-checker` und `weather-alert-checker` runden live ebenso (nachgelesen am 25.12.2026, ausgeliefert seit dem 16.11.2026).

**Sprachen:** Der Satz hat jetzt einen Schlüssel (`loc_datenschutz`). Bis zum nächsten Übersetzungslauf steht er auf Französisch, Italienisch, Englisch und Spanisch deutsch da.

**Offen:** nichts
**Nicht geprüft:** ein echter Server und ein echtes zweites Gerät.
