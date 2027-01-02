# Tauhain für GreenScan

## Auftrag an Claude

Arbeite auf einem eigenen Branch. Prüfe zuerst den aktuellen GreenScan-Build, dessen Pfade, CSP und Service Worker. Integriere Tauhain als optionalen Menüpunkt und teste den Rückweg. Lass Scanner, Pflanzenkatalog, Nutzerprofile und bestehende Spielstände intakt. Liefere einen Diff mit Testergebnis. Eine Veröffentlichung erfolgt separat.

## Einbau

1. Kopiere nur assets/tauhain/index.html nach assets/tauhain/index.html im Projekt. Die fertige Seite enthält alle Ressourcen und Lizenztexte. Bewahre quellcode separat für künftige Änderungen auf.
2. Verlinke im Menü mit <a href="/assets/tauhain/">Tauhain spielen</a> im gleichen Tab. Diese Variante passt zur GreenScan-Struktur mit scripts/bau.py und den Einschränkungen für Frames. Prüfe nach dem Build die ausgelieferte Datei und den Rückweg in den Einstellungen. Bei restriktiver CSP für Inline-Code passende Hashes pro Build erzeugen oder Skripte und Stile beim Build auslagern. Keine globale Lockerung.
3. Optional nach einer bestätigten Bestimmung im gleichen Tab und auf derselben Origin nur den wissenschaftlichen Namen und die Uhrzeit übergeben. Beispiel für die Walderdbeere

~~~js
try {
  sessionStorage.setItem('greenscan.tauhain.scan.v1',
    JSON.stringify({latin: 'Fragaria vesca', at: Date.now()}))
} catch {}
location.assign('/assets/tauhain/')
~~~

Der Start liest den Eintrag einmalig innerhalb von 24 Stunden. Für eine bereits geöffnete Spielseite unterstützt ihr Fenster auch das Ereignis greenscan:species mit detail.latin. Teste den Tagesbonus, eine Wiederholung und eine unbekannte Art. Keine Bilder, Koordinaten oder Schlüssel übergeben. Die neun Artnamen stehen in src/rules.js. Das Spiel funktioniert eigenständig.

## Betrieb und Abnahme

- Unter quellcode mit Node 24 nacheinander npm ci, npm test und npm run build ausführen. Danach dist/index.html ins Spielverzeichnis kopieren. Zum lokalen Test aus dem entpackten Paketordner python3 -m http.server 8080 starten und /assets/tauhain/ aufrufen.
- Für Offline-Neustarts in GreenScan beide URL-Varianten /assets/tauhain/ und /assets/tauhain/index.html vor dem Ausschluss der Assets in sw.js über NAV_SEITEN auf die gespeicherte Spielseite abbilden, diese vorladen und die Cacheversion erhöhen. Im Flugmodus prüfen, dass die Spielseite statt der App-Shell erscheint.
- Spielstand in localStorage unter greenscan.tauhain.v1, Optionen separat mit Suffix .options. Lokal und veränderbar. Keine Serverökonomie. Vor einem Wechsel der Domain oder des Geräts in den Einstellungen exportieren und danach importieren. Vor Änderungen am Schema Migration und Rücksicherung testen.
- Prüfe auf Android, iOS und Desktop Ernten, Pflanzen, Giessen, Tageswechsel, Wiederaufnahme, Kamera, 2D, Export und Import. Bei Geräten ohne WebGL2 kann die Ersatzdarstellung langsamer sein. Vor Freigabe Bildrate und Speicher auf echten Geräten messen.
