### 2026-12-25 - v33.173: Gelöscht heisst gelöscht

**Anlass:** beim Bau der Kartei (v33.169) gemessen: Ein gelöschter Scan stand nach dem nächsten Abgleich wieder im Verlauf, denn seine Zeile und sein Foto blieben in der Cloud. Und ein Scan ab 95 %
schrieb zwei Zeilen und stand danach oft doppelt da (Brett 2026-12-25-56e907c6).

**Neu:**
- **Löschen räumt die Zeile und das Foto in der Cloud**, die Warteschlange und das Gerät. Jede Anfrage nennt die Person und genau diese Zeile. Sagt der Server Nein, bleibt der Scan stehen, und ein Satz
  sagt es.
- **Ohne Empfang** verschwindet der Scan hier sofort. Ein Auftrag löscht ihn in der Cloud, sobald wieder Empfang da ist, und nur unter dem Konto, das gelöscht hat.
- **Nichts bringt ihn auf dieses Gerät zurück:** nicht der Abgleich, nicht ein Hochladen, das noch lief, nicht das automatische Cloud-Backup. Dafür trägt er eine Löschmarke, wie Pflanzen und Pläne sie
  schon haben.
- **Ein Foto bleibt, solange es noch jemand zeigt:** ein anderer Scan oder eine eigene Pflanze.
- **Ein Scan ist eine Zeile und ein Eintrag.** „Gespeichert!“ steht erst da, wenn der Server geantwortet hat. Zwei echte Scans derselben Art in derselben Minute bleiben zwei. Und die Kachel „Scans“ auf der
  Startseite zählt so viele, wie die Liste zeigt.
- **„Scan-Verlauf speichern“ aus heisst aus** (eigener Commit): Bis v33.172 ergaben zwei Scans bei „aus“ drei Zeilen, zwei Fotos, zwei Art-Vorschläge und eine gelernte Art in der Cloud. Jetzt nichts davon.

**Nachbesserung am 29.12.2026,** nach einer Gegenlese der Koordination und drei eigenen:
- **Ein Löschen trifft nur, was eindeutig zu diesem Scan gehört:** Kennung, Nummer der Zeile, ein Foto, das nur er hat, oder der genaue Zeitpunkt. Vorher genügte bei Scans von früher derselbe Name innert 120 Sekunden, und
  der Scan eines anderen Geräts konnte mitgehen, samt Foto.
- **Findet die App in der Cloud nichts Eindeutiges, sagt sie es:** „Hier gelöscht. In der Cloud habe ich keinen passenden Scan gefunden.“ Die Rückfrage verspricht bei einem solchen Scan auch nicht mehr.
- **Eine unmögliche Zeitangabe** aus einem alten Backup hält das Löschen nicht mehr auf.
- **Geht mit dem Scan die gelernte Art, geht auch ihr Favorit.** Steht die Art aus einem anderen Scan weiter in der Liste, bleibt das Herz bei ihr.
- **Ein Scan, der gerade hochgeladen wird, während das Löschen fragt,** bleibt nicht mehr in der Cloud zurück.
- **„Alle löschen“ meint, was beim Tippen da war.** Was währenddessen gescannt wird, bleibt, hier und in der Cloud.
- **Stehen zwei Karten desselben Scans da, behält die andere ihren Platz in der Cloud und das Foto,** wenn man eine löscht. Wer auch sie löscht, löscht alles. Kannte die Karte, die bleibt, ihre Zeile bis
  dahin nicht, bekommt sie jetzt die der Kopie; vorher wäre der Scan nach dem nächsten Anmelden ganz weg gewesen.
- **Eine gelernte Art geht auf beiden Geräten,** auch wenn die Liste damit leer wird. Vorher schickte das zweite Gerät sie zurück.
- **Ein Foto liegt nur einmal in der Cloud,** auch wenn man direkt nach einem Funkloch auf „Galerie synchronisieren“ tippt; liegen von früher zwei, gehen beide.
- **Ein Art-Vorschlag trägt keinen Standort mehr.** Niemand las ihn, und die Person kann ihren Vorschlag nicht löschen.
- **Seltene Lagen:** eine Uhr, die vorging; ein Hochladen, das länger dauert als die App offen ist; ein Scan, den man aus dem Backup zurückholt, während sein Löschauftrag noch wartet.
- **Legt der Abgleich zwei Karten desselben Scans zusammen, geht nichts verloren:** Eine Berichtigung und beide Notizen kommen mit, und der Verlauf zeigt, wann gescannt wurde, nicht wann hochgeladen.

**Bleibt bewusst:** ein Doppel von früher, das die App nicht eindeutig zuordnen kann, vor allem ohne Empfang gemachte Scans (zwei Karten, jede einzeln löschbar, wie bis v33.172), ältere Backups, die Korrektur eines Scans („falsch erkannt“), ein Art-Vorschlag und der Steckbrief, den die App zu einer neuen Art anlegte. Und ein zweites Gerät, das den Scan schon kennt, zeigt ihn weiter, bis man ihn dort
löscht. Ob er dort von selbst geht, entscheidet Fernando; gebaut und geprüft liegt es bereit.

**Geprüft:** einundzwanzig Fälle gegen eine nachgebaute Cloud, die sich Zeilen und Fotos merkt, einer mit zwei Geräten am Abgleich, dazu Zufallsläufe über gut 35'000 erfundene Verläufe mit zwei Geräten; die Abfragen dazu gegen den echten Server, nur lesend und mit einer erfundenen Person. 102 Gegenproben zur ersten Fassung
und 102 zur Nachbesserung, jede einzeln rot.
Zwei Gegenlesen fanden vorher zehn Punkte; neun trafen zu und sind behoben.

**Offen:** brett:2026-12-25-17b5121e, brett:2026-12-25-9eeda49a, brett:2026-12-25-a7f15c04, brett:2026-12-29-b4f13c70, brett:2026-12-29-e561f282, brett:2026-12-29-d88e49c5, brett:2026-12-29-fe9b4d3a
**Nicht geprüft:** das Löschen eines Fotos am echten Speicher, und wie lange ein Zwischenspeicher ein gelöschtes Foto noch ausliefert.
