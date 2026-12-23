# Darf-ich-hier-Ampel – kurzer Entwurf (freigegeben am 23.12.2026)

## Wozu
Vor dem Sammeln auf der Karte sehen, ob an diesem Punkt etwas gilt (Schutzgebiet, Schiesstag).
Die Ampel gibt nie eine Erlaubnis.

## Wege (gewählt: A)
- A · Live-Abfrage bei swisstopo: aktuell, wenig Code; der genaue Punkt geht hinaus, offline keine Antwort. **Von Fernando gewählt.**
- B · Gebietsdaten in der App: privat und offline; Nachführen nötig, für Schiessanzeigen ungeeignet.
- C · Nur Kartenebene: am einfachsten, aber keine Ampel.

## Bedienung
Im Fenster, das beim Tippen auf die Karte aufgeht, ein Knopf „Darf ich hier sammeln?“.
Gesendet wird erst beim Druck auf den Knopf, nicht bei jedem Tippen (Vorschlag).
Neben dem Knopf steht: „Der genaue Punkt geht an swisstopo.“

## Abfrage
Ein `identify`-Aufruf an `api3.geo.admin.ch` mit allen Ebenen und der Kantonsfläche:
Jagdbanngebiete, Wildruhezonen, Waldreservate, Pro-Natura-Gebiete, Pärke, Hochmoore,
Flachmoore, Auen, Schiessanzeigen.
Nach der Prüfung ergänzt (23.12.2026): Wasser- und Zugvogelreservate, Trockenwiesen und -weiden, Amphibienlaichgebiete, Moorlandschaften (alle gelb).
Die Ebene „Nationalpark“ ist nicht abfragbar; er wird über die Pärke-Ebene (`kategorie` SNP) erkannt.

## Antworten
| Zustand | Wann |
|---|---|
| Rot | Nationalpark, oder Schiessanzeige mit Schiessen am heutigen Tag |
| Gelb | jedes andere Gebiet: Name, Art, Link zum amtlichen Blatt, „Regeln dort prüfen“ |
| Grau | nichts gefunden: „Das ist keine Erlaubnis.“ |
| Nicht prüfbar | offline, Fehler, Antwort unlesbar oder kein Schweizer Kanton |

Jede Antwort nennt: „Kantonale Schontage und Höchstmengen sind nicht geprüft“ und die Quelle.
Kein Grün. Eine veraltete Antwort (anderer Punkt inzwischen) wird verworfen.

## Nicht im ersten Wurf
Kantonale Schontage/Mengen, Gebiets-Umrisse auf der Karte, Abfrage am GPS-Standort, Verlauf.

## Geklärt am 23.12.2026
- Nutzungsbedingungen FSDI: kostenlos im Rahmen des «Fair Use»; Web-Anwendungen mit im Schnitt bis 20 000 Nutzern pro Tag gelten als Fair Use. Quelle wird genannt: «swisstopo / geo.admin.ch».
- Schiessanzeigen: `belegungsdatum`, `zeit_von`, `zeit_bis`, `kein_schiessen` sind gleich lange Listen; Datum `TT.MM.JJJJ`, Zeit `HHMM`. Von 200 gelesenen Objekten hatten 159 kein Datum.
- `gsCreateMap` wird auch auf einem anderen Branch geändert: vor dem Edit absprechen.

## Gemessen am 23.12.2026
Abfrage mit allen Ebenen rund 0,3 s, `Access-Control-Allow-Origin: *`. Treffer je am eigenen Punkt für
Schiessanzeigen, Hochmoore, Flachmoore; Aletschwald und Il Fuorn liefern Schutzgebiete; Punkt ausserhalb der Schweiz liefert keinen Kanton.

## Beim Bau mitzuziehen
CSP `connect-src`, `scripts/sicherheit/97_empfaenger.js`, `privacy.html` §4 und Erklärung in der App
(Ausnahme von der 1-km-Rundung), Übersetzungsschlüssel, `escHtml` für Serverwerte, Prüfstand-Fall
mit nachgestellter Antwort (offline, leer, Nationalpark, Schiesstag), Version und `GS_RELEASES`.
