# Speicher, Abgleich und Backend-Naht — nächste Generation (Entwurf)

> Entwurf vom 24.11.2026, Stand `a1cf98b` (v33.69). Auftrag (Fernando): „mehr Effizienz, mehr
> Meilensteine, Backend verbessern; Speicherorte, Verdrahtungen und alles dazu brauchen ein
> Next-Gen-Update." **Gebaut sind Scheibe 1 bis 3** (Stand unten in §3); alles andere ist Entwurf. Grundlage sind zwei lesende Karten des
> Quelltexts; nichts wurde im Browser oder gegen den Server gemessen. Was ich selbst nachgezählt
> habe, ist mit ✔ markiert, alles andere ist gelesen und braucht zuerst einen roten Prüfstandsfall.

## 0 · Was Fernando entscheiden muss (nur Entscheidungen, keine Technik)

Du hast am 24.11. geschrieben: „Selber für mich alles erledigen." Das tue ich für alles, was sich im Repo
erledigen lässt. Unten steht, was ich ohne Antwort tue — und die zwei Dinge, die nur du tun kannst.

| # | Frage | Ohne Antwort mache ich | Was es dich kostet, wenn es liegen bleibt |
|---|---|---|---|
| 1 | **Fünf Datenbank-Änderungen warten auf dich** (Sicherheit; Liste und Reihenfolge in `docs/FUER-FERNANDO.md` §30). Ich wende an der Live-Datenbank nichts an — das bleibt deine Hand, oder du sagst es mir ausdrücklich mit Namen der Änderung. | nichts | Die Lücken, die sie schliessen, sind live offen. **Eine hat ein Datum: vor dem 31.12.2026, 23:00 UTC** — dann vergibt die Datenbank das Jahres-Pro an die drei Ersten im Quiz, und ohne die Änderung gewinnt, wer die öffentlich lesbaren Lösungen nachschlägt (`docs/RISIKEN.md` §1). |
| 2 | **Sollen von Hand eingetragene Messwerte in die Cloud?** Heute liegen sie nur auf dem Gerät und gehen beim Abmelden. | Es bleibt, wie es ist. | Wer das Gerät wechselt, verliert seine Handmessungen. Ein Ja braucht eine sechste Datenbank-Änderung von dir. |
| 3 | **Soll ein Viertel der App-Grösse eingespart werden,** indem die Erklär-Texte aus der Hauptdatei in die Doku umziehen? | Nein — erst mit deinem Ja. | Jedes Update überträgt rund 490 KB mehr als nötig. Der Eingriff ist gross und berührt jede Sitzung, die parallel arbeitet. |
| 4 | **Reihenfolge der nächsten Schritte.** | Wie in §3: Scheibe 1 bis 3 sind gebaut; als Nächstes der ruhige Abgleich (5, spart Datenvolumen), dann zwei Geräte je Feld (4). | — |
| 5 | **Tempo oder Kosten.** | Sparsam: eine Scheibe nach der anderen, kleine Gegenprüfung, die volle Prüfung fährt die CI. | Schneller ginge es mit grossen Agenten-Runden — das kostet spürbar mehr. |
| 6 | **Dein Laptop.** Der Ordner „Greenscan" steht in deiner Remote-Control-Liste, der Rechner bietet ihn Cloud-Sitzungen aber nicht an (Ursache nicht sicher: meist liegt der Ordner in einem versteckten Verzeichnis oder in `~/Library`, oder die Claude-App braucht ein Update). | Ich arbeite weiter in der Cloud. | Nichts für dieses Projekt — alles, was ich brauche, liegt im Repo. |


## 1 · Was die Messung zeigt

| Frage | Zahl |
|---|---|
| Schlüssel im Gerätespeicher | 223, mit 351 Schreibstellen; 74 Schlüssel haben mehr als einen Schreiber |
| Stellen, an denen man EINEN neuen reisenden Schlüssel von Hand eintragen muss | **9** (eine Liste: bis zu 13) |
| Felder im state-Blob, die bei zwei Geräten als Ganzes ersetzt werden | 40, mit EINEM Merker „ungesendet" für alle |
| Supabase-Anfragen in den ersten 9 Sekunden nach dem Start | rund 35, etwa 8 davon doppelt |
| Anfragen des Dauer-Abgleichs (alle 2 Minuten und bei jedem Fokus) | 11–12 je Durchgang, drei ganze Blobs; bis zu 36 Durchgänge je sichtbarer Stunde bei gleichem Takt (30 aus dem 2-Minuten-Takt, 6 aus dem 5-Minuten-Aufrufer; je nach Phasenversatz 35–41), also rund 400–490 Anfragen (bis v33.104 stand hier „rund 330“ — ohne den 5-Minuten-Aufrufer) |
| Anteil der Kommentare an der Übertragung von `index.html` | 26 % (490 KB von 1,88 MB gzip) |
| Mindestdauer des Start-Bildschirms, unabhängig vom Gerät | 2,7 s, reine Zeitgeber |

