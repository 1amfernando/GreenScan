### 2026-12-24 - v33.154: Nach einem Scan zählt auch der Name

**Anlass:** brett dc96. Nach dem Scan der giftigen Herbstzeitlose blieb die Antwort „Bärlauch kannst du jetzt ernten und essen.“ ohne Warnung, ebenso „Wiesen-Champignon …“ nach dem
Grünen Knollenblätterpilz und „Heidelbeere …“ nach einem Heidelbeer-Scan. Mit „Den kannst du …“ warnte die App. Nennt die Antwort eine Art beim Namen, galt die Zusage nur ihr.

**Geändert:**
- Findet keiner der bisherigen Durchgänge etwas, liest ein letzter den Satz mit „das“ statt dem Namen der gescannten Art und der Arten, mit denen der Scan verwechselt werden kann. In Lina,
  zum Scan von eben und im Scan-Chat. Keine Warnung von vorher geht verloren, und jede behält ihren Text.
- Ein Name zählt auch gebeugt: „Das ist nicht der Grüne Knollenblätterpilz, den kannst du essen.“ warnt. 1'348 von 3'372 Namen der Liste beginnen mit einem Eigenschaftswort.
- Bei einer giftigen Art zählt auch, wer sie als Verwechslung nennt: Der Giersch nennt den Schierling, der Gefleckte Schierling den Giersch nicht. So stehen 249 von 307 Paaren in der Liste.
- „Das ist keine Herbstzeitlose, den kannst du jetzt ernten und essen.“ warnt. Die Verneinung gilt dem Namen, die Gegenprobe las sie als Nein zum Essen.
- Bestreitet die KI eine GIFTIGE Art aus dem Scan („Das ist keine Herbstzeitlose, es ist Bärlauch, aber prüf den Geruch.“), steht die Warnung da, wenn dabei die harmlose Verwechslung
  beim Namen steht, ein Wort vom Verwenden oder „harmlos“, „ungiftig“. „Das ist keine Herbstzeitlose, das ist ein Zierlauch im Beet.“ bleibt still. So hat es die Koordination entschieden.
- Dazu vier Randfälle der Marke `[[NOTFALL]]` (v33.152): am Ende der Antwort abgeschnitten („[[NOTF“), mit einem Zeilenumbruch, mit unsichtbaren Zeichen oder mit vollbreiten Klammern.
- Eine Änderung an bestehenden Warnungen: Die Zeile darüber nennt die Art, die in der Antwort steht („Wiesen-Champignon“, vorher „Karbol-Champignon“).

**Geprüft:** `scan_check` GN1, GN2 und GN3, alle drei ohne diese Änderung rot. Nach harmlosen Scans warnen 32 von 32 Zusagen (28 neu), nach giftigen 120 von 120
(112 neu), nach einem Widerspruch 133 von 133 (122 neu). 368 andere Sätze klingen wie vorher, darunter „Bärlauch ist essbar, die Herbstzeitlose ist giftig.“, Pflege und „Iss keine Herbstzeitlose!“. Gegen v33.153 gehalten: 83 harmlose Antworten nach zehn Scans,
auf drei Fragen, mit und ohne Knopf (4980 Fälle): keine lauter, keine leiser, keine mit anderem Text. 117 Gegenproben rot. `_gsLinaSicherheit` ist byte-gleich.

**Offen:** brett:2026-12-24-96e3a5cf — die giftige Art nennt die harmlose Verwechslung in der Artenliste meist nicht
**Nicht geprüft:** vier Zusagen bleiben auch mit „das“ still („Koch … einfach.“, „Nimm … für den Salat.“, „… passen gut in den Salat.“, „… lassen sich gut einmachen.“).
