### 2026-12-24 - v33.165: Der Standort-Hinweis liegt nicht mehr über Scanner und Lina, und gefragt wird erst auf der Startseite

**Anlass:** Beim Durchgehen der App mit einem ganz neuen Konto. Wer den Standort nicht freigibt, sah auf jedem Bildschirm ein Band: im Scanner über Auslöser und Galerie, bei Lina über dem
Eingabefeld. Und gefragt hat die App in den ersten vier Sekunden viermal, dreimal davon hinter dem Startbild, auch auf dem Anmeldebildschirm und beim Start im Scanner.

**Geändert:**
- Das Band steht nur noch auf der Startseite und liegt unter jedem Fenster. Sein Knopf heisst „Ort wählen“ und öffnet „Mein Standort“ (GPS, eintippen, Schnellauswahl); „Erlauben“ tat bei
  gesperrtem Standort nichts.
- Es verschwindet, sobald ein Ort gesetzt ist. ✕ gilt für 30 Tage; auf der Wetterkarte steht weiter „Zürich (Standard …)“.
- Gefragt wird, wenn die Person die Startseite sieht: nach dem Startbild, nach der Anmeldung, bei neuen Personen nach der Einführungstour, und je Start einmal statt bei jedem Wechsel auf die
  Startseite. Wer im Scanner startet, wird dort nicht gefragt. Mit erteilter Erlaubnis kommt das Wetter so früh wie bisher (1,5 bis 1,8 Sekunden nach dem Öffnen, vorher 1,7 bis 2,0).
- Wer länger als acht Sekunden überlegt und dann „Zulassen“ tippt, bekommt sein Wetter sofort.

**Geprüft:** `nutzersicht_check` E25 (das Band) und E25b (die Frage) mit sieben echten Starts unter https://green-scan.ch: angemeldet mit Nein, ✕ über Tabs, Neustart und 31 Tage, ganz neu mit
Anmeldung, Start im Scanner, mit echter Erlaubnis des Browsers. Auf dem Stand davor nennen sie fünfzehn Fehler. Beide Hälften sind eigene Commits und einzeln zurücknehmbar. 17 Gegenproben, jede einzeln rot.

**Offen:** nichts
**Nicht geprüft:** ein echtes Telefon mit echter Frage des Browsers, Safari und Firefox. Der Satz „ausschliesslich lokal auf deinem Gerät“ im Standort-Fenster stimmt nicht; er bleibt, bis
Fernando den Wortlaut entschieden hat.