Die neun Handgriffe je Schlüssel sind die Ursache der schwersten Funde: jede Sitzung, die einen
Schlüssel anlegt, vergisst mit einiger Wahrscheinlichkeit eine Stelle. So geschehen bei
`gs_reminder_prefs`, `gs_dq_training`, `gs_kal_filter` — und, neu gefunden, bei den Geräten.

## 2 · Leitidee

**Ein Schlüssel, ein Eintrag.** Ein Speicher-Register beschreibt je reisendem Schlüssel: in
welchem Blob er reist, unter welchem Feldnamen, nach welcher Regel zwei Geräte zusammengeführt
werden, welcher Deckel gilt, und ob er beim Abmelden geht. Es kommt in zwei Schritten, nie als
Umbau in einem Zug:

1. **Erst Deklaration und Prüfung.** Das Register trägt die Regel ein, die HEUTE gilt; ein
   Prüfstandsfall hält Hinweg, Rückweg, Backup und Abmelde-Listen dagegen. Kein Verhalten ändert
   sich. Das allein hätte die Geräte-Lücke gefunden.
2. **Dann je Feld eine bessere Regel**, einzeln, jede mit einem Fall, der vorher rot ist. v33.68
   hat gezeigt, warum: „je Eintrag zusammenführen" ohne Löschmarke holte Gelöschtes zurück.

## 3 · Die Scheiben

Eine Scheibe ist ein PR und eine Version. Reihenfolge: Datenverlust → falsche Aussage → Kosten → Wartung.

