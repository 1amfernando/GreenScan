v33.@@Q2@@: Quiz – eine Frage, eine richtige Antwort

Quiz-Paket 2. Betrifft die Ersatzfrage des Tagesquiz, Battle, „Üben“, die Quiz-Karte der Startseite und die Zahl im Profil. Kein Server-Teil, keine Migration, kein neuer Speicher-Schlüssel. Die Regeln zu „essbar?“ und „giftig?“ aus Paket 1 und die Gift-Kette bleiben unverändert.

@@COMMITS@@

## Was sich für dich ändert

- **Fair:** Eine Antwort, die auch stimmt, gilt nicht mehr als falsch. Bisher war „Sommer“ falsch bei einer Pflanze mit Saison April bis Juni.
- **Üben und Battle:** fragen neu auch nach Giftigkeit und Essbarkeit, mit den vorsichtigen Antworten aus Paket 1.
- **Startseite:** Die Tagesfrage steht sofort da und springt nicht mehr um.
- **Profil:** Richtige Tagesantworten zählen für „Quiz korrekt“ und die drei Quiz-Meilensteine.

## Vorher und nachher

Gemessen über alle 3'186 geprüften Arten, mit demselben Massstab auf beiden Ständen:

| | vorher | jetzt |
|---|---|---|
| Eine zutreffende Jahreszeit gilt als falsch | 1'635 | 0 |
| Ein zutreffender Standort gilt als falsch | 1'964 | 0 |
| Die richtige Antwort ist roher Text („Gärten, wälder, wegränder“) | 1'155 | 0 |
| Im Eintrag steht nichts, ein Vorgabewert gilt als richtig | 88 | 0 |
| Lernkarten, die still als „richtig“ gebucht wurden, je 60 gezeigte | 20 | 0 |

## Die Quiz-Karte der Startseite

Zwei Funktionen füllten dieselbe Karte. Das alte Schnell-Quiz (`initQuiz`) legte beim Start eine andere Frage hinein, danach kam die Tagesfrage:

| Start | vorher | jetzt |
|---|---|---|
| Netz mit 60 ms | fremde Frage 0,03 s, dann Tagesfrage | Tagesfrage |
| Netz mit 900 ms | fremde Frage 1,7 s, dann Tagesfrage | Tagesfrage |
| ohne Netz | fremde Frage bleibt, „Jetzt starten“, „Battle“ und „Üben“ fehlen | Tagesfrage |

Ihr Knopf „Nächste ›“ brachte immer dieselbe Frage, und jede Wiederholung zählte für die Serie. Weg sind darum das Schnell-Quiz, ein zweites Quiz-Fenster, das niemand öffnen konnte, und der Schlüssel `gs_quiz_streak` im Abgleich. Beim Abmelden wird er weiter geräumt.

## Im Code

- Neu: `_gsQuizFrageFeld` für Name, Gruppe, Saison und Standort. `_gsQuizFrage` ruft sie; was dort zu „essbar?“ und „giftig?“ steht, ist unverändert. `dqBuildQuestion` und `_gsTrainingTypOk` fragen nur noch diese eine Rechnung.
- `_gsTrainingRender` bucht nichts mehr still als „richtig“. Zu Giftigkeit und Essbarkeit gab es nur zwei falsche Antworten, darum fragte „Üben“ nie danach.
- Fällige Lernkarten, deren Frage keine eindeutige Antwort hat, ruhen (dieselbe Regel wie seit Paket 1 bei ungeprüften Arten): nicht gefragt, nicht gezählt, nicht gelöscht. Sie stünden sonst für immer als „heute fällig“ da. `_gsTrTypMerk` merkt sich, was eine Art hergibt: 146 statt 209 ms je Karte bei 483 fälligen.
- `renderDailyQuizTeaser` ist der eine Schreiber der Karte; `initHomeBoard` ruft sie sofort. Die Zahl am Battle-Knopf holt weiter nur der zweite Aufruf vom Server.
- `profileTrackQuizCorrect` hängt jetzt an der Tagesfrage. Vorher rief es nur das Fenster ohne Zugang. Punkte vergibt es keine, die bucht das Quiz selbst. Es läuft nach dem Speichern der Antwort und in `try`: Ein Fehler im Zähler hält die Antwort nicht auf.
- Weg: `dqSeasonBucket`, `dqHabitatBucket`, `initQuiz`, `answerQuiz`, `initQuizModal`, `answerQuizModal`, `closeQuizModal`, `gsUpdateQuizCard`, `shuffleArray`. `index.html` wird @@KUERZER@@ Zeilen kürzer.

## Geprüft

- `quiz_check`: fünf neue Fälle, vier angepasst. Einer aus Paket 1 geht („Battle und ‚Üben‘ fragen wie bisher nicht nach Gift“), weil das jetzt gewollt ist. Einer hält jede falsche Antwort gegen den Eintrag, über alle Arten. Einer zeichnet die Karte ab dem ersten Bild auf, mit und ohne Netz.
- `scan_check`: E4 misst jetzt die Ersatzfrage an 372 Tagen, D1d jeden Eintrag, der eine tiefere Giftstufe nennt als seine Art. Ausgenommen ist der Sumpf-Schachtelhalm: Dort nennt die Liste nur Weidevieh, und danach fragt das Quiz seit Paket 1 nicht. Beide massen vorher Fenster, die es nicht mehr gibt.
- @@GP_Q2@@ Gegenproben, jede einzeln rot.
- Prüfstände: @@SUITEN@@

## Nicht geprüft

- Die Tagesfragen vom Server (eigene Tabelle, `quiz_gen_check`).
- Ob der Server den Erfolg „Quiz-Serie“ annimmt. Die Meldung geht hinaus wie bisher, neu mit der Serie in Tagen.
- Ein echtes Telefon.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_011L7GJBfn6Zd7a7tFKNZK6c
