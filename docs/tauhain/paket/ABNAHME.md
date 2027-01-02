# Technische Übergabe und prüfbare Abnahme

## Reproduzierbarer Start

Im ausgepackten Verzeichnis mit Node 24 und Python 3

~~~sh
node vergleich.mjs
cd quellcode
npm ci
npm test
npm run build
cd ..
python3 -m http.server 8080 --bind 127.0.0.1
~~~

Öffne http://127.0.0.1:8080/assets/tauhain/ für den mitgelieferten Stand und http://127.0.0.1:8080/quellcode/dist/ für den Neubau. Zum Test auf dem Handy ein privates HTTPS-Testsystem verwenden. Veröffentliche ausschliesslich den Spiel-Build. Die Einbauhinweise in CLAUDE-Integration.md gelten für den Ausgangsstand. Prüfe sie gegen das aktuelle Repository.

## Befund

Das Spiel ist ein Prototyp mit neun Arten, sechs Gästen, drei Gebäuden, drei Routen und sechs Beeten. Die Stufenzahl wächst unbeschränkt um eins pro 100 XP. Die letzte Saat wird auf Stufe 5 verfügbar. Ein bereits gepflanzter Kürbis im Startgarten ist kein Fehler. Die vier Gartenobjekte werden nach 1, 3, 7 und 14 geöffneten Tagestruhen sichtbar.

vergleich.mjs simuliert ab 1. Januar 2027 lokal mittags 365 Tage. Pro Woche spielt jedes Profil an den ersten 3, 5 oder 7 Tagen für 5, 10 oder 15 Minuten. Die Routine prüft alle 30 Sekunden alle offenen Beete, erntet, sät, giesst und holt Aufgabenbelohnungen ab. Sie lädt den Speicherstand vor jeder Sitzung neu. Kein Ausbau, keine Expedition und kein Scan. Die Referenzwerte in messung.txt wurden mit TZ=Europe/Zurich ermittelt. Das ist ein automatisierter Belastungstest der Regeln. Eine Aussage über tatsächliche Spielfreude braucht Spieltests mit Menschen.

## Architektur und Risiken

- In quellcode/src/rules.js liegen Regeln, Kataloge, Uhr und Speicherformat. Lösen von festen Beetindizes, festen Nachbarschaften und genau drei Aufgaben. In main.js die beiden Stellen mit s.xp%100 durch dieselbe Fortschrittsfunktion wie in den Regeln ersetzen. Neue Kapitel müssen im Profil und in der Spielwelt übereinstimmen.
- beds.js, houses.js, world.js, art.js und view.js enthalten die Darstellung. Bewahre den ruhigen alpinen Stil, Touchkamera, Maus, 2D und den Ersatzmodus. Bei mehr Inhalten nur sichtbare Landschaften laden, Geometrie teilen, Detailstufen und adaptive Auflösung verwenden. Kamera bei Spielpausen anhalten. Erweitere das bisherige Symbolbild icons.webp mit passenden, rechtlich nutzbaren Motiven. Dokumentiere Quellen und Lizenzen.
- Trenne versionierte Inhaltsdaten von Regeln und Darstellung. Beispiel für ein Paketmanifest mit stabilen Schlüsseln

~~~json
{"id":"jahr1.wiese","version":1,"requires":["jahr1.garten"],"levels":[11,22],"entryQuest":"wiese.blutenpfad","species":["sunflower","strawberry","lavender"]}
~~~

Validiere eindeutige IDs, Referenzen, Wertebereiche, zirkuläre Voraussetzungen, Übersetzungen, visuelle Zuordnungen und Erreichbarkeit. Versioniere Spielstand, Inhalt und Programm getrennt. Teste das Einspielen eines kleinen zweiten Pakets ohne Reset.

