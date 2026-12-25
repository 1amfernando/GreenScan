### 2026-12-24 - v33.166: „Zweites Foto“ — das alte Foto geht nur mit, solange der Scanner es zeigt

**Anlass:** Beim Suchen nach Geschwistern des Foto-Datums (v33.165) gefunden und auf `main` gemessen. Nach „Zweites Foto“ auf der Ergebniskarte ging das alte Foto drei Minuten lang mit dem
nächsten mit, auch nach Startseite und zurück. Der Scanner sagte das dreieinhalb Sekunden lang, danach nichts mehr.

**Die Wirkung:** scannen, „Zweites Foto“, Startseite, Scanner, eine andere Pflanze fotografieren. An die KI gingen zwei Bilder mit „Du erhältst 2 Fotos der GLEICHEN Art … Kombiniere die
Informationen“. Was eine KI aus zwei verschiedenen Pflanzen macht, ist von hier nicht messbar.

**Geändert:** Der Scanner zeigt das alte Foto in der Leiste über dem Auslöser, mit „Das nächste Foto wird mit diesem zusammen bestimmt.“ und dem Knopf „Andere Art“. Nur was dort steht, geht
mit. Schluss ist nach dem nächsten Foto, mit „Andere Art“, beim Verlassen des Scanners, nach drei Minuten, bei einem Foto aus einer anderen App und beim Abmelden. „Foto dazu“ mitten darin
nimmt das alte Foto in dieselbe Leiste. Beim Abmelden verschwinden jetzt auch die Vorschaubilder gesammelter Fotos.
Unverändert: der Auftrag an die KI, das Prüfwerk, die Warnungen, der zweite und dritte Blick aus Kamera und Galerie.

**Geprüft:** Ein Fall in `scan_check` geht jeden Weg mit einem laufenden Kamerabild und zählt die Fotos, die an die KI gehen; einer in `sicherheit_check` meldet ab. Beide sind auf dem Stand
davor rot. 14 Gegenproben, jede einzeln rot. Die Leiste in fünf Grössen von 320 × 568 bis 844 × 390 vermessen: nichts liegt übereinander, der Knopf ist überall erreichbar.

**Offen:** nichts
**Nicht geprüft:** ein echtes Telefon; was die KI aus zwei verschiedenen Pflanzen macht.
