### 2026-12-30 - v33.181: Was du entfernst, bleibt weg

**Anlass:** drei Funde vom Bau von „Gelöscht heisst gelöscht“ (Brett 2026-12-29-b4f13c70, d88e49c5, e561f282) und einer vom Prüfen (v33.179: `offline_check` war auf dem Stand davor einmal rot, einmal grün).

**Neu:**
- **Notiz und „Falsch erkannt“ gehören zum Scan, der dasteht.** Beide gingen über seine Stelle in der Liste: Legte ein Abgleich inzwischen einen neueren davor, traf es den Nachbarn. Dasselbe galt für die Galerie
  (Raster und je Art) und die Liste. Jetzt nennt jeder Knopf die Kennung des Scans. Gibt es ihn nicht mehr oder ist der Speicher voll, sagt es ein Satz, und der getippte Text bleibt stehen.
- **Eine geleerte Liste bleibt leer.** Der letzte Favorit, das letzte gespeicherte Rezept oder die letzte Stimme kam vom zweiten Gerät zurück. Beim Nachmessen kamen zwei Tasten dazu, die schon auf EINEM Gerät nicht
  hielten: „Löschen“ im Suchverlauf und „Verlauf löschen“ im Pflanzendoktor räumten nur hier, nach dem nächsten Start stand alles wieder da. Der Stand sagt jetzt ausdrücklich, was jemand geleert hat: wo vorher Einträge standen und jetzt keiner mehr steht.
- **Ein leeres Gerät löscht nichts.** Stand hier nie etwas, oder nahm der volle Speicher die Einträge des anderen Geräts nicht an, behält jenes seine. Der eigene Stand geht dann erst hinauf, wenn der fremde hier ankam;
  bisher ersetzte die nächste Änderung dort, was das andere Gerät dazugetan hatte.
- **Ein fehlender Schlüssel ist kein Leeren.** Räumt die App eine beschädigte Liste weg, holt sie sie aus der Cloud, statt sie dort auch zu verlieren.
- **Mit dem letzten Scan geht die Art aus den automatischen Sammlungen** („☠️ Giftige“, „🌳 Bäume“). Sie bleibt, solange ein anderer Scan (auch einer, den nur die Cloud kennt), eine eigene Pflanze, ein Fund oder eine
  eigene Sammlung sie trägt, auch unter einem anderen Namen. Ohne Empfang oder wenn die App dabei zugeht, folgt es später. „Alle löschen“ gilt für die Arten dieser Scans.
- **Das Sortieren räumt nichts mehr weg, wenn eine Antwort fehlt oder abreisst.** Bisher las es das als „nichts da“ und nahm Arten heraus oder legte eine Sammlung ein zweites Mal an.
- **Fehlt die Artenliste, tut die App nicht so, als wäre sie da.** Die eine freigegebene Art aus der Cloud kam bisher auch in eine leere Liste. Danach nannte die Scan-Karte den Grünen Knollenblätterpilz „gegengeprüft“, die Startseite
  sagte nichts mehr, das Sortieren löschte „☠️ Giftige“ und „🌳 Bäume“ in der Cloud, und kam die Liste doch noch, fehlten ihr die Verwechslungshinweise. Jetzt wartet die Art auf die Liste, das Sortieren auch.

**Gelesen:** drei unabhängige Leser und je ein Gegenprüfer; ihre Funde sind behoben oder stehen unten. Der wichtigste: Meine erste Fassung hielt jede leere Liste für geleert.

**Gemessen:** `scan_check` GL22 und GL23, `sync_check` H18, `offline_check` 24, 24b und 24c: auf dem Stand davor rot, jetzt grün. 101 Gegenproben, alle rot.

**Bleibt, wie es ist:** Ein zweites Gerät, das den gelöschten Scan noch zeigt, sortiert die Art beim nächsten Mal wieder ein. Ob es den Scan von selbst entfernen soll, ist Fernandos Entscheidung. Wer einen Scan berichtigt, behält die
verworfene Art in den Sammlungen, solange die Cloud-Zeile den alten Namen trägt. Wer eine Art von Hand in eine automatische Sammlung legt und sie auch gescannt hat, verliert sie dort mit dem letzten Scan.

**Offen:** brett:2026-12-30-d31f5e1d, brett:2026-12-30-d34a90a1
**Nicht geprüft:** zwei echte Geräte und die echte Datenbank; die Cloud ist im Prüfstand nachgebaut.
