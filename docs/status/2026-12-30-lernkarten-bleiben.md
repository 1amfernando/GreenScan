### 2026-12-30 - v33.179: „Üben“ verliert keine Karten mehr

**Anlass:** beim Nachprüfen des Quiz-Pakets auf den Giftdaten von v33.176 (#495) gefunden; die Koordination zog die Reparatur vor.

**Ursache:** Eine Regel beantwortete zwei Fragen: Welche Karte fragt „Üben“, und welche löscht es? v33.176 gab 143 Buch-Einträgen eine belegte Giftstufe (118 stiegen von 0, 25 hatten schon Stufe 3); ihre übrigen Angaben sind
roh. Sie heissen darum nicht mehr „ungeprüft“ (`_unverified`), sondern nur noch „roh“ (`_quelle_einlese`), und das Quiz stellt zu ihnen keine neuen Fragen (`_gsQuizArt`). Das ist richtig. `_gsTrainingArtZuSchluessel` behielt
aber nur Karten zu „ungeprüften“ Arten: Beim Öffnen von „Üben“ fehlten alle Karten zu diesen 143, und mit dem nächsten Speichern waren sie gelöscht, auf dem Gerät und danach im Konto. Gespeichert wurde schon beim blossen
Öffnen, wenn eine Karte still weggelegt wurde.

**Jetzt:** Fragen und Löschen sind zwei Regeln. Eine Karte wird nur gelöscht, wenn ihre Art nicht mehr in der Liste steht (`_gsTrainingEintraege`). Darf „Üben“ sie bloss gerade nicht fragen, ruht sie: nicht gefragt, nicht
gezählt, kein Platz unter dem Deckel von 500, aber auch nicht gelöscht. Zu einem Eintrag, den niemand durchgesehen hat, fragt „Üben“ nur nach dem Namen, deutsch und lateinisch. Gruppe und Standort fragte es bisher auch bei
den ungeprüften; sie sind dort roh: Bei 103 von 977 nennt der Eintrag eine andere Gruppe als die geprüften seiner Gattung („Roßkastanie“ und „Robinie“: Wildpflanze), und „Baum“ galt als falsch.

**Gemessen:** je eine Karte zu 3'346 Arten, beim Öffnen weg: v33.175 1 (die Hornisse, ein Tier) · v33.176 bis v33.178 144 · jetzt 0. Zwei neue Fälle in `quiz_check`: jede Art mal jede Frageart, beim Öffnen, nach einer Antwort
und nach dem blossen Öffnen des Fensters, dazu eine Quiz-Regel, die es noch nicht gibt; und dass eine ruhende Karte nirgends mitzählt. Beide sind auf v33.178 rot. 16 Gegenproben rot. `scan_check` NG1: eine Erwartung angepasst.

**Gegengelesen:** Die erste Fassung hatte nur eine Bedingung mehr. Ein Hinweis aus einer anderen Sitzung (ein kommendes Paket gibt weiteren 122 Arten eine Stufe) und ein unabhängiger Leser (falsche Gruppen, Löschen schon beim
Öffnen, drei blinde Stellen im Fall) führten zu dieser.

**Offen:** nichts
**Nicht geprüft:** Wie viele Leute seit v33.176 Karten verloren haben. Zurückholen kann die App sie nicht. Zwischen zwei Geräten gilt weiter, was der Abgleich sieht: Hat das eine Gerät die Karten zwischen v33.176 und v33.178 verloren,
verliert sie das andere beim nächsten Abgleich auch, denn für ihn sieht das aus wie gelöscht. Eine Karte unter einem lateinischen Namen, den v33.176 berichtigt hat, geht mit dem alten Namen (gemessen: einer, „Dictamnus ailanthus“).
