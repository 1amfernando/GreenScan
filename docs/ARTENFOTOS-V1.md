# Artenfotos V1 — ein geprüftes Foto je Art, im eigenen Speicher

Auftrag (Fernando, 22.12.2026): „jede Pflanze (oder halt alles andere auch) ein eigenes Bild“, „Es darf nichts selber erfunden werden“, dann:
Fotos in den eigenen Supabase-Speicher — „ja bitte“, „die beste sowie nachhaltigste Lösung“.

## Die eine Regel

**Ein Foto steht nur da, wenn sein Name, seine Lizenz und sein Urheber belegt sind.** Kein erzeugtes Bild: ein KI-Bild einer Art ist eine Erfindung,
und bei Giftpflanzen eine gefährliche. Hat eine Art kein Foto, das alle Stufen besteht, bleibt es wie bisher (Community-Foto, sonst Wikipedia).

## Wege, die geprüft wurden

| Weg | Dafür | Dagegen | |
|---|---|---|---|
| **Eigener Bucket + Verzeichnis im Repo** | niemand ausser dem Betreiber kann schreiben; jede Quelle steht prüfbar im Repo; keine Datenbank-Abfrage je Bild; kein neuer Empfänger | einmaliger Upload | **gewählt** |
| Tabelle `species_images` + Bucket `species-images` (gibt es) | kein App-Code nötig | dort darf jede angemeldete Person hochladen; der Schlüssel ist der EINTRAG, nicht die Art (657 Arten stehen mehrfach in der Liste); eine Abfrage je Bild | bleibt für Community-Fotos |
| Dateien im Git-Repo | kein Upload | die Geschichte des Repos behält jedes ausgetauschte Bild für immer; jede Sitzung und jeder Bau lädt alles mit | nein |
| Direkt von iNaturalist laden | nichts zu speichern | neuer Empfänger (CSP, Datenschutztexte); Bilder können verschwinden oder ausgetauscht werden | nein |

Kosten: der Supabase-Tarif ist „Pro“ (gemessen 22.12.2026); die Bilder liegen weit unter dem Inklusiv-Volumen. Zahlen: „Stand“ unten.

## Auswahl: vier Stufen, jede kann ablehnen

1. **Name.** Nur Arten, deren lateinischen Namen das GBIF-Rückgrat exakt führt. Kandidaten: Beobachtungen von iNaturalist in GBIF (dorthin gelangen nur
   solche mit Forschungsqualität: mindestens zwei Drittel der Bestimmenden sind sich einig), zuerst aus der Schweiz, dann Europa, dann weltweit.
2. **Lizenz.** Am einzelnen BILD geprüft, nicht an der Beobachtung: nur CC0 und CC BY 4.0. Keine NC-, SA- oder ND-Fassung, weil die App verkauft wird.
3. **Zweite Meinung.** BioCLIP (freies Modell für Artbestimmung) vergleicht jedes Bild mit allen Artnamen der Liste. Ein Foto wird nur genommen, wenn
   es die Art unter allen an die erste Stelle setzt, mit mindestens 0,6. *Grenze:* BioCLIP hat an iNaturalist-Bildern gelernt, es ist also kein völlig unabhängiger Zeuge.
4. **Bildinhalt.** Keine Gesichter (Personen haben nicht zugestimmt), keine Herbarbögen, Mikroskop- oder Textbilder, nicht unscharf oder zu dunkel.

