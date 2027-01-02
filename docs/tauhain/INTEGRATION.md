# Tauhain · Einbau in GreenScan (Vorschlag, nicht umgesetzt)

Nichts davon ist gebaut. Es braucht Fernandos Ja, weil es `index.html`, `scripts/bau.py`, `sw.js` und `_headers` berührt.

1. **Pfad mit Version:** `spielbar/index.html` nach `assets/tauhain/<version>/index.html`, in `scripts/bau.py` und den
   Fall «Web-Root» eintragen. `/assets/*` ist ein Jahr `immutable`: jede Änderung bekommt einen neuen Ordner.
   Folge für das Spiel: «Zu GreenScan» erkennt heute nur `/assets/tauhain/` am Pfadanfang; das passt auch mit Version.
2. **Menü:** ein Link im selben Tab auf den versionierten Pfad.
3. **CSP:** Die Seite hat ein Inline-Skript und einen Inline-Stil; `_headers` erlaubt das für die App bereits. Nach dem
   Einbau im Browser mit den echten Kopfzeilen prüfen (nicht geprüft).
4. **Offline:** Seite in `sw.js` als eigene Navigationsseite führen und vorladen, sonst kommt im Flugmodus die App.
5. **Abmelden (offene Entscheidung):** Der Spielstand liegt nur auf dem Gerät und gehört keinem Konto.
   Vorschlag: Er bleibt beim Abmelden (wie ein Gerätespiel), namentlich in `GS_KEEP_ON_LOGOUT` mit Grund
   «enthält keine Personendaten ausser dem selbst gewählten Gartennamen». Alternative: je Konto ein eigener Schlüssel.
6. **Vor jeder Auslieferung:** Herkunft von `src/icons.webp` klären (im Paket nicht belegt).

## Rückrollen

Die alte Fassung liest nur `greenscan.tauhain.v1`, und dieser Schlüssel wird nie beschrieben. Alte `index.html`
zurücklegen genügt: Der Garten steht dort wie vor dem Umzug. Fortschritt seit dem Umzug sieht die alte Fassung nicht.
Dieselbe Datei lässt sich in den Einstellungen unter «Alten Garten sichern» herunterladen.