| # | Scheibe | Was sich ändert | Fall zuerst (rot gegen heute) | Grösse |
|---|---|---|---|---|
| 1 | **Was aufgezeichnet wird, bleibt** — *gebaut am 24.11.2026* | Ein gespeicherter GPS-Track wird für den Abgleich vorgemerkt (vorher ersetzte der nächste Abgleich die Liste durch die der Cloud — nachgestellt). Eigene Rezepte und Heilmittel tragen ihr Konto: das nächste Konto sieht sie nicht, sein Backup nimmt sie nicht mit, gelöscht werden sie nicht. XP aus einem Offline-Fenster wird beim Nachlesen des Profils nicht doppelt gebucht (Befund des Koordinators zu v33.69). Neue Prüfung „Kein Rückweg ohne Hinweg". **Geräte und Regeln reisen bewusst noch NICHT** — als ganze Liste ersetzte ein Gerät die Geräte des anderen; sie kommen mit Scheibe 4. | `sync_check` H13 (Track), H12 (XP, Cloud 1210 statt 1220), „Kein Rückweg ohne Hinweg" · `sicherheit_check` 98_schluss_e (eigene Rezepte) — H12, H13 und der Rezept-Fall gegen v33.69 rot | klein |
| 2 | **Der Pflegeverlauf verliert nichts und wächst nicht endlos** | Ein Deckel für alle drei Schreiber des Verlaufs, nach Zeit sortiert (heute wirft die nächste Notiz ab 200 Einträgen die NEUESTEN Abhak-Einträge hinaus). Ein Tagebuch-Foto ohne Empfang geht in die Foto-Warteschlange statt als Base64 in die Pflanzenliste. | `kalender_check`: 205 Abhak-Einträge, eine Notiz, der jüngste steht noch da · `sync_check`: im Pflanzen-Blob steht kein `data:image` | klein |
| 3 | **Das Register, erste Stufe** | `GS_SPEICHER`: die 49 Blob-Schlüssel plus die zwei Geräte-Schlüssel mit Blob, Feld, heutiger Regel, Deckel, geht/bleibt. Nur Deklaration und Prüfung in beide Richtungen. | `sync_check` „Register": ein eingetragener Schlüssel ohne Hinweg oder ohne Rückweg ist rot (Gegenprobe mit einem erfundenen Schlüssel) | mittel |
| 4 | **Zwei Geräte, je Feld** | Tagebuch, Friedhof und Saatgut werden je Eintrag zusammengeführt (Stempel und Löschmarke wie Pflanzen). Im state-Blob bekommen die additiven Felder (Erfolge, Quiz-Archiv, Lernkarten) eine eigene Regel statt „der ganze Blob gewinnt". Favoriten erst mit Löschmarke. Geräte und Sensor-Regeln reisen ab hier — je Eintrag nach Id, das Wetter-Gerät höchstens einmal. | `sync_check` „Zwei Geräte": A setzt offline einen Favoriten, B erwirbt einen Erfolg — nach beiden Abgleichen steht beides auf beiden | gross, in zwei PRs |
| 5 | **Ruhiger Abgleich** | Der 2-Minuten-Pull holt nur die drei Zeitstempel und lädt einen Blob erst, wenn er neuer ist. Tagebuch, Ernte, Scans, Rolle und Einstellungen nur bei Anmeldung und nach längerer Abwesenheit. Der Start holt jede Tabelle einmal; vier Anfragen ins Leere entfallen. | `sync_check` „Ruhiger Pull": zweiter Pull ohne Änderung stellt höchstens 3 Anfragen · neuer Fall „Start zählt" hält die Zahl der Start-Anfragen als Deckel | mittel |
| 6 | **Garten-Versand einmal statt dreifach** | Die Warteschlange ersetzt nach Tabelle und Id und reiht nur geänderte Zeilen ein (heute: 3 Gärten und 40 Pflanzungen = 43 Anfragen je Änderung, plus der ganze Blob). Die vier Plan-Wege schreiben über `gsCloudSync` statt die ganze Zeile selbst — das schliesst auch Brett `3dee`. | `sync_check`: eine Pflanzung ändern → genau 1 Upsert · nach „Plan speichern" genau ein Schreiber auf `user_gardens` | mittel |
| 7 | **Start ohne Wartezimmer** | Der Start-Bildschirm endet, sobald die Artenliste da ist, statt nach 2,7 s Zeitgebern; Schritte ohne Wirkung entfallen. Ein Taktgeber pausiert die rund 14 Dauer-Zeitgeber im verborgenen Tab. | `perf_check` bekommt die Spalte „bedienbar" · `robust_check`: jedes Start-Intervall erklärt, ob es verborgen läuft | klein |
| 8 | **Ein Backup, das alles enthält** | Die Export-Datei entsteht aus demselben Bauer wie das Cloud-Backup (heute fehlen ihr Tagebuch, Ernte, Saatgut, Pläne, Fundorte und Favoriten). | `backup_check`: jede Liste aus `GS_LISTEN_EINGANG` steht in der Datei | mittel |
| 9 | **Weniger übertragen** | Rezepte und Heilmittel (376 KB) in eine eigene Datei, im Offline-Vorrat. Erzähl-Kommentare aus `index.html` nach `docs/` — das ist der grösste Hebel (ein Viertel jeder Auslieferung), aber auch der riskanteste Eingriff. | `offline_check`: Rezepte ohne Netz weiter da · `robust_check` „Kommentar-Deckel" | gross, eigene Entscheidung |

**Stand Scheibe 5 (v33.104, gebaut):** der Takt fragt drei Stempel, die Glocke und die Einstellungen (4–5 Anfragen); ein Blob kommt bei einem anderen Stempel sofort und ohne neuen Stempel spätestens 15 Minuten plus höchstens ein Takt nach seinem letzten vollständigen Lesen — **solange die App sichtbar ist und Empfang hat**. Daraus folgt eine Regel für den Betrieb: **wer eine der drei Blob-Zeilen (`user_plants`, `user_gardens`, `user_app_state`) von Hand in der Datenbank ändert, setzt `updated_at` mit** (`updated_at = now()`). Ohne neuen Stempel sieht ein offenes Gerät die Änderung erst nach bis zu 17 Minuten, und schiebt es in der Zwischenzeit seinen eigenen Stand hoch, ersetzt es die Zeile (Brett, Befund D-1).

**Stand Scheibe 4, erster PR (gebaut am 23.12.2026, state-Blob):** das Gerät merkt sich den Stand, den es und die Cloud zuletzt gemeinsam hatten (`gs_sync_basis_state`, nur Prüfsummen, geht beim Abmelden). Ist hier etwas ungesendet und dort etwas Neues, gilt je Feld die Seite, die seit diesem Stand etwas geändert hat; bei Regel `drei_wege` je Eintrag. Eine Löschmarke je Liste braucht es dafür nicht: „war gemeinsam, fehlt hier" heisst „hier entfernt". Der Push geht nur noch auf die Zeile, die das Gerät gelesen hat (`PATCH … updated_at=eq.<Stempel>`); hat ein anderes Gerät geschrieben, wird zuerst zusammengeführt. Prüfstand: `sync_check` H16. Grenzen:

