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

**Bleibt bewusst:** ältere Backups, die Korrektur eines Scans („falsch erkannt“), ein Art-Vorschlag und eine gelernte Art. Und ein zweites Gerät, das den Scan schon kennt, zeigt ihn weiter, bis man ihn dort
löscht. Ob er dort von selbst geht, entscheidet Fernando; gebaut und geprüft liegt es bereit.

**Geprüft:** neun Fälle gegen eine nachgebaute Cloud, die sich Zeilen und Fotos merkt; die Abfragen dazu gegen den echten Server, nur lesend und mit einer erfundenen Person. 102 Gegenproben, jede einzeln rot.
Zwei Gegenlesen fanden vorher zehn Punkte; neun trafen zu und sind behoben.

**Offen:** brett:2026-12-25-17b5121e, brett:2026-12-25-9eeda49a, brett:2026-12-25-a7f15c04
**Nicht geprüft:** das Löschen eines Fotos am echten Speicher, und wie lange ein Zwischenspeicher ein gelöschtes Foto noch ausliefert.