Danach werden die Bögen angesehen (alle 1'760 am 22.12.2026, von der KI-Sitzung, nicht von einer Fachperson; 26 Artnamen verworfen). Was die App dazu sagt: „bestimmt von der iNaturalist-Gemeinschaft“ — nicht „sicher bestimmt“.

## Ablage und Auslieferung

- Bucket `art-fotos`: öffentlich lesbar, nur `image/webp`, höchstens 500 KB je Datei, **keine Schreib-Policy** (nur der Betreiber).
- Adresse `v1/<gattung>-<art>-<prüfsumme>.webp`. Die Prüfsumme des Inhalts steht im Namen: ein anderes Bild hat eine andere Adresse. Darum darf der
  Browser es ein Jahr behalten, und kein Bild kann still ausgetauscht werden.
- `data/artfotos.v1.js`: das Verzeichnis (Art → Datei, Lizenz, Urheber, Beobachtung). Geladen erst, wenn jemand eine Art öffnet.
- Schlüssel ist das Binomen: alle Einträge einer Art zeigen dasselbe Foto. Unterarten und Sorten bekommen das Foto der Art mit einem Satz dazu.

## Anzeige

Eine Stelle holt (`_gsCommunityBilderHolen`), drei zeigen: Artenansicht, Vergleich im Scan-Ergebnis, Pilz-Vergleich. Reihenfolge: freigegebenes
Community-Foto → Artenfoto → Wikipedia. Unter jedem Artenfoto stehen Urheber, Lizenz (mit Link), „verkleinert“ und der Link zur Beobachtung — das
verlangt CC BY. Nebenwirkung, gewollt: wo es ein Artenfoto gibt, geht für das Bild keine Anfrage mehr an Wikipedia.

## Pflege

- `scripts/artfotos_auswahl.py` wählt neu aus; vorhandene Arten bleiben, wie sie sind. Neue Art in der Liste → Skript laufen lassen → hochladen.
- **Ein Bild muss weg** (Urheber, Fehlbestimmung): Zeile aus dem Verzeichnis nehmen und Foto-Nummer in `SPERRE` eintragen — die App zeigt es ab dem
  nächsten Update nicht mehr; die Datei im Bucket löschen wirkt sofort.
- `scripts/artfotos_check.js` hält Verzeichnis, Lizenz, Adresse und Anzeige gegeneinander (ohne Netz).

## Stand 22.12.2026

- **1'737 Artnamen mit Foto** = rund 2'700 der 4'552 Einträge; 151 der Arten tragen Giftstufe 3 bis 5. 170 MB, im Mittel 100 KB.
- Kein Foto: 554 Namen, die GBIF nicht kennt; 85 Namen, die heute eine andere Art meinen können (`NAME_NEIN`, Regel „lesarten“); Arten ohne freies Foto
  oder ohne eines, das die Stufen besteht. Schwach vertreten sind Kulturpflanzen: iNaturalist sammelt Wildes.
- **Der Bucket ist seit dem 22.12.2026 angelegt, alle 1'737 Fotos liegen darin** (172'932'592 Bytes; Fernandos Ja vom selben Tag). `bestand`: 1'737 von 1'737
  byte-genau. Geladen wurde über eine Schreibfreigabe für genau diese Dateinamen (ein fremder Name: 403); sie, ihre Funktionen und ihre Tabelle sind wieder
  entfernt, nachgemessen: 38 Policies wie vorher, 178 übrige Dateien wie vorher. Schreiben kann nur noch der Betreiber (Dashboard oder Service-Schlüssel).

## Nachlauf 29.12.2026

- `kandidaten --tiefer` prüft bis zu 30 statt 8 Fotos je Art, für alle Arten ohne Foto; alle Schwellen sind dieselben. 761 Arten hatten freie Kandidaten
  (18'637 Bilder), 315 bestanden die Automatik. Alle angesehen (KI-Sitzung, keine Fachperson): 61 Fotos gesperrt, 35 Nachrücker angesehen, davon 10 Arten ohne Foto gelassen.
- **279 Artnamen kommen dazu, zusammen 2'016.** Kein vorhandener Eintrag ist verändert.
- Lehre: „erste Stelle mit 1,00“ ist kein Beweis. Der Pillenfarn bestand so mit einem Bild, auf dem runde Wassernabel-Blätter zu sehen sind. Das Ansehen bleibt Pflicht.
- Wikimedia Commons (Weg für Kulturpflanzen) ist nicht gemessen: die Schnittstelle antwortete aus der Cloud-Sitzung durchgehend mit 429.
- Upload am 29.12.2026 auf Fernandos Ja: 279 Dateien, danach 2'016 von 2'016 byte-genau; die einmalige Schreibfreigabe ist wieder entfernt.
