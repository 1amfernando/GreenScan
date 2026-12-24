### 2026-12-24 - v33.165: Datum und Ort eines Galeriefotos gelten nur noch für dieses Foto

**Anlass:** Beim Lesen des Scanner-Wegs gefunden und auf `main` gemessen. Wer ein Foto aus der Galerie bestimmte, das Datum und Ort trägt, und danach mit der Kamera fotografierte, bekam für
jedes weitere Foto das alte Datum und den alten Ort: im Auftrag an die KI, in der Vorauswahl, in der Prüfung der Jahreszeit und auf der Karte („Dieses Bild wurde aufgenommen am …“).

**Die Wirkung:** Galeriefoto vom 10. April, danach ein Kamerafoto im Dezember, die KI sagt „Bärlauch, 91 %“. Vorher stand „✓ Passt zur Jahreszeit: Apr–Jun“, jetzt „⚠ Die hinterlegte Zeit ist
Apr–Jun — wir haben aber Dezember. Ausserhalb der Saison ist eine Verwechslung wahrscheinlicher.“ Bärlauch hat tödliche Doppelgänger.

**Geändert:** Die Angaben gehen als `opts.exif` mit dem Foto, und `analyzeImage` setzt sie bei jedem Scan. „Nochmal versuchen“ und „Trotzdem bestimmen“ behalten sie, denn es ist dasselbe Foto.
Unverändert: der Auftrag an die KI, die Prüfregeln, die Anzeige der Giftstufe.

**Geprüft:** Ein neuer Fall in `scan_check` geht zehn Scans hintereinander, den Auslöser mit einem laufenden Kamerabild. Auf dem Stand davor ist er rot. 6 Gegenproben, jede einzeln rot.

**Offen:** nichts
**Nicht geprüft:** ein echtes Telefon.
