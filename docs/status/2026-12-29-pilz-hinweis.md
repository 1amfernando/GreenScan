### 2026-12-29 (pilz-hinweis) - v33.NNN: Eine Pilz-Bestimmung ist ein Hinweis, keine Zusage

**Gemessen (29.12.2026, auf v33.172, Register nur gelesen):** Nach einem Foto zeigte die App bei 79 Speisepilzen gross „✅ Speisepilz“ und darunter
den Rat des Servers „OK — guter Speisepilz“. Die Nummer 145 stand nur bei giftigen Arten, also gerade dann nicht, wenn die KI einen giftigen Pilz
für einen Speisepilz hält. 47 **ungeniessbare** Arten trugen „⚠️ NUR JUNG / BEDINGT ESSBAR“ und „Status unklar“: das Register gibt ihnen dieselbe
Farbe wie den bedingt essbaren, und die Kopfzeile richtete sich nach der Farbe.

**Geändert (`index.html`, `gsMushroomRenderResult`):**
- Kopfzeile und Rat richten sich nach der Essbarkeit. Speisepilz: „🍽️ Speisepilz laut Register“ und „iss einen Pilz nur, wenn ihn eine
  VAPKO-Kontrollstelle freigegeben hat“. Ungeniessbar: „🚫 Ungeniessbar“ und „NICHT essen!“, auch ohne Farbe vom Server. Grün gibt es nur noch für
  `speisepilz`. Bedingt essbar, nur jung, giftig und tödlich sind unverändert.
- `_gsPilzNotrufBox`: 145 und vapko.ch zum Antippen an jeder Bestimmung ohne rote Notruf-Zeile, auch bei „unsicher“.
- Kennt das Register keinen Doppelgänger, steht das da, mit „Das ist keine Entwarnung“. Vorher stand nichts.
- Zwei neue Sätze (`_gsSatz`), der Rest stand schon übersetzt in der App. `mush_edible` ist weg.

**Aus PR 431 (23.12.2026) übernommen** (Hinweis statt Zusage, 145 an jeder Bestimmung, „keine Entwarnung“), auf v33.172 neu geschnitten. Weggelassen:
der Knopf „Expertenprüfung“, denn er schrieb nur „Markiert“ und tat nichts, und die neun Schlüssel ohne Übersetzung (brett:2026-12-23-c8b2ae23).

**Geprüft:** `scan_check` PZ3 (erweitert) und PZ8 (neu) in WebKit: auf v33.172 rot, neu grün; PZ1, PZ2, PZ5, PZ7 grün. Karte hell und dunkel angesehen.

**Offen (braucht den Betreiber):** die Sicht `v_mushroom_safety` sagt weiter „OK — guter Speisepilz“ und „Status unklar“; die App zeigt beides nicht
mehr. Fachtexte von einer Pilzkontrolle gegenlesen lassen.
