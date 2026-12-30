v33.@@ZT@@: Tasten heissen, was sie tun

Nur Namen und Farben von Tasten, kein Tor, keine Sperre, keine Warnung.

@@COMMITS@@

## Was sich für dich ändert

- **Gartentagebuch:** Das ✕ neben einem Eintrag löscht ihn. Wer sich den Bildschirm vorlesen lässt, hörte bisher „Schliessen“. Jetzt heisst die Taste „Eintrag löschen“, und sie ist nicht mehr fast durchsichtig.
- **Pfeil zum Abschicken** bei Lina, im Scan-Chat, bei Kommentaren und Nachrichten: Er heisst „Senden“ statt „Weiter“.
- **Tasten mit eigenem Titel** behalten ihn. „1 Tag verschieben“ hiess „Erinnerung“, „Aus Galerie“ hiess „Bild auswaehlen“, „Meine Tracks anschauen“ hiess „Bibliothek oeffnen“.
- **Giess-Hinweis im Garten:** Das ✕ war weiss auf fast weissem Grund (1,09 zu 1). Jetzt ist es zu sehen.
- **Herz auf Rezept- und Heilmittelkarten:** hellgrau auf weiss (2,64 zu 1), jetzt dunkelgrau. Ist ein Rezept gemerkt, bleibt es rot.

## Woran es lag

Tasten ohne Namen bekommen seit langem einen aus ihrem Zeichen: ✕ heisst „Schliessen“, ➤ „Weiter“. Jede Taste hatte also einen Namen, nur manchmal den falschen. Und der Kontrast-Prüfstand übersprang jeden Text unter zwei Zeichen, also jedes ✕.

## Im Code

- `openGartenTagebuch`: `aria-label` am ✕, `opacity:.4` weg.
- `_gsAutoArias` (die automatischen Namen): `➤` heisst „Senden“, ein vorhandener `title` gewinnt.
- `gsCheckWaterNeeded`: Farbe des ✕. `buildRecipeCard` und `toggleRecipeFav`: Farbe des Herzens.
- Das löst auch den Brett-Befund c919deaf (das ✕ am Giess-Hinweis).

## Geprüft

- `a11y_check` fragt neu, ob der Name zu dem passt, was die Taste aufruft, und ob er zum Titel passt. Dazu drei weitere Fenster: Gartentagebuch, Mitteilungen, Lina. Auf dem Stand davor meldet er sieben Tasten.
- `contrast_check` misst jetzt auch Tasten, die nur ein Zeichen tragen, mit 3 zu 1 (WCAG 1.4.11).
- @@GP_ZT@@ Gegenproben, jede einzeln rot.
- Prüfstände: @@SUITEN@@

## Nicht geprüft

- Ein echter Bildschirmleser.
- Tasten in Fenstern, die der Prüfstand nicht öffnet.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_011L7GJBfn6Zd7a7tFKNZK6c