- Exportiere vor Migration eine unveränderte V1-Sicherung. Migriere in einen separaten Schlüssel und aktiviere erst nach erfolgreicher Prüfung. Erhalte Namen, XP, erworbene Freischaltungen, Bestände, Gebäude, Beete, Zeiten, Funde, Tagestruhen, Reisen und Optionen. Alte XP oberhalb der neuen Skala separat erhalten. Erneutes Laden darf keine Belohnung doppelt vergeben. Bei defekten oder neueren Formaten Original behalten und Wiederherstellung anbieten.
- Offline zuerst. Teste Start nach einmaligem vollständigem Laden im Flugmodus und Versionswechsel ohne veraltete Mischstände. Optionale Cloud-Synchronisation über eine austauschbare Speicherschnittstelle und bestehende GreenScan-Anmeldung. Vorhandene Rechte prüfen, getrennte Benutzer, Konfliktvorschau, Sicherung und Wiederholungen ohne doppelte Buchungen. Ohne Backend einen lokalen Testadapter und dokumentierten Vertrag liefern. Cloud dann ausdrücklich als offen markieren. Keine Geheimnisse im Browsercode.
- Scanner und Sensoren nur mit Einwilligung. Prüfe vorhandene Übergabe und unbekannte Arten, abgelaufene Zeitstempel und doppelte Ereignisse. Keine Fotos und keine exakten Fundorte im Spielstand.

## Freigabekriterien

1. Ein frischer Garten ist sofort spielbar. Teste vollständige Kapitelketten, beide Wege der Wiese, Sammelbuch, Bauen, Rückkehr zur App und Sicherung auf einem zweiten Gerät. Bestehende vier Tests weiterführen, feste Katalogzahl als historische V1-Prüfung erhalten und neue Abdeckung ergänzen.
2. Implementiere eine neue Jahressimulation mit derselben Produktionslogik und einer steuerbaren Uhr. Die Referenzmessung bleibt unverändert. Ergänze Spieler mit abwechslungsreichen Aktionen, einseitigem Anbau, 30 Tagen Pause, Offline-Zeiten, Einstieg im Dezember, Sommerzeitwechsel, Schaltjahr und Zeitrückstellung. Simuliere mindestens 20 reproduzierbare Varianten pro Profil. Nutze keine direkten XP-Gutschriften im Testlauf. Protokolliere Stufen, Entdeckungen, Leerlauf, verfügbare Aufgaben und Ressourcen je Woche. Prüfe automatisch auf negative Bestände, blockierte Pflichtziele und Doppelbelohnungen.
3. Vorgeschlagene Zielkorridore zur Kalibrierung für fünf aktive Tage pro Woche à zehn Minuten, jeweils Median an Kalendertagen 30, 90, 180, 270 und 365 — Stufe 8–15, 28–40, 63–80, 100–120 und 145–150. Intensive Spieler dürfen früher fertig werden. Für gelegentliche Spieler bleibt nach Jahr 1 alles erreichbar. Kein Warten bis zu einem echten Stichtag. Berichte Abweichungen und passe Belohnungen oder Projekte anhand der Messungen an.
4. Prüfe Hoch- und Querformat ab 320 CSS-Pixel Breite, Safe Areas, Tastatur, Touchziele ab 44 × 44 CSS-Pixel, reduzierte Bewegung, Kontrast und Browserzoom. Teste Android Chrome, iOS Safari und Desktop. Ziel bei Kamerabewegung auf leistungsfähiger Hardware 60 Bilder pro Sekunde, im Sparmodus stabile 30. Miss Bildzeiten, Speicherentwicklung, Ladezeit und Geräteerwärmung über 15 Minuten mit dicht bepflanzter Szene. Dokumentiere Geräte, Auflösung und echte Messwerte. Emulator und Hardware getrennt ausweisen.
5. Für jede Jahresversion Regressionstests, Migration alter Teststände, Vorher-Nachher-Bilder, Leistungsbericht, Änderungsprotokoll und getesteten Rückweg vorlegen. Kurze Spieltests mit Menschen sollen klären, ob die Ziele verstanden werden und ob sich die Kapitel unterschiedlich anfühlen. Offene Punkte bleiben in STATUS.md sichtbar.