- Ändern beide denselben Einzelwert (Quiz-Statistik, Region), gewinnt das Gerät, das zuletzt abgleicht. Ohne Basis (erster Start mit dieser Fassung) gilt bis zum ersten Abgleich die alte Regel.
- ~~Eine Liste ganz zu leeren kommt auf dem anderen Gerät weiter nicht an („leer überschreibt gefüllt nicht").~~ Seit v33.181 kommt es an: Der Stand nennt in `geleert`, wo die Basis Einträge
  kannte und jetzt keiner mehr steht, und die Basis des anderen Geräts sagt, welche gemeinsam waren. War die Liste hier immer leer, fehlt die Basis oder kennt die App `geleert` nicht, bleibt der Schutz
  (`sync_check` H18).
- Ein Gerät mit einer älteren App-Fassung überschreibt weiter ohne Bedingung.
- Geht die Antwort auf einen Push verloren und wird genau der eben gesendete Eintrag danach entfernt, kommt er einmal zurück.
- **Offen, zweiter PR:** Tagebuch, Friedhof, Saatgut, Geräte und Sensor-Regeln je Eintrag; Pflanzen- und Garten-Blob gehen weiter ohne Bedingung hoch.

### Scheibe 1 — was sie nach zwei Gegenprüfungen enthält, und ihre Grenzen

Zwei Prüfungen haben den ersten Stand der Scheibe korrigiert (ein Gegenprüfer am Diff, eine Lese-Prüfung des
Koordinators an v33.69). Eingebaut, je mit einem Fall, der vorher rot war (`sync_check` H12–H14,
`sicherheit_check` 98_schluss_e):

- **XP:** der Puffer ist `max(Puffer, lokal − Cloud)` — die Differenz allein verlor XP, sobald ein zweites
  Gerät die Cloud inzwischen erhöht hatte. Der Puffer geht beim Abmelden nicht ans nächste Konto.
- **Rezepte:** ein eigenes Rezept wird beim ANLEGEN gestempelt. Bestand ohne Stempel wird **nicht** geraten
  zugeschrieben; er bleibt sichtbar wie bisher, bis das eigene Cloud-Backup ihn als Besitz belegt
  (`gsSnapshotRestore` stempelt, was es zurückbringt). Verborgene Einträge stehen im Speicher vorn, damit die
  eigenen nach dem Wiederanmelden oben bleiben, und überleben „Alle Daten löschen" eines anderen Kontos.
- **Löschmarken:** sie gelten auch im Zweig ohne ungesendete Änderungen und gegen lokale Einträge, nicht für
  `gp_`-Pläne (deren Löschen muss wiederholbar bleiben), und eine Wiederherstellung nimmt sie zurück. Ein Track
  wird nach seinem Beginn gelöscht, nicht nach seiner Stelle in der Liste.

Bewusst offen (steht auf dem Brett bzw. in Scheibe 4):

- ~~Ein schon abgeglichenes Gerät mit ungesendetem state überschreibt weiter, was ein anderes Gerät eintrug.~~ Behoben mit Scheibe 4.
- Nach einer Track-Aufzeichnung gilt der ganze Garten-Bereich als ungesendet; ein älterer offener Plan
  (`current`) gewinnt dann gegen den neueren der Cloud.
- App-Stände vor v33.69 kennen die zwei neuen Marken-Listen nicht und lassen sie beim Schreiben fallen; das
  Gerät, das gelöscht hat, schreibt sie beim nächsten Abgleich wieder hinein.

Nicht in meinem Bereich, aber gefunden: vier Vollflächen-Fenster (gespeicherte Pläne,
Baum-Planer, Track-Detail, Avatar-Auswahl) hängen an keinem gemeinsamen Weg — Android-Zurück
sieht sie nicht. Das geht als Befund aufs Brett.

### Scheibe 2 — der Pflegeverlauf verliert nichts (gebaut am 24.11.2026)

Gemessen, bevor gebaut wurde (alle drei Fälle rot gegen den Stand davor):

- **Der Deckel warf das Neueste hinaus.** `p.diary` hat drei Schreiber und zwei Reihenfolgen: Abhaken setzt vorn
  an und behielt den Anfang, eine Notiz hängt hinten an und behielt das Ende. Ab 200 Einträgen kostete eine
  Notiz das jüngste Abhaken, ein Abhaken die jüngste Notiz (mit Foto). Jetzt EIN Deckel nach Zeit
  (`gsCapWithArchive(…, 'zeit')`, `GS_PFLEGEVERLAUF_MAX`): das Älteste wandert ins Archiv, die Reihenfolge der
  übrigen bleibt. Prüfstand: `kalender_check` „Pflegeverlauf · der Deckel", beide Richtungen.
- **Ein Tagebuch-Foto ohne Empfang lag als base64 in der Pflanzenliste** — in den 5 MB des Gerätespeichers und
  im Pflanzen-Blob, der bei jeder Änderung ganz hochgeht. Jetzt wartet es im Ausgangskorb (IndexedDB), der
  Eintrag trägt einen Platzhalter, der Flush trägt die Adresse im EINTRAG nach (gesucht nach Pflanze und Zeit
  des Eintrags, nicht nach dem Platzhalter). Der Platzhalter geht weder in den Blob noch ins Backup.
- **Der Altbestand zieht nach** (`gsDiaryFotosNachziehen`, höchstens fünf je Lauf): direkt hochladen, Adresse
  einsetzen. Scheitert der Upload, bleibt das Bild im Eintrag, wie es ist — ein Umzug darf nichts unsicherer machen.
- **Aufgeben heisst archivieren.** Nach acht vergeblichen Anläufen legte der Foto-Flush das Bild weg; der Korb
  war seine einzige Kopie. Jetzt geht es ins Archiv (Einstellungen → Speicher → Archiv sichern) und verlässt
  den Korb nur, wenn das Archiv es angenommen hat. Das gilt für alle Fotos im Korb, nicht nur fürs Tagebuch.
- **Erst schreiben, dann melden:** der Tagebuch-Eintrag sagte „gespeichert", ohne den Speicher zu fragen. Bei
  vollem Speicher bleibt jetzt das Formular mit der Eingabe stehen, mit einem Satz. Prüfstand: `speicher_check`.

Die Gegenprüfung (drei Linsen, je Fund ein Widerleger; 16 Funde, alle bestätigt, 14 eingearbeitet) hat die
erste Fassung an der wichtigsten Stelle korrigiert: der Korb gab nach acht Anläufen auf, und jeder Netzfehler
zählte als Anlauf — ein Foto, das vorher sicher im Eintrag lag, wäre nach acht Funklöchern aus dem Tagebuch
verschwunden. Jetzt zählt nur ein Nein des Servers, ein Tagebuch-Foto geht beim Aufgeben zurück in seinen
Eintrag, „Speicher voll" lässt es im Korb, das Nachtragen wartet auf den ersten Abgleich und hebt den
Änderungsstempel nicht, Tagebuch-Fotos gehen ohne Überschreiben hinauf, die Backup-Datei trägt das Bild, und
der Pflanzenfriedhof wird gefunden. Auf dem Brett: `2026-11-24-0ca8` (der Deckel archiviert vor dem
Speichern) und `2026-11-24-e247` (Frage: kommt der Korb für Pflanzen- und Fund-Fotos live überhaupt durch?).

Grenzen: das Hochladen selbst ist gestellt (kein Server von hier); die Storage-Policies sind live nicht
nachgemessen. Die Fotos im Verlauf einer GARTEN-Pflanzung gibt es nicht (das Formular kennt nur
„Meine Pflanzen").

### Scheibe 3 — das Register, erste Stufe (gebaut am 24.11.2026)

`GS_SPEICHER` in `index.html`: **51 Schlüssel**, je EIN Eintrag — in welchem Blob er reist und unter welchem
Feld, welche Regel heute zwischen zwei Geräten gilt (`eintrag_stempel` · `eintrag_marke` · `ganz` ·
`vereinigung` · `verbund`), wer ihn auf dem Rückweg schreibt (`ueber`), ob er beim Abmelden geht oder bleibt
(mit Grund, wenn etwas Reisendes bleibt), sein Deckel, und ob er überhaupt hochgeladen wird (`hinweg:false`
für die zwei Geräte-Schlüssel). Der Abgleich selbst tut danach dasselbe wie vorher.

- **Zwei Hand-Listen lesen jetzt das Register:** der Backup-Rückweg (`_gsApplyStateBlob` →
  `_gsSpeicherStateFelder`) und die Zuordnung Schlüssel → Bereich (`_gsSpeicherBereiche`, vorher das Literal
  `STATE_KEYS` mit 52 Zeilen; abgeleitet sind es dieselben 52 plus `gs_geloescht`).
- **Der erste Fund kam beim Eintragen:** `gs_kal_filter` steht seit v33.35 im Blob und kam aus dem Backup nie
  zurück (alt und neu direkt gemessen). Genau die Klasse, für die das Register gebaut ist.
- **Prüfstand:** `sync_check` „Register“ — Hinweg (die drei Blob-Bauer, aus dem Quelltext), Rückweg (der
  Abgleich oder der benannte Übernehmer), Backup (plants/garden am Quelltext, der state-Teil wirklich
  gefahren: Probewerte → echter Bauer → Schlüssel weg → `_gsApplyStateBlob`), die zwei Abmelde-Listen, die
  Stempel- und Marken-Listen, die Deckel und der Bereich; in beide Richtungen, zehn Gegenproben (acht mit
  verbogenen Fakten, zwei mit verbogenem Quelltext).

- **Gegenprüfung** (zwei Linsen, je Fund ein Widerleger; 14 Funde, 6 bestätigt, alle eingearbeitet): die Regel
  `ganz` verschwieg das Mischen auf einem nie abgeglichenen Gerät; `gs_wissen_read` vereinigt nur bei Übernahme
  (eigene Regel `vereinigung_uebernahme`); Geräte und Sensor-Regeln lagen im Backup und kamen nie zurück — jetzt
  schon; und der Fall verlangt für den Rückweg eine Schreib-Form statt einer blossen Nennung (zehn Gegenproben).

Was die erste Stufe NICHT tut: sie nimmt dem Hinweg (`_buildStateBlob`) und dem Rückweg (`stateMap`) ihre
Hand-Einträge nicht ab — beide tragen Sonderfälle je Schlüssel; das ist Scheibe 4. Von den neun Stellen je
Schlüssel sind zwei weg, und die übrigen sieben macht der Prüfstand rot, wenn eine fehlt. Die `regel` ist
eine Aussage, die nur an zwei Stellen gebunden ist (Stempel- und Marken-Liste); ob „ganz“ im Einzelfall
stimmt, hält kein Fall.

## 4 · Backend

Im Repo lässt sich das meiste ohne Server-Änderung bauen (Scheiben 1–9). Drei Dinge brauchen dich:

- **Die fünf Migrationen `20261110_*`** sind fertig und nicht angewandt (FUER-FERNANDO §30). Eine
  hat eine Frist: der XP-Deckel im Quiz, 31.12.2026.
- **Ein Start-Bündel** (`fn_start_buendel`): eine Abfrage statt rund 14 kleiner beim Start. Lohnt
  erst nach Scheibe 5 und braucht eine Migration; ohne sie fällt die App auf die heutigen
  Einzelwege zurück.
- **Das Backend-Inventar** (`docs/backend-inventar.json`) ist vom 02.09. und 83 Tage alt. Es
  nachzuziehen braucht zwei lesende Abfragen an der Live-Datenbank.

## 5 · Bewusst nicht

- Die 351 Schreibstellen auf ein Schreib-Tor umstellen — ein Sweep über den Monolithen, kein Gewinn vor Scheibe 3.
- Die drei Blobs in Supabase in Tabellen je Liste aufteilen — braucht Migrationen und bricht alte App-Stände.
- Eine Build-Pipeline, um Kommentare beim Ausliefern zu entfernen — widerspricht „kein Build, kein npm".

## 6 · Was du entscheidest (ausführlich; die Kurzfassung mit meinen Vorgaben steht in §0)

1. **Reihenfolge:** einverstanden mit 1 → 2 → 3, oder soll der ruhige Abgleich (5, spart am meisten Datenvolumen) vorgezogen werden?
2. **Hand-Messwerte:** sie liegen nur auf dem Gerät und gehen beim Abmelden. Sollen sie ein Zuhause in der Cloud bekommen?
3. **Kommentare umziehen (Scheibe 9):** ja oder nein — ein Viertel weniger Übertragung gegen einen grossen Eingriff.
4. **Tempo oder Kosten:** eine Scheibe nach der anderen mit kleiner Gegenprüfung (sparsam), oder mehrere parallel mit grossen Agenten-Runden (schneller, teurer).
