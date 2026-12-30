v33.@@BD@@: Hinweise verdecken den Scanner und Lina nicht mehr

## Was sich für dich ändert

Nach dem Standort-Hinweis (v33.165) habe ich alles aufgelistet, was fest am unteren Rand hängt. Drei weitere Bänder lagen über der ganzen App:

- **„App auf Home-Bildschirm“** auf dem iPhone in Safari, rund eine halbe Minute nach dem Öffnen, bis zum ✕,
- **„Battle fortsetzen?“** nach einem unterbrochenen Battle, bis zum ✕,
- **„Dein Trial endet in …“**, zwölf Sekunden lang.

Im Scanner lagen sie auf dem Auslöser, bei Lina auf dem Ende der Antwort, also dort, wo eine Warnung oder die Notfallnummer steht.

- **Jetzt stehen sie auf der Startseite**, am selben Platz wie der Standort-Hinweis. Scanner, Lina und jedes andere Fenster bleiben frei.
- **Nie zwei übereinander:** Kommen mehrere, steht eines da. Ist es weg, kommt das nächste.
- **Beim Abmelden gehen sie mit, und mit ihnen ein angefangenes Battle.** Bis jetzt blieb es liegen, und die App bot es der nächsten Person am selben Gerät an.

Texte, Knöpfe, Farben und der Zeitpunkt, zu dem sie kommen, sind gleich.

**Was beim Abmelden genau wegfällt:** nur das angefangene Battle, ein Eintrag im Sitzungsspeicher des Browsers (`gs_battle_ip`). Beendete Battles, Punkte und die Rangliste liegen beim Konto und bleiben.

@@COMMITS@@

## Gemessen

Anteil der Fläche, die unter einem Band liegt (iPhone 390×844 und kleines Telefon 360×640):

| | vorher | jetzt |
|---|---|---|
| Scanner, Auslöser: iPhone-Hinweis | 29 % | 0 |
| Scanner, Auslöser: Battle und Probeabo | 43 % | 0 |
| Scanner, Galerie · weiteres Foto · Kamera wechseln: Battle | 43 % | 0 |
| Lina, „Ausschalten“ und „Profil“ (360×640): alle drei | 100 % | 0 |
| Dialog mit Rückfrage | 0 | 0 |

Auf der Startseite selbst verdeckt ein Band weiter eine Zeile, bis man es schliesst (auf 360×640 den Haken einer Aufgabe). Das war vorher gleich; ich habe am Aufbau der Startseite nichts geändert (#436).

## Im Code

- `_gsBand(el)` legt ein Band in den Kasten `#gs-baender` auf der Startseite. Der Kasten bestimmt Ort und Ebene, das Band nur Farbe und Inhalt. Wer ein weiteres Band baut, gibt es dort ab.
- Das Band zum Probeabo geht nach zwölf Sekunden, **in denen man es sieht**. Es kommt je Sitzung nur einmal; ohne diese Regel wäre es für jeden abgelaufen, der gerade scannt.
- `_gsAbmeldenFenster` leert den Kasten und ruft `_gsBattleClearPersist`. Die Aufräum-Regel dort sieht nur Flächen ab einem Drittel des Bildschirms, ein schmales Band fiel durch.
- Keine Migration, keine Function, keine Änderung an der CSP.

## Geprüft

- `nutzersicht_check` E27: jedes Band auf der Startseite frei, auf dem Scanner weg, nie über Linas Fenster, die Reihenfolge, die Frist, das Abmelden. Auf dem Stand davor ist er rot: alle drei Bänder auf dem Scanner und über Lina, mehrere zugleich, und nach dem Abmelden sind sie noch da.
- @@GP_BD@@ Gegenproben, jede einzeln rot.
- Prüfstände: @@SUITEN@@

## Nicht geprüft

- Ein echtes iPhone in Safari.

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_011L7GJBfn6Zd7a7tFKNZK6c
