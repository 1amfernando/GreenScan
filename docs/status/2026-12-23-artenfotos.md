### 2026-12-23 - v33.135: Artenfotos — ein echtes, belegtes Foto für 1'737 Artnamen

**Auftrag:** Fernando, 22.12.2026: „Ich möchte ebenso dass jede Pflanze (oder halt alles andere auch) ein eigens Bild bekommen“ und „Es darf nichts
selber erfunden werden“; auf die Frage nach dem eigenen Speicher „ja bitte. Durchdenke es und finde die beste sowie nachhaltiste Lösung“, auf die Frage nach
Anlegen und Hochladen „Ja bitte“.

**Gebaut (Entwurf `docs/ARTENFOTOS-V1.md`):**
- `data/artfotos.v1.js`: Binomen → Prüfsumme, Lizenz, Urheber, Beobachtung. Geladen erst, wenn jemand eine Art öffnet. `plants.v1.js` ist unverändert.
- Anzeige im Artendetail und in beiden Vergleichen (Scan, Pilz): freigegebenes Community-Foto → Artenfoto → Wikipedia, je mit Nachweis.
- Bucket `art-fotos` in Supabase, öffentlich lesbar, ohne Schreib-Policy (Migration angewandt am 22.12.2026). 1'737 Dateien byte-genau nachgemessen.
- Auswahl (`scripts/artfotos_auswahl.py`): nur CC0 und CC BY 4.0 am einzelnen Bild, Beobachtung mit Forschungsqualität, ein zweites Modell setzt die Art an
  die erste Stelle, keine Menschen im Bild, kein doppeldeutiger Artname.

> **Ein Name ist kein Schlüssel, wenn ihn jemand anders neu vergeben hat.** „Agaricus silvaticus“ ergab bei GBIF einen roten Täubling, „Allium porrum“
> einen sibirischen Lauch: beide Namen führen heute zu einer anderen Art. Die Bestimmung am Foto stimmte, die Verknüpfung nicht. Gefunden hat es das Ansehen.

- `android/build.sh`: `data/artfotos.v1.js` geht ins Android-Paket (Fernando, 23.12.2026: „Android auch“). Die Bilder selbst kommen auch dort aus dem Speicher.
- `scripts/kalender_check.js` (Fall „Pflanzenprofil“): zählte neue Speicher-Schlüssel und war rot, wenn der App-eigene Foto-Umzug (5 s nach dem Start) in den Fall fiel. Nachgestellt (alt rot, neu grün); er wird jetzt vor dem Zählen erledigt.
- Nachzug: der Satz zu den Artenfotos steht in beiden Datenschutztexten (`privacy.html` §4 und in der App; Fernando, 23.12.2026: „ja bitte“). Ohne eigene Nummer.

**Offen:** nichts
**Nicht geprüft:** die Auswahl durch eine Fachperson (die KI-Sitzung hat alle Bögen angesehen); ein echtes Telefon mit langsamem Netz; die neuen Sätze stehen in
fr/it/en/es deutsch da, bis der Übersetzungslauf im Admin-Panel sie holt.
