### 2026-12-24 - v33.164: Die Startseite warnt nur noch, wenn wirklich etwas nicht gesichert ist

**Anlass:** Beim Durchgehen der App mit einem ganz neuen Konto. Auf der Startseite stand nach vier Sekunden „2 Änderungen sind seit über 24 Stunden nicht gesichert“. Dasselbe bei
jedem, der nach mehr als einem Tag wiederkommt. Eine Sekunde später war alles übertragen, und die Zeile blieb trotzdem stehen.

**Geändert:**
- Die Warnung rechnet mit dem Alter der ältesten Änderung, die noch nicht in der Cloud ist (neue Marke `gs_sync_offen_seit`), nicht mehr mit der letzten vollständigen Übertragung.
  Sie zählt nur, was so lange wartet.
- Sie kommt erst, wenn in dieser Sitzung etwas gesendet wurde und nicht ankam, spätestens nach einer Minute. Wer die App gleich nach einer Änderung schliesst, sieht beim nächsten Start
  keine Warnung für etwas, das gerade hinausgeht.
- Sie geht von selbst, sobald alles oben ist, und kommt von selbst, wenn es wirklich steckt. Dieselbe Rechnung gilt für die Einstellungen und für die Zahl in der Nutzungsmessung.

**Geprüft:** `sync_check` auf dem echten Weg und mit vier echten Starts: zurück nach zwei Tagen und neues Konto (der Server nimmt an: nie eine Zeile), Pflanzen und eine gelöschte Ernte, die
seit zwei Tagen stecken (der Server lehnt ab: die Zeile steht da). Auf v33.161 sind alle sieben Fragen dazu rot. 10 Gegenproben, jede einzeln rot.

**Offen:** nichts
**Nicht geprüft:** der echte Server und ein echtes Telefon. Wer heute schon feststeckt, für den zählt nach dem Update die letzte Vormerkung; so alt ist die Änderung mindestens.
