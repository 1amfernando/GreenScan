# Lese-Prüfung zu #388 (A2a, v33.110) — Funde

Prüfregel (Fernando 13.12.2026): nur der NEUE Code, ein Leser, gezielt gemessen mit Gegenprobe. Gemessen auf Kopf `2a3a44c`
(Chromium, echte Artenliste, `_gsLinaArtKarten` und `gsLinaRender`); Harness im Scratchpad des Koordinators.

## Geprüft, ohne Fund
- Karten stehen nur unter Antworten der KI (nicht unter Nutzer-Zeilen), nur unter den letzten sechs.
- Antippen: `openDetail` über Lina (z 5002 > 5001), `elementFromPoint` im Detail; Lina bleibt offen.
- `_gsArtEingang` faltet Name/Latein/Familie: 0 von 4552 Listen-Einträgen ändern sich (`a946` ändert nur, was eine Marke trägt).
- Perf: 64 ms für 1,5 KB mit 40 Namen beim ersten Mal, 0 ms aus dem Zwischenspeicher.
- Namen und Beschriftungen escaped, `onclick` trägt nur Zahlen; fünf geschützte Gift-Körper byte-gleich mit main.

## W1 — Karte „Ungiftig“ für den harmlosen Teil eines Bindestrich-Namens (wichtig, Giftlinie)
`_gsLinaNorm` macht aus „-“ ein Leerzeichen; der Schutz „ein Name in einem längeren zählt nicht“ greift nur, wenn der längere Name
selbst eine gefundene Art ist. Die Liste schreibt viele giftige Arten zusammen (Wiesenkerbel, Christrose, Alpenrose …); schreibt
Lina sie mit Bindestrich, trifft der harmlose Teil als ganzer Name.
- „… nicht verwechseln mit Wiesen-Kerbel.“ → drei Karten „Kerbel ✅ Ungiftig“ (A. cerefolium/vulgaris/nitida), kein Wiesenkerbel (tox 2).
- „Christ-Rose“ → 4× „Rose Ungiftig“ (Christrose tox 5); „Alpen-Rose“ (tox 2) → „Rose Ungiftig“; „Friedens-Lilie“ → 2× „Lilie Ungiftig“.
- Umfang: 29 von 163 giftigen, zusammengeschriebenen Listennamen (≥ 8 Zeichen) haben eine Bindestrich-Schreibweise mit harmloserem Teil.
Fix-Regel: ein Treffer zählt nicht, wenn er im ROHEN Text an ein Bindestrich-Wort grenzt, ausser der ganze Bindestrich-Name ist ein Listenname.

## W2 — gleichnamige Karten füllen den Deckel (klein)
„Brennnessel“ ×4, „Kerbel“ ×3, „Rose“ ×4 (je verschiedene Binomen, gleiche Stufe) belegen die vier Plätze; „Gänseblümchen“ rutscht in „+2 weitere“.
Eine Karte je Name, bei verschiedenen Stufen die vorsichtigste. Ausserdem: „+400 weitere Arten“ bei 40 genannten Namen (zählt Binomen).

## Nit
Im `gsOnLogout` steht der Kommentar „Scheibe A …“ hinter der neuen A2a-Zeile statt hinter seiner eigenen.
