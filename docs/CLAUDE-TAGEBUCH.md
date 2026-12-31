# CLAUDE-TAGEBUCH.md — die ausführlichen Kapitel zu CLAUDE.md

> Ausgelagert am 22.12.2026, wörtlich und mit denselben Abschnittsnummern: §3.3, §4 bis §4f und §7.1. Ein Verweis
> „CLAUDE.md §7.1“ meint dieses Kapitel. **Warum:** `CLAUDE.md` liest jede Sitzung bei JEDEM Schritt mit — gemessen
> 245'000 Token, in einer Sitzung 46 % von allem, was sie an einem Tag las.
>
> **So wird es benutzt:** nie ganz lesen, sondern `grep -n "<Funktion oder Stichwort>" docs/CLAUDE-TAGEBUCH.md`.
> Neue Lehren, Messungen und Begründungen kommen HIERHER, in den Abschnitt, zu dem sie gehören; nach `CLAUDE.md` nur,
> was jede Sitzung bei jedem Schritt braucht. Die Kurzform für alle KIs ist `docs/memory/`.

### 3.3 · Single Source of Truth pro Domäne
> **Und eine ZAEHLUNG ist dasselbe Versprechen wie eine Nachschlagung**
> (v33.06). `_gsPflanzeFinden` deckt „welche Pflanze ist das?" ab; „hat die
> Person ueberhaupt Pflanzen?" beantwortete jede Anzeige selbst — mit
> `myPlants.length`. Gemessen mit 0 eigenen Pflanzen und 2 Garten-Pflanzungen:
> der Tagesplan sagte „Noch keine Pflanze", waehrend die Zeile darueber
> „2 Aufgaben warten auf dich" zeigte und „Meine Pflanzen" „2 Pflanzen"
> auswies. Wer eine Pflanzenzahl braucht, ruft **`gsPflanzenZahl()`**;
> Pruefstand `nutzersicht_check` E10. Und die zwei Fallen aus dem Bau des
> Falls: `gsRenderGardenOverview` faellt auf den `localStorage` zurueck, wenn
> die Variable leer ist — **ein Zustand, der nur an einem der beiden Orte
> gesetzt wird, ist nur halb hergestellt**. Und **ein Tor hinter einem anderen
> Tor braucht seinen eigenen Zustand**: das „Erste Pflanze anlegen" der
> Garten-Uebersicht sitzt hinter „keine Schritte" und ist unerreichbar,
> solange Aufgaben anstehen.

| Domäne | Quelle | Niemals direkt mutieren |
|---|---|---|
| User-Standort | `localStorage.gs_user_location` | globale Var `userLocation` (legacy alias) |
| Auth-Token | `localStorage.gs_sb_token` | nicht in Code zwischenspeichern |
| User-Plan/Tier | Supabase `v_user_entitlements` | NICHT auf `localStorage` für Server-Decisions vertrauen |
| KI-Modell | `localStorage.gs_claude_model` | wird auto-bestimmt durch Fallback-Chain |
| Lina-Gedächtnis | Supabase `coach_conversations` / `coach_messages` | (gsBrain/`gs_brain_memory` ENTFERNT — siehe §4) |
| Was Lina beim Öffnen von selbst sagt („Mir fällt auf“, seit v33.118, L3) | `_gsLinaAuffaellig()` — höchstens `GS_LINA_AUFFAELLIG_MAX` (3) Punkte aus Rechnungen, die es schon gibt: Frost aus `gsFrostGefaehrdet()` (nur `kommt`, nur mit bekanntem Alter bis `GS_FROST_MELDEN_ALTER_H`, der Satz nennt Wetterdienst und Stand), Schädling oder Krankheit aus `gsSchaedlingeNotiert()` (Kategorie, 14 Tage, „notiert am“), die Ernte-Schätzung aus `gsKalenderEreignisse` (`ernte:<id>`, nur mit Kulturdaten, 7 Tage, „voraussichtlich“; seit v33.120 gibt es sie nur, wenn `_gsPflanzeGiftig(p)` `false` sagt — R3 im Kalender prüft es, L3 liest nur R3; Brett 865e4e4c), das Muster aus `_gsPflegeMuster()`; gezeichnet von `_gsLinaAuffaelligHtml()` im leeren Gespräch, seit v33.168 klein auch unter dem letzten Gespräch nach dem Öffnen (`_gsLinaAuffaelligImGespraech`, bis zur nächsten Nachricht, nie unter einem Notfall), nur mit Einblick; „Lina fragen“ (`gsLinaAuffaelligFragen(this)`) füllt nur das Feld | eine eigene Frost-, Schädlings- oder Ernte-Rechnung daneben; eine Wortsuche im Tagebuch; ein Leerzustand („alles in Ordnung“); der Block als Nachricht (`_gsLinaMsgs`, `coach_messages`, Kontext an die KI); ein Wert im `onclick`; ein Platzhalter des Lesers („Schädling“, „🐛 Eintrag“) als Zitat; ein „erntereif“ für eine Pflanzung, deren Art die App als giftig kennt oder nicht prüfen kann (`_gsPflanzeGiftig` `true` oder `null`); eine zweite Giftregel in L3 neben R3 |
| Welche Pflege kam oft später als geplant? (seit v33.117, L2) | `_gsPflegeMuster()` — aus den ABGEHAKTEN Einträgen von `p.diary` (`_gsTbAbgehakt`, `action` = Aufgabe), beide Listen, nur aktive Aufgaben, je Tag einmal (`_gsDayKey`), Abstände in Kalendertagen (`_gsDayDiff`) gegen das Intervall (`_gsPflegeIntervall`); zu spät über Intervall + max(2 Tage, ½ Intervall), ein Muster bei 3 von den letzten 5; „nicht prüfbar“ mit Grund (kein Intervall, weniger als 4 Erledigungen, Giessen draussen oder ohne bekannten Standort); an Lina nur als `_gsPflegeMusterZeile()` und nur mit Einblick | Abstände in Millisekunden (um Mitternacht und beim Wechsel der Sommerzeit falsch — `datum_check` T9); eine Handnotiz oder ein Eintrag von Lina als Erledigung; ein Muster ohne Intervall, aus weniger als vier Erledigungen oder beim Giessen draussen; „vergessen“ (ein Verschieben hinterlässt keine Spur im Verlauf); ein Name ohne `_gsLinaKurz` in der Zeile |
| Linas Vorlieben (seit v33.116, L1) | `gs_lina_profil` im state-Blob — drei Felder aus `GS_LINA_PROFIL_WERTE` (Anbau · Zeit pro Woche · Erfahrung), mit der uid; gelesen nur über `_gsLinaProfil()`, geschrieben nur über `_gsLinaProfilSchreiben()` (Rückgabe von `setItem`, dann `markDirty('state')`), im Kontext nur mit Einblick als `_gsLinaProfilZeile()`, zurück aus der Cloud über `_gsLinaProfilEingang` | Freitext; ein Wert ausserhalb des Vokabulars (auch auf einer Karte von Lina); ein leeres Objekt als Löschen (reist nicht — der Schutz v32.23 hält es für einen Unfall); das Profil in `_gsLinaSicherheit` oder in einer Warnung |
| 3D-Modell eines Gartens (seit v33.136) | `gsGartenModell(g)` — bei jedem Öffnen aus `gardens`, `gs_plantings`, Aufgaben, Geräten und Wetter gerechnet; Platz einer Pflanzung über `_gsPflanzungLage` (`x_m…h_m` + `platz_in`), Haus und Bäume über `gsGartenDinge(g)`; geschrieben über `_gsPflanzungSetzen` / `_gsGartenSetzen` | das Modell oder sein Bild speichern; einen geschätzten Platz als bekannt zeigen; `garden.dinge` roh lesen |
| Was der Planer schon weiss (seit v33.136) | der Garten selbst (`nord, form, umriss, feucht, ph, planer`) über `_gsPlanMerken` / `_gsPPwissenSetzen`; Messwerte über `gsGartenSensorAngaben(g)` mit Quelle und Alter | ein eigener Speicher-Schlüssel; einen angenommenen oder gemessenen Wert am Garten festschreiben |
| Boden, Wasser, Klima und Ernte-Spanne eines Plans oder Gartens (seit v33.136) | `gsWelt(plan, opts)` — je Tag Sensor vor Wetterdienst (`gs_welt_wetter`) vor mittlerem Klima, Herkunft über `_gsWeltQuelle`; Animationen nur durch `_gsFilmPruefen` | eine zweite Boden- oder Wasserrechnung; `GS_WELT_KLIMA` als Messwert ausgeben (Richtwerte); eine Zahl in einer Animation speichern |
| Garten-Zwilling | `localStorage.gs_garden_twin` (über `gsTwinGet`/`gsTwinSave`) | nie direkt parsen — `gsTwinNormalize` klemmt und verwirft |
| Mischkultur | Supabase `plant_companion_matrix` / `v_companion_lookup` | **keine** Nachbarschaftstabelle im Code anlegen |
| Geräte | `localStorage.gs_geraete` (`gsGeraete` / `_gsGeraeteSchreiben`); für **gekoppelte** Geräte (`cloud_id`) ist Supabase `devices` die Instanz für Status, `paired_at`, Firmware (`gsGeraeteCloudAbgleich`, seit v32.62) und der Server meldet die Alarme | nie den Status eines gekoppelten Geräts lokal raten; `cloud_id` nur nach `_gsSchreibOk` setzen; das Token nie speichern |
| Messwerte | `localStorage.gs_messwerte`, **nur** über `_gsMesswerteAnhaengen` / `gsMesswertEintragen` (seit v32.52: ein Weg, Dublettensperre auf Gerät · Messgrösse · Zeit) | nie direkt `push`en — der Deckel und die Sortierung nach `ts` hängen daran |
| Tageswerte der Sensoren (dauerhaft) | `localStorage.gs_sensor_tage`, **ein** Schreiber `_gsSensorVerdichten` (in `_gsMesswerteAnhaengen`, VOR dem Deckel) | gelesen nur über `gsSensorTage(geraet, groesse)`. Nur `quality` 2 (`_gsMwGut`); ein Tag wird nur durch mindestens so viele Werte ersetzt; Luft und Regen erst ab 20 abgedeckten Stunden als ganzer Tag. Voll = `false`, dann bleibt der Zeiger des Abgleichs stehen. `docs/VORAUSSICHT.md` §1.1 |
| Quiz-Tag | `dqDayKey()` — **UTC**, weil der Server mit `current_date` rotiert; die Anzeige der Grenze rechnet `dqNaechsteFrage()` | nie `new Date().toISOString()` je Anzeige, nie die lokale Mitternacht |
| Pflanzen- und Gartenlisten zwischen ZWEI Geräten (seit v33.66) | `_gsMergeEintraege(lokal, cloud, {schmutzig, tomb, ohneId})` — EINE Rechnung je Eintrag nach id: der spätere `geaendert`-Stempel gewinnt, ohne Stempel oder bei Gleichstand das lokale, wenn es ungesendet (dirty) ist; einseitige Einträge bleiben, ausser eine Löschmarke (`gs_geloescht` `{liste:{id:ms}}`, 90 Tage, höchstens 300 je Liste, im state-Blob und im Snapshot, auf dem Rückweg eine VEREINIGUNG) ist jünger. Gestempelt wird an den Engpässen `savePlantsToStorage` / `saveGardenData` (`_gsStempeln`). `gsSyncUserDataOnLogin` geht für `ps_myplants`, `gs_gardens`, `gs_plantings` immer hindurch und schreibt über `_gsListeEinspielen`; nach jedem `await` gilt `_gsPerson()` | nie eine ganze Liste aus der Cloud über die lokale legen (`myPlants = pd.plants`); keine zweite Merge-Rechnung neben `_gsMergeEintraege`; Tagebuch, Ernte-Log, Friedhof und Saatgut sind NICHT gestempelt (viele Schreiber, kein Engpass — offen, STATUS (jn)) |
| Strecke, Zeit, Tempo und Höhe einer aufgezeichneten Tour (seit v33.171) | `gsTrackComputeStats` → `_gsTrackMessen`; Feld, Tour, Liste, Karte und GPX lesen nur das. Nie Punktepaare selbst zusammenzählen: Ein GPS-Fehler treibt über rund 25 s, darum schluckt eine Schwelle je Paar langsames Gehen und zählt zugleich das Schwanken im Stehen (5 km ergaben 2,4 km, eine Stunde Stehen 764 m). `neu` an einem Punkt heisst: davor war eine Pause, nichts verbinden. Keine Tempo-Grenze unter Fahrtempo: bis v33.174 galt alles über 70 km/h als Sprung, im Auto 0 m (gemessen bei 120 km/h: 9'967 m Soll). Ein Loch (über 10 s ohne Fix und über 50 m) wird weder verbunden noch gezählt, sondern genannt; die Glättung wird mit dem Tempo kürzer, sonst schneidet sie jede Kurve ab. Prüfstand `gps_check` spielt die echte Aufzeichnung. |
| Ein Blob geht erst hoch, wenn er GELESEN wurde (seit v33.68) | `gsCloudSync._flush` schiebt `user_plants` / `user_gardens` / `user_app_state` nur, wenn `_gsInitialSyncDone` gilt oder `_gsBlobGelesen[scope]` die uid dieser Sitzung trägt (gesetzt in `gsSyncUserDataOnLogin` nach einem Lesen OHNE Fehler; 0 Zeilen zählen). Wer den Garten-Blob von Hand liest und zurückschreibt, nimmt `_gsGartenBlobLesen(r)` (da · leer · fehler · gewechselt) — nur über „da“ oder „leer“ wird geschrieben. Bei ungesendetem Stand werden Pläne und Tracks je Eintrag zusammengeführt, mit Löschmarken (`_gsLoeschmarke`, `GS_GELOESCHT_LISTEN` = die drei Stempel-Listen + `gs_garden_plans` + `gs_gpx_tracks`; seit v33.179 `GS_GELOESCHT_MARKEN` dazu mit den Scans, die als Zeilen reisen und darum nicht im Register stehen); ein ungesendeter state auf einem Gerät ohne `gs_sync_synced_at_state` wird je Schlüssel gemischt (`_gsStateMischen`). Ein ungelesenes Profil trägt `_ungelesen`: nichts darüber zurückschreiben, nicht als Cloud-Stand rechnen (`gsXpBootSync`), nachlesen über `_gsProfilNachlesen` | einen Lesefehler als „leer“ nehmen und dann die ganze Zeile schreiben; eine Liste je Eintrag zusammenführen, ohne zu fragen, wie ein LÖSCHEN darin überlebt (ohne Marke kommt das Gelöschte zurück — `sync_check` H10); einen Ersatzwert (xp 0) als gemessenen Stand behandeln |
| Was gilt, wenn zwei Geräte den state-Blob geändert haben (Scheibe 4) | `_gsDreiWege(lokal, cloud, basis, regel)` gegen die Basis `gs_sync_basis_state` (`_gsStandLesen` / `_gsStandSchreiben`, Prüfsummen über `_gsKanon`, weil jsonb Schlüssel umordnet). Geschrieben nach dem Übernehmen, dem Zusammenführen und einem angenommenen Push. Der Push ist bedingt (`_gsStateKopf`); den Stempel setzt der Server-Trigger, er kommt aus der ANTWORT. Prüfstand: `sync_check` H16 | die Basis schreiben, obwohl der Speicher einen Wert ablehnte (der fehlende Eintrag gälte als hier entfernt); einen Spiegel im Arbeitsspeicher (`favs`, `_recipeFavs`, `_gsRecentSearches`) nach dem Abgleich nicht neu lesen; den selbst geschickten `updated_at` für den der Zeile halten |
| Ein Schlüssel, der zwischen zwei Geräten REIST (seit v33.77, Scheibe 3 von `docs/SPEICHER-V2.md`) | `GS_SPEICHER` — je Schlüssel EIN Eintrag: `blob` (`plants` · `garden` · `state`), `feld`, `regel` (was heute zwischen zwei Geräten gilt: `eintrag_stempel` · `eintrag_marke` · `ganz` · `drei_wege` · `vereinigung` · `vereinigung_uebernahme` · `verbund`), `ueber` (der Übernehmer auf dem Rückweg), `abmelden` (`geht` / `bleibt` mit Grund), `deckel`, `hinweg:false` (kommt zurück, reist noch nicht hin). Daraus gelesen: der Backup-Rückweg (`_gsApplyStateBlob` über `_gsSpeicherStateFelder`) und Schlüssel → Bereich (`_gsSpeicherBereiche`). `sync_check` „Register“ hält Hinweg, Rückweg, Backup, `GS_USER_KEYS` / `GS_KEEP_ON_LOGOUT`, `GS_STEMPEL_LISTEN` / `GS_GELOESCHT_LISTEN`, Deckel und Bereich dagegen | einen reisenden Schlüssel anlegen, ohne ihn dort einzutragen (der Prüfstand nennt dann jede vergessene Stelle); eine zweite Zuordnung Feld → Schlüssel oder Schlüssel → Bereich von Hand daneben; eine `regel` eintragen, die der Abgleich nicht wirklich anwendet |
| Der Abgleich zwischen zwei Geräten im laufenden Betrieb (seit v33.104, Scheibe 5 von `docs/SPEICHER-V2.md`) | `gsSyncPullNow(reason)` → die Umhüllung `window.gsSyncUserDataOnLogin(anlass)` → der Abgleich. EIN Eingang für Start, Anmeldung, Rückkehr, Takt und „Jetzt abgleichen“; drei Formen des Anlasses: keiner (alles, Blobs immer) · `{neben:true}` · `{ruhig:true}`. Der Abgleich fragt erst `select=updated_at` der drei Zeilen und lädt einen Blob nur, wenn ein Stempel ein anderer TEXT ist als der zuletzt mit `data` gelesene (`_gsBlobStempel`, im Arbeitsspeicher, je uid; `_gsAbgleichRuhigMoeglich`); einer anders → alle drei über den vollen Weg, der Zustand zuerst. Ruhe gibt es nicht, solange ein Blob ungesendet vorgemerkt ist. Neben-Tabellen (Tagebuch, Ernte, Scans, Rolle, Alt-Sensoren, Schlüssel): ohne `anlass` (Start, Anmeldung, „Jetzt abgleichen“) immer; im Takt nur nach `GS_ABGLEICH_VOLL_MS`, wenn ein anderes Gerät schrieb, ein Abruf scheiterte oder Ruhe nicht möglich war (ungesendeter Blob, kein gemerkter Stempel); bei Rückkehr und „wieder online“ ab `GS_ABGLEICH_FOKUS_MS`; das Tagebuch immer, wenn die Blobs gelesen wurden; Glocke und Einstellungen in jedem. Die Sperre zählt (`_gsPullSperre`); ein Lauf wird je Person UND Sitzung geteilt (`_gsSitzungNr`, `_gsAbgleichFremd` nach jedem `await`). `applyAllPrefs` stellt dieselbe Sprache nicht neu ein (sonst ein eigener Push je Takt). Prüfstand: `sync_check` H15, H15b–H15j, H15l | einen Abgleich am Eingang vorbei rufen (`_gsOrigSyncOnLogin`) oder `_gsPullInFlight` / `_gsSyncPullInProgress` von Hand setzen (merken und zurückstellen liess die Sperre nach zwei überlappenden Läufen für immer stehen); sich darauf verlassen, dass ein Stempel sich bei JEDER Änderung ändert (darum liest ein Durchgang ohne Anlass die Blobs immer, jeder nach `GS_ABGLEICH_VOLL_MS` — `_gsBlobLeseTs`); einen Stempel merken, dessen Inhalt nicht eingespielt ist (Lesefehler, Schreib-Nein des Speichers — `_gsSchreibNeinNr`); zwei Stempel mit „älter/neuer“ vergleichen oder gegen `gs_sync_synced_at_*` (zwei Uhren); einen Schreiber auf `user_plants` / `user_gardens` / `user_app_state` bauen, der `updated_at` nicht setzt — auch von Hand in der Datenbank (der ruhige Takt des anderen Geräts sähe ihn nicht — erst das nächste Lesen aller Blobs holt ihn: Start, Anmeldung, „Jetzt abgleichen“ oder bis zu `GS_ABGLEICH_VOLL_MS` plus ein Takt später; `sync_check` H15g hält die Schreiber fest, Fall (20a) die Verzögerung); `gsPrefsPull` aus dem Takt nehmen, solange `gsPrefsPushNow` den ganzen Block schickt |
| Name und Einheit einer Ernte (seit v33.119, Nachlese zu Scheibe 5) | `_gsErnteName(e)` — `pflanze` zuerst (so schreiben die zwei Formulare), dann `plant`, `name`, `crop`; „?“ und leer sind kein Name (`_gsErnteNameFehlt`). Gelesen von der Fruchtfolge des Planers (`_gsPlanFolge`: Vorgänger ist, was VOR der frühesten Aussaat des Plans geerntet wurde — nicht „vor dem Planjahr“; ohne Aussaatdatum gilt der 1. Januar; eine Ernte an einer Pflanze aus „Meine Pflanzen“ ist nur ein Hinweis, und nur solange die Pause läuft; der Satz sagt „geerntet (Ernte-Buch)“, nie „in deinem Beet“ — das Ernte-Buch nennt kein Beet) und vom KI-Kontext des Planers. Die Einheit: `gsErnteUnitBekannt(u)` sagt, ob `gsErnteUnitDb` sie kennt; eine unbekannte Einheit im Bestand steht mit ihrem gespeicherten Wert da (`gsErnteUnitLabel`) und wird nicht summiert. `robust_check` „Ernte-Einheit“ hält jede Option jedes Einheiten-Wählers gegen `gsErnteUnitDb`, `planer_check` R5 die Fruchtfolge | `h.name` an einer neuen Stelle (dieselbe Klasse wie `_gsScanZeit`, `_gsFundZeit`: der Leser ist die Regel, nicht das Feld); eine Option in einem Einheiten-Wähler, die `gsErnteUnitDb` nicht auf sich selbst abbildet („Tasse“ wurde still zu kg); eine gespeicherte Ernte umschreiben, um eine Einheit zu berichtigen |
| Ernte in der Cloud (`garden_harvests`) — EIN Schreiber (seit Scheibe 5 von `docs/SPEICHER-V2.md`) | `gsCloudSync.pushHarvestAdd` / `pushHarvestDel`; jede Speicherstelle ruft ihn selbst (`gsErnteAdd`, `gsHarvestSubmit`, die Altbestand-Übernahme, `gsErnteDelete`). Er schreibt als Upsert auf den Primärschlüssel (`?on_conflict=id`, `resolution=merge-duplicates`): eine Zeile, die schon da ist, wird mit der ganzen Zeile des Hauptwegs überschrieben, statt dass die Warteschlange an 23505 hängen bleibt. Der zweite Weg (`gsGardenSync.pushHarvest`, ein Haken auf `gs_ernte_log`) ist entfernt; was von ihm noch in `gs_garden_sync_queue` liegt, verwirft `flushQueue`. Beim Einspielen (Anmelde-Abgleich) bleibt ein Name, den das Gerät kennt, gegen ein „?“ oder einen leeren Namen aus der Cloud stehen (`_gsErnteNameFehlt` — die eine Frage für beide Seiten; der Name bleibt auf dem Gerät, zurückgeschrieben wird er nicht); `gsGardenSync.pullAll` bildet die Ernte mit `pflanze` und Notiz ab. Und die Warteschlange des Hauptwegs verliert nichts mehr, was WÄHREND eines laufenden Uploads eingereiht wird: `_flush` liest sie nach den `await`s neu und nimmt nur heraus, was in diesem Lauf erledigt wurde (vorher schrieb es den Stand vom Beginn zurück — die zweite Ernte bei langsamem Netz, ein Löschen oder ein Tagebuch-Eintrag im selben Fenster wurden nie gesendet, Stand „ok“; für eine Ernte fing das nur zufällig der zweite Weg auf). Prüfstand: `sync_check` H15l (acht Lagen) | einen zweiten Schreiber auf dieselbe Zeile (er las `plant`, das Log schreibt `pflanze`: jede von Hand gespeicherte Ernte ging als „?“ hinaus und überschrieb per Upsert den Namen — live, nur lesend gemessen am 08.12.2026: 2 von 4 Zeilen); einen Haken auf einen Speicher-Schlüssel, der bei JEDEM Schreiben sendet — auch wenn ein Abgleich schreibt; aus einem ZWEITEN Schreiber ein Feld als `null` oder einen Ersatznamen über eine Zeile legen, die der erste geschrieben hat (der eine Schreiber besitzt die ganze Zeile und schickt sie ganz — auch seine `null`; die zwei alten Ersatznamen „Unbekannt“ und „Ernte“ für namenlose Alt-Einträge in der Nachlieferung v24.23 und der Altbestand-Übernahme stehen weiter da); einen INSERT ohne `on_conflict` in eine Warteschlange, die bei einem Fehler stehen bleibt; eine Warteschlange nach einem `await` mit dem Stand von VOR dem `await` zurückschreiben. `gsGardenSync` ist für Gärten, Pflanzungen und Tagebuch weiter ein zweiter Schreiber derselben Bauform (brett:2026-12-08-a072); die zwei „?“-Zeilen stehen weiter in der Cloud (brett:2026-12-08-93be) |
| Pflegeverlauf einer Pflanze und seine Fotos (seit v33.75) | `p.diary` hat DREI Schreiber (`gsQuickDone`, `gsDoneAllDue`, `gsAddDiaryEntry`) und EINEN Deckel: `gsCapWithArchive('plant_diary', p.diary, GS_PFLEGEVERLAUF_MAX, 'zeit')` — die ältesten nach `_gsEintragZeit(e)` gehen ins Archiv, die Reihenfolge bleibt. Ein Foto, dessen Upload scheitert, wartet im Ausgangskorb (`gsQueuePhoto(bucket, b64, {kind:'diary', ref:'<Pflanzen-Id>\|<ts>'}, uid)`), der Eintrag trägt `gsphoto://<n>`; `_gsApplyPhotoUrl` sucht den EINTRAG nach Pflanze und Zeit (auch im Pflanzenfriedhof) und antwortet `true` · `false` (Ziel fehlt) · `'voll'` (Speicher sagte Nein — das Foto bleibt im Korb). Der Flush zählt nur eine Ablehnung des Servers als Versuch (`window._gsUploadGrund`), trägt erst nach dem ersten Abgleich nach und hebt den Änderungsstempel nicht (`_gsLeiseSpeichern` / `_gsStempelLeise`); nach acht Ablehnungen geht ein Tagebuch-Foto zurück in seinen Eintrag, jedes andere ins Archiv. Altbestand: `gsDiaryFotosNachziehen`. Die Backup-Datei trägt das Bild (`_gsBackupFotosEinbetten`) | `'head'`/`'tail'` an einer Liste mit mehr als einem Schreiber; base64 in einen Eintrag einer Liste, die im Blob reist; einen Platzhalter in Blob, Snapshot oder Datei; ein `false` von `_gsApplyPhotoUrl` als „darf weg“ lesen, ohne `'voll'` zu kennen; ein Hintergrund-Schreiber, der `geaendert` hebt (er schlägt im Zwei-Geräte-Abgleich die Arbeit eines anderen Geräts) |
| Profilbild einer eigenen Pflanze (seit v33.174) | `p.photo` (Adresse, `data:` oder Platzhalter `gsphoto://<n>`) mit `p.fotoAm`, der Zeit der Wahl. Gewählt in `gsHandlePlantPhoto` (ein Versprechen auf die verkleinerten Daten, `_gsPflanzeFotoWahl`), nachgetragen in `_gsPflanzeFotoNachtragen` NACH dem Speichern des Texts, ersetzt durch die Adresse in `_gsApplyPhotoUrl` — nur, wenn keine neuere Wahl gilt. Hochgeladen wird aus dem Korb ohne Überschreiben, ein Schlüssel je Foto (`it.key` und `it.queued_at`), weil `user-plant-photos` keine Leseregel hat. Jeder Eingang ins Formular leert es zuerst (`_gsPflanzenFormular`). Prüfstand: `save_check`, `offline_check` 9c, `nutzersicht_check` E32/E33 | ein Foto vor dem Speichern hochladen oder das Speichern darauf warten lassen; `photo` ohne `fotoAm` setzen; `editingPlantId` von Hand setzen; den Korb mit Überschreiben laden |
| Lernkarten („Üben") | `localStorage.gs_dq_training` über `gsTrainingLaden()` / `gsTrainingBuchen(schluessel, richtig)`; Schlüssel = normiertes Binomen + Fragetyp (die ART, nicht der Eintrag) | nie direkt schreiben — Deckel, Karteileichen-Räumung und `markDirty('state')` hängen daran; und nie `gs_dq_stats` mitzählen: Üben ist vom Tagesquiz getrennt. Drei Fragen, drei Regeln (seit v33.179): Welche Art NEU gefragt wird, sagt `_gsQuizArt`; ob eine GEÜBTE Karte gerade gefragt wird, `_gsTrainingArtZuSchluessel`; gelöscht wird sie nur, wenn `_gsTrainingEintraege` nichts mehr findet, die Art also nicht mehr in der Liste steht. Alles andere ruht (`t.ruht`: nicht gefragt, nicht gezählt, kein Platz unter dem Deckel). Nie wieder ein Löschen an eine Quiz-Regel hängen |
| Arten in einem FREITEXT (Lina, Chat) | `_gsArtenTreffer(text)` — ganzer Name oder ganzes Binomen an Wortgrenzen, plus das letzte Wort eines mehrteiligen Namens (≥ 10 Zeichen, gegen die deutsche Deklination); der Umgangsname zieht seine FAMILIE mit; je Art durch `_gsArtAnzeige` | nie den Vergleich aus `getSmartAnswer` nachbauen (er nimmt IRGENDEIN Wort — „braune Blätter" ergibt die Braune Krustenflechte), nie bei mehreren Arten eine auswählen (`[0]` ist die Dateireihenfolge), und nie eine Zusage geben, wenn der volle Name gar nicht in der Frage stand |
| Quiz-Kategorie | `supabase/functions/_shared/quiz_gen_regeln.mjs` (`QUIZ_KATEGORIEN` + `QUIZ_KAT_ALIAS`), in der App gespiegelt als `GS_QUIZ_KATEGORIEN` / `GS_QUIZ_KAT_ALIAS`; angezeigt **nur** über `_gsQuizKatLabel(slug)` | nie `quiz.category` roh anzeigen (es gab 35 Schreibweisen aus drei Quellen), nie eine Kategorie erfinden — was das Vokabular nicht kennt, wird verworfen bzw. bleibt leer |
| Quiz-Antwort zu „essbar?“ und „giftig?“ (seit v33.182) | `_gsQuizFrage(sp, typ)`: was bei dieser ART richtig ist (`a`) und drei Antworten, die sicher falsch sind (`f`); `null` heisst nicht fragen, bei einem ungeprüften Eintrag immer. Gelesen werden alle Einträge der Art; Doppelgänger über `_gsQuizDoppel` (ohne eigene Arten und ohne Vorlagen, die Frage des Tages ist auf jedem Gerät dieselbe) | eine eigene Liste falscher Antworten; „Essbar“ ohne Zusatz bei einem Pilz oder bei einer Art, von der EIN Eintrag warnt; ein leiseres Wort als bisher; `_gsSammelSicher` im Quiz (es kennt die eigenen Arten) |
| Quiz-Serie und -Statistik | `gs_dq_stats` über `dqStatsBuchen(correct)` (bucht Serie, Versuch, Jahreswechsel) und `dqSerie()` (die LEBENDE Serie) | nie `stats.streak++` und nie `stats.streak` in einer Anzeige — eine gerissene Serie steht sonst weiter da |
| „Heute schon gespielt" | `localStorage.gs_dq_tag_<datum>` über `dqTodayKey()` / `dqGetToday()`; Deckel `GS_DQ_TAGE_MAX` | kein eigener Tagesschlüssel daneben — er müsste in `GS_USER_PREFIXES` und in den Deckel |
| Abhaken („erledigt") | `p.tasks[key].lastDone` UND ein Eintrag in `p.diary` mit `source` — geschrieben von `gsQuickDone(id, key, wann?)` (dorthin gehen auch `doneTask`, die Fällig-Karte und der Kalender; seit v33.168 trägt `wann` einen früheren Tag nach: ein späteres Erledigt bleibt, der Server bekommt kein „jetzt“) und von `gsDoneAllDue()`; gelesen über `_gsTbAbgehakt(e)` (beide Merker) und `_gsTbTitel(e)` | nie `lastDone` setzen ohne Verlaufseintrag (der Knopf auf der Pflanzenkarte tat das bis v33.59), nie `e.source === 'quick_done'` an einer neuen Stelle, nie `e.title` roh anzeigen |
| Notfall-Nummern | `GS_NOTFALL_NUMMERN` (145 · Ausland · 144 · 112, mit Prüfdatum; Quelle Tox Info Suisse) — gezeigt von `gsNotfallOeffnen(wen)`, gefunden über `_gsMenuNotfallTrifft(q, tags)` | keine Nummer als Literal an einer neuen Stelle; kein Erste-Hilfe-Satz ohne Quelle; `_gsNotfallStufe` sagt Nein mit dem WORT `'keiner'` — den Zustand vergleichen, nicht die Wahrheit; seit v33.140 zwei Stufen, die zweite (`_gsNotfallMehr`) fügt nur hinzu — ein neues Wort nie ohne harmlose Sätze dazu in allen fünf Sprachen (`scan_check` N1b); was einen Alarm zurückhält, gilt für seine Wendung oder seinen Teilsatz, nie für den ganzen Satz (N1c, v33.144); eine fremde Verneinung gilt nur vor einem Wort derselben Sprache |
| Warum will die Kamera nicht? (seit v33.163) | `_gsKamGrund(err)` → `{titel, rat, nochmal}`, ein Satz je Fehler des Browsers — gelesen vom Fehlerbild des Scanners (`_gsKamFehlerZeigen(err, gen)`), vom Hinweis (`_gsKamHinweis(err)`: Pflanzendoktor, Garten-Scan) und von den drei Lichtmessungen; wer `showCameraPermDialog` ruft und ein eigenes Bild hat, gibt `fehler` mit | `err.message` anzeigen (der Text des Browsers ist meist englisch); einen eigenen Satz je Weg schreiben; auf ein Nein nur einen Hinweis zeigen, wenn dahinter ein Bild stehen bleibt, das weiter „wird gestartet“ sagt |
| Wen ruft man an? (seit v33.162) | `_gsNotfallWen(frage, vonKi)` → `''` (Vergiftung, 145) · `'mensch'` (Stich oder Biss, 144) · `'tier'` (gestochenes Tier, Tierarztpraxis) — gelesen vom Satz der Chats (`_gsNotfallSatz`), vom Fenster (`gsNotfallOeffnen(wen)`) und vom Eintrag der Menü- und der Arten-Suche (`_gsNotfallEintrag`, `_gsSucheNotfall`) | in einer Anzeige selbst entscheiden, welche Nummer zuerst kommt; das Fenster ohne `wen` öffnen, wenn es eine Eingabe gibt; den Eintrag in der Arten-Suche bei einem Artnamen oder seinem Anfang zeigen |
| Der Satz bei „dringend“ (seit v33.151) | `_gsNotfallSatz(frage)` — Vergiftung: `notfall_sofort` (145 und 144); Stich oder Biss: Notruf 144; beim Tier die Tierarztpraxis und daneben 144, falls doch ein Mensch gemeint ist; gegessen UND gestochen bleibt beim Satz mit beiden Nummern. Wer gemeint ist, sagt `_gsNotfallStich(t)` | den Text an einer neuen Stelle selbst schreiben; eine Nummer ohne `GS_NOTFALL_NUMMERN`; „dringend“ mit „145“ gleichsetzen |
| Ein Notfall, den die KI meldet (seit v33.152) | `_gsNotfallMarke(antwort)` → `{text, notfall}` — `[[NOTFALL]]` am Anfang einer Antwort in Lina, Scan-Chat oder Sprachmodus; `text` ist die Antwort ohne jede Schreibweise der Marke. Wann die KI sie setzen soll, steht in EINEM Satz (`GS_NOTFALL_MARKE_SATZ`); ob der Block erscheint, entscheidet `_gsNotfallVonKi(frage, verlauf)` | die Marke an einer zweiten Stelle suchen; den Block ohne `_gsNotfallVonKi` zeigen; sie mehr bewirken lassen als den Block aus `_gsNotfallSatz(frage, true)`; eine Antwort zeigen, speichern oder weiterreichen, bevor sie durch den Leser ging; sie aus dem Text der Person gelten lassen |
| Messgrössen-Katalog | Supabase `metric_catalog` → `gs_metric_catalog` (nur bei Erfolg ersetzt, `gsMetricKatalogLaden`), Rückfall `GS_METRIC_KATALOG_START` | kein `if (metric === …)` im Code (OEKOSYSTEM-V1 §9) |
| KI-Grenzen je Plan und Function (seit v33.59) | `KI_GRENZEN` in `supabase/functions/_shared/ki_tor.mjs` — Tageslimit je Plan, Gesamt- und Bilddeckel, Texte, `max_tokens`; gebucht über `kiTor` → `fn_ai_kontingent_reservieren` (Migration `20261110_sicherheit_ki_kontingent.sql`), zurück über `kiFreigeben`, wenn der Anbieter nicht gerechnet hat (`kiFreigabeNoetig`) | keine Zahl in einer `index.ts`; der Plan wird mit dem TOKEN der Person gelesen (mit Service-Role sieht `v_user_entitlements` keine Zeile — alles wäre still `free`); ein bezahlter Plan bekommt nie weniger als vorher (§3.4) |
| Feste Fehlersätze des KI-Proxys (seit v33.59) | `KI_SAETZE` / `kiFehlerCode` in `ki_tor.mjs`; die App kennt die Typen in `GS_KI_PROXY_SAETZE` und zeigt den Satz des Servers (`_gsAiProxySatz`) | keinen Satz aus dem HTTP-Status raten („API Key ungültig" für ein gesperrtes Konto); ein neuer Typ steht in BEIDEN Listen — `sicherheit_check` 98_schluss_b hält sie gegeneinander |
| Welche Pilzarten das Modell kennt — und ab wann ein Pilz-Ergebnis eine Bestimmung ist (seit v33.64) | `pilzWissenAuswahl` in `supabase/functions/_shared/pilz_wissen.mjs`: ALLE Arten des Registers; muss je gekürzt werden, fallen zuerst Speisepilze, nie eine giftige vor einer harmloseren. Die Schwelle ist `PILZ_SICHER_AB` (70), in der App gespiegelt als `GS_PILZ_SICHER_AB`; `edge_check` 80_pilz hält beide | ein `.limit(N)` auf `mushroom_register` im Rand (live fehlten so 19 giftige Arten, gemessen 19.11.2026); eine eigene Zahl für die Trefferquote in App oder Function; die Essbarkeit eines Pilzes aus der Artenliste der App nehmen, wo das Register sie kennt — die Liste ist bei 10 Giftpilzen milder (Brett 2026-11-19-a24a); ein Ergebnis unter einem anderen Foto stehen lassen — ein neues Foto, ein neues Öffnen und das Schliessen des Fensters lösen die laufende Bestimmung ab (`gsPilzAbbrechen`, eine Nummer je Bestimmung; seit v33.71, `scan_check` PZ5) — auch in fr/it/en/es, wo die Anzeige auf Übersetzungen wartet (`gsMushroomRenderResult(j, gilt)`, PZ7); ein später kodiertes älteres Foto verdrängt kein neueres (`_gsPilzFotoNr`); wer während einer Bestimmung schliesst, bekommt einen Satz |
| Bezahl-Regeln (seit v33.59; seit v33.63 EIN Modul für den ganzen Zahlungsweg — PR #329 hatte daneben `stripe_regeln.mjs`, das es nicht mehr gibt) | `supabase/functions/_shared/zahlung_regeln.mjs` — was gekauft werden darf (`checkoutPlan`: kein zweites Abo neben einem laufenden, nichts neben Lifetime; Stripe wird gefragt, ob das Abo läuft), was an Checkout geht (`checkoutParameter` / `CHECKOUT_PARAMETER` — nie `automatic_payment_methods`), welcher Kunde (`kundeFinden`), welches Abo „kündigen“ meint (`portalZiel`), welche Ereignisse der Webhook kennt UND der Endpunkt abonniert (`STRIPE_EREIGNISSE`, `stripe-admin-extend-webhook`), Abo-Zeile in beiden API-Formen (`aboZeile`, `aboIdAusRechnung`), Modus von Ereignis und Schlüssel (`modusPasst`); Preis (`preisErlaubt`), Rückkehr-Adresse (`EIGENE_URSPRUENGE`, `rueckkehrAdresse`), Startangebot (`launchAngebot`), Gratistage, Reihenfolge der Ereignisse (`ereignisIstNeuer`), Entzug einer Lifetime, Experten-Zahlung, „gibt es das Konto noch?“ (`kontoFehlt` — nur 23503 auf `user_id`: ein Abo- oder Rechnungsereignis eines gelöschten Kontos wird mit 200 abgeschlossen und in `system_events` vermerkt; 23503 auf `price_id` heilt und wirft weiter, ein Lifetime-Kauf ohne Konto bleibt 500) | nie ein Preis, eine Adresse oder ein Flag aus dem Rumpf der Anfrage übernehmen; eine Zahlung setzt nie einen Zustand, den ein MENSCH bestätigen soll (`expertenZahlungFelder` schreibt nie `verified`) |
| Erfolgsmeldung nach einer Zahlung (seit v33.59) | `_gsBillingPruefen()` — erst wenn `v_user_entitlements` einen bezahlten Plan zeigt | nie `?billing=success` oder eine Popup-Nachricht als Beleg nehmen |
| Push-Dienste (seit v33.59) | `PUSH_HOSTS` / `pushEndpunktOk` in `_shared/push_helfer.mjs`, gebunden an den CHECK `push_subscriptions_endpoint_push_dienst` der Migration `20261110_sicherheit_konto_speicher.sql`; Abos je Nutzer `ABOS_JE_NUTZER` (10) = Deckel `fn_push_subs_deckel` | an einen Endpunkt senden, den keine der beiden Listen kennt — den Endpunkt schreibt die Person selbst; eine der zwei Zahlen allein ändern (`edge_check` 30_push hält beide) |
| Gespeicherte Pläne (seit v33.59) | `gs_plans_v2` (in `GS_USER_KEYS`, geht beim Abmelden) über `gsPlans`; nur lokal gespeicherte warten mit `uid` gestempelt in `gs_plans_wartend` (`GS_KEEP_ON_LOGOUT`, 20 je Konto, 90 Tage ab dem PARKEN — `e.geparkt`, seit der Gesamtprüfung vom 16.11.2026), bis DASSELBE Konto wiederkommt; `gsPlans.parken` parkt seit dem 19.11.2026 JE KONTO, was unter dessen Deckel (20) passt — ein schon wartender Plan behält seinen Platz, neue füllen freie Plätze, die neuesten zuerst; −1 heisst „`gs_plans_v2` bleibt liegen“ (Schreibversuch gescheitert, Fehler oder ein Teil passt nicht), `gsPlans.parkGrund()` sagt `speicher_voll` · `fehler` · `deckel` · `deckel_anderes_konto`, und der Satz beim Abmelden (`_gsAbmeldenSagen`) nennt den Grund; dann räumt `gsClearUserDataKeys` zuerst alles andere, parkt ein zweites Mal und lässt sonst nur liegen, was `gsPlans.bewahrbar()` zulässt (jeder Eintrag trägt eine uid) — und davon nur die lokalen, ohne das eben Geparkte (`gsPlans.nurLokalBehalten`). `writeLS` kürzt nur Einträge, die auch in der Cloud liegen (`kuerzen`): ein nur lokaler Plan bleibt immer | einen Plan ohne Eigentümer einem anderen Konto zeigen; beim Abmelden wegwerfen, was noch nicht oben ist; die einzige Kopie löschen, bevor der Rettungsweg „geschrieben“ gemeldet hat; eine Liste „zur Not“ kürzen, in der die einzige Kopie eines Plans liegt |
| Eigene Listen aus fremder Hand (seit v33.59) | `_gsListeEinspielen(schluessel, liste, opts)` mit der Tabelle `GS_LISTEN_EINGANG` — Sieb, Speicher UND Variable in einem Schritt; die Variable wird nur gesetzt, wenn der Schreibversuch gelang. Backup-Import, Login-Abgleich (alle Zweige), Snapshot (`_gsRestoreKey`), `gsGardenSync.pullAll` und „Meine Garten-Pläne“ (`gsPPopenSavedPlans`: siebt die Cloud-Listen VOR dem Mischen, sonst stehen gesiebte und rohe Fassung nebeneinander) gehen hindurch. **Dieselbe Tabelle sagt, was beim Abmelden geht:** `gsClearUserDataKeys` setzt jede Variable und jeden Cache aus `GS_LISTEN_EINGANG` zurück, dazu die Spiegel ausserhalb (`favs`, `myVotes`, `marketChats`, `myBids`, `myPurchases`, `weatherCache`, `socialUserName`); und der Login-Abgleich liest `favs`/`myVotes` nach dem Holen neu — wer einen Eintrag hinzufügt, hat beide Richtungen | eine Liste (`gs_gardens`, `gs_plantings`, `ps_myplants`, `gs_gartentagebuch`, `gs_ernte_log`, `gs_garden_plans`, `gs_dead_plants`) aus Cloud, Snapshot oder Datei direkt schreiben — oder nur die Variable setzen (`gardens = d.gardens`); `sicherheit_check` 98_schluss_e findet jeden Schreiber |
| Bild eines ANDEREN Nutzers (seit v33.59) | `_gsFremdBild(u)` — nur der eigene Supabase-Speicher (`SB_URL_DEFAULT` + `/storage/v1/object/public/`) oder `data:image`; serverseitig dieselbe Regel in `fn_gs_bild_url_ok` (Migration `20261110_sicherheit_community_markt.sql`, nicht angewandt) | `_gsSafeUrl` für fremde Bilder — es prüft nur das Schema, und ein fremder Host zählt jeden Betrachter mit |
| Kalenderwoche | `gsIsoKW(d)` — ISO 8601 (Montag bis Sonntag, KW 1 = die Woche mit dem ersten Donnerstag); `gsGetKW()` ist dieselbe Rechnung fuer heute | nie Sieben-Tage-Bloecke ab dem 1. Januar (2026 lag das Montag bis Mittwoch eine Woche zurueck) |
| Fakten einer Woche | `_gsWochenFakten(kw)` — die Eintraege der Woche, sonst die der letzten Woche davor, die welche hat | kein eigener Rueckfall je Anzeige, keine Kopien in der Liste (`risiko_check` R1b) |
| „Steht der Anmeldebildschirm?" | `_gsAnmeldungSteht()` — `html.gs-preauth` ODER `#gs-onboarding` sichtbar | nie nur eine der beiden Bedingungen; `_gsTeilenBereit()` ist ihre Verneinung |
| Ist eine Art geschützt? (seit (lb), v33.89) | `_gsArtGeschuetzt(sp)` — ein Eintrag mit ihrem Binom oder ihrem Namen trägt `protected` oder eine Schutz-Warnung (`_gsEintragGeschuetzt`, `GS_SAISON_SCHUTZ`); gelesen vom Saison-Tipp der Startseite („Jetzt sammeln“) und von „Saison bei dir“ (Lina 18) | den Schutz in `_gsSammelSicher` legen — die Gartenrezepte lesen sie für EIGENE Pflanzen, und dort ist er kein Grund gegen ein Rezept; eine zweite Schutz-Regel neben dieser |
| Ist eine Art JETZT sammelbar? (seit (lb2), v33.90) | `_gsSaisonMarke(_gsSaisonEintrag(_gsFundArt({ name }), monat))` — EINE Antwort für „Saison bei dir“ (Lina 18, Block in „Meine Funde“) UND den Saison-Tipp der Startseite („Jetzt sammeln“): die Art des Namens (essbar an jedem Eintrag und ohne Giftstufe, kein Pilz, nicht geschützt, kein Doldenblütler, kein Ginkgo), eine Fruchtart nur in ihrer genannten Erntezeit (`_gsSaisonFruchtEintrag`), die Doppelgänger-Prüfung zuletzt und nur für gezeigte Arten, seit v33.168 in beide Richtungen (`_gsGiftNennt`; ein Gemüse behält die Marke, HS10). Seit der Nachlese (v33.91): Doldenblütler auch über die Gattung (`GS_SAISON_DOLDE_GATTUNG` — neun Gattungen tragen an keinem Eintrag eine Familie), Weissdorn und die übrigen Obstgattungen als Frucht, „Ernte ab …“ unter „Später“ nie bei einer giftigen oder geschützten Art; `scan_check` HS6 misst die Frucht zusätzlich UNABHÄNGIG (ein Frucht-Wort in `desc` oder `uses`, Ausnahmen mit Grund). Seit v33.150 auch für die wöchentliche Mitteilung „… hat jetzt Saison!“ (`gsInitSmartNotifications`): Karte und Mitteilung nehmen dieselbe Art des Tages aus `_gsSaisonTippWahl()` (`{sp, art, darfSammeln}`), und ein Tipp darauf öffnet die Art (`scan_check` HS7). Seit v33.167 fragt die Wahl auch, WO die Art wächst (`_gsSaisonOrt`: `wild` · `garten` · `nicht_hier`, im Zweifel `garten`) und ob die Verwendung etwas zum Essen ist (`_gsSaisonKost`): `art` ist `sammeln` (wild), `garten` oder `natur` (harmlos, zum Ansehen) und bestimmt den Kopf der Karte; an einem Naturtag gibt es keine Mitteilung (HS8) | eine zweite Rechnung im Tipp oder in einer Mitteilung — die Mitteilung trägt keine Warnung (gemessen 23.12.2026: 17 von 60 Möglichkeiten der alten Mitteilung waren Pilz, Doldenblütler, geschützt oder trugen eine Giftstufe, und auf Französisch kam sie nur im Mai, weil sie das Monatskürzel der App-Sprache im deutschen Saison-Text suchte; der Tipp selbst über 372 Tage am Kopf 121d68b: an 133 Tagen widersprach die Startseite der Marke, an 3 Tagen stand eine giftige Art da); `+N weitere` mit der vollen Prüfung (teuer) oder ohne die ungeprüften Arten (die Teile ergäben nicht das Ganze — sie heissen „ohne Sammelzusage“); „ein giftiger Name“ aus den eigenen Pflanzen (der Merker hängt nicht an der Person) |
| Referenzbild einer ART (seit v33.74, Scanner 12) | geholt an EINER Stelle: `_gsCommunityBilderHolen(spId)` (freigegebene Fotos aus dem eigenen Speicher, über `_gsFremdBild`) und `_gsWikiBildHolen(lat)` (`{src, seite, datei}` oder `null`; nur `upload.wikimedia.org`; ein Netzfehler wird nicht als „kein Bild" gemerkt). Seit S1 (v33.100) ist `_gsWikiBildHolen` die Bild-Sicht von `_gsWikiHolen(lat)`: EINE Anfrage an Wikipedia für Bild UND Kurztext, eine laufende wird geteilt (`_wLaufend`), gemerkt am Ort von vorher (`_wCache`, die Auskunft in `_wMeta[lat].info`, gültig nur mit `_wCache[lat]`). Gezeichnet von der Artenansicht (`gsLoadSpeciesImage` → `gsLoadWikiImage`) und vom Vergleich im Scan-Ergebnis (`gsScanVergleichOeffnen`). Der Pilz-Scanner (Scanner 13) nutzt dasselbe Fenster (`_gsVglFenster`); Name, Latein und Essbarkeit eines Pilzes und seiner Verwechsler kommen dort aus dem REGISTER (`_gsPilzRegister`, `_gsPilzVerwechsler`) — `mushroom-identify` schickt die Verwechsler nur als Slugs | ein Bild von Wikipedia OHNE Antippen holen (die Datenschutzerklärung nennt Wikipedia „wenn du eine Art öffnest" — ein Bild bei jedem Scan wäre ein neuer Anlass); ein Wikipedia-Bild ohne Nachweis (`_gsWikiDateiSeite`: Dateiseite mit Urheber und Lizenz); eine dritte Hol-Funktion daneben; eine zweite Anfrage für den Text oder ein zweiter Speicher für die Auskunft neben `_wCache` (wer `_wCache` leert, bekäme sonst eine alte Auskunft) |
| Ein Scan-Ergebnis in Linas Kontext (seit Scheibe A, v33.105, 08.12.2026) | `gsScanZuLina(r, frage)` — „🌿 Lina fragen“ im Ergebnis und „Mit Lina weiterreden“ im Scan-Chat; der Bezug `window._gsLinaScan` (Aufnahme, Person, Gespräch, Zeile) wird erst gesetzt, wenn Lina offen ist, und gilt nur über `_gsLinaScanBezug()`; die Zeile baut `_gsScanLinaZeile(r)` (das Ergebnis als Angabe der KI, die Liste über `_gsScanLinaListe` → `_gsArtAnzeige`, die Warnung der KI aus `_gsScanKiWarnung(r, liste)` — derselben Rechnung wie im Scan-Chat (`_gsScanChatGift`): eine Stufe nur über der Stufe der Liste, „giftig“ ohne Stufe nie als erfundene Zahl, „nicht essbar“ nur, wenn die Liste es nicht schon sagt (A0b, v33.107); die Stufe der KI liest `_gsScanKiStufe` wie die Karte (`toxInfo`: `Number()`, gerundet, über 5 → 5; `true` oder eine Liste heisst „giftig“ ohne Stufe, nie still — A0c; die Karte selbst seit K-STUFE ebenso: `_gsScanKarteTox(r, ungeprueft)` für Plakette, Vergleich und Fakten-Chip, `_gsScanKiStufe` für Warn- und Hinweiskasten, und ohne lesbare Zahl setzt das Prüfwerk die Stufe der Liste ein) —, eine Entwarnung nur, wenn die App sie erkennt (`gsWarnungLeer`, `_gsScanKiEntwarnung`: eine geschlossene Liste von Kurzformen in fünf Sprachen, als GANZER Text; eine Entwarnung in einem ganzen Satz geht als „Hinweis laut KI“ mit), höchstens `GS_LINA_SCAN_ALT_MAX` Möglichkeiten, die Hinweise der Prüfung über `_gsScanLinaHinweise`, Deckel `GS_LINA_SCAN_MAX` in ganzen Teilen); `gsLinaContext` setzt sie nur mit Einblick; die Gift-Gegenprobe läuft zuerst mit der Frage allein, wie ohne Scan — so bleibt der Ort der Frage ihr letzter Rückfall (Lese-Prüfung #384, B1) —, und nimmt die gescannte Art erst in einem ZWEITEN Durchgang dazu, der nur hinzufügt: `_gsLinaScanBezugWarnung(frage, antwort, r)` mit der Art wie in der Frage genannt, für ein schwaches „Ja“ auch als Frage (`_gsLinaScanTreffer`, nur wenn die Frage keine andere Art nennt), davor die Zeile „Bezogen auf deinen Scan (…):“ bzw. „Dein Scan (…) kann mit … verwechselt werden:“ — beim Senden gemerkt, auch ohne Einblick; fanden beide nichts, prüft ein DRITTER Durchgang die Frage ohne den vorbelegten Satz (`bezug.anfang`: er nennt eine Art und schaltete den Ort-Rückfall ab, A0b F1), auch er nur hinzufügend — aus der Artenliste (ohne Scan) liest er den Satz über `_gsLinaAnfangBezug()`, nur für dieselbe Person und dasselbe Gespräch (A0c, PZR-04); Freitext der KI geht nur über `_gsScanKiText` in die Zeile (ohne `[[GS_ACTION`, `REGEL:`, `SYSTEM:`; der Kopf sagt, dass es keine Anweisungen sind) — ebenso jeder Name der KI in „Letzter Scan:“, „Frühere Scans:“, dem Vorschlag zum letzten Scan und den Zeilen über einer Warnung (A0b, F7), in „Fällig“, „Kalender heute“, den Zeilen mit übernommenen Pflanzen (`_gsLinaKurz` faltet selbst), im Scan-Chat, in der Gegenprobe und in den Pflanzen-Prompts (A0c, INJ-1/4/6); ein Feld, das die App selbst liest (`quelle`, alles mit `_` vorn), setzt nur die App — `_gsScanKiSteuerfelderWeg` direkt nach dem Parsen (A0c, INJ-2); eine Warnung der KI nur über `gsWarnungLeer`, und ein Ergebnis ohne Namen und Binomen gibt keinen Bezug, sondern eine ehrliche Frage (`_gsScanHatNamen`); `gsOnLogout` räumt den Bezug. Seit A1b (v33.106): ohne Bezug nimmt ein ZWEITER Durchgang den Scan von eben dazu — `_gsLinaScanEben()` (`_gsLetzterScan` + `_gsLetzterScanMeta`: in dieser Sitzung gezeigt, dieselbe Person, höchstens `GS_LINA_SCAN_EBEN_MIN` = 30 Minuten seit dem ersten Zeigen, nie aus der Artenliste) und `_gsLinaScanEbenWarnung(frage, antwort, vorher, r)` (nur wenn der erste Durchgang nichts fand, die Frage keine Art nennt, aber verweist — `GS_LINA_VERWEIS` —, die Antwort keine andere Art nennt und die Frage davor keine Art nannte — als Frage davor zählt nur eine, die eine `zeit` nach dem ersten Zeigen des Scans trägt (B4) — der Spiegel `gs_lina_verlauf` trägt die `zeit` mit, und ein Gespräch aus der Cloud übernimmt sie über `_gsLinaZeitAusSpiegel`, nur bei derselben Gesprächs-Id (A0b F2); davor die Zeile „Bezogen auf deinen Scan von eben (…):“). Eine Art, die der Scan SELBST als Verwechslung nennt, zählt in keinem dieser drei Wächter als andere Art (`_gsLinaScanVerwechslung`: `lookalike`/`warning` der Einträge der gescannten Art, nie eine Vorlage, und die Alternativen des Scans; zugeordnet über `_gsArtenTreffer` nach der Art); dann lautet die Zeile „Dein Scan von eben (…) kann mit … verwechselt werden:“ (ohne „leicht“ — es mildert eine Warnung). Seit K1-Rest (v33.111, Brett 7588): ein Ergebnis ohne erkannten Namen behält die Möglichkeiten der KI (`_gsLinaScanAlts`, höchstens `GS_LINA_SCAN_ALTS_MAX`, eine leere fällt weg) — der Bezug entsteht auch ohne Namen, wenn es Möglichkeiten gibt, und trägt sie immer mit; die SCAN-Zeile nennt sie mit der Giftigkeit aus der Liste; die Gegenprobe über den Knopf, A1b und der Scan-Chat prüfen gegen `_gsLinaScanText(r, frage)` (mit Namen `_gsScanChatText`, ohne Namen jede Möglichkeit als eigene Nennung); die Zeile über einer Warnung nennt dann die Möglichkeiten nur über die Liste (`_gsLinaScanAltNamen` → `_gsScanLinaListe` → `_gsArtAnzeige`: der Name der Art, nie Text oder Stufe der KI; was die Liste nicht kennt, wird gezählt), und nie gilt ein Bezug auf die vorige Art (`gsScanZuLina` räumt den alten vor dem Öffnen, A1b nimmt den zuletzt gezeigten Scan, auch ohne Namen). Leer ist ein Name nur ohne einen einzigen Buchstaben („—“, „?“, „123“) oder wenn er GANZ aus Unsicherheits-, Gattungs- und Füllwörtern besteht — Wörter in jeder Schrift, „Зверобой“ und „蒲公英“ sind Namen (`_gsScanNameLeer`, `GS_SCAN_NAME_LEER_WOERTER`, fünf Sprachen; „Champignon“ fehlt, auf Deutsch eine Art). Seit A3 (v33.112): schlägt Lina einen Scan vor — die Aktion `open_scanner` in IHRER Antwort (`GS_LINA_LESE_TOOLS`) —, steht „📷 Mit dem Scanner bestimmen“ darunter; erst der Tipp schliesst Lina und öffnet den Scanner, die Kamera startet dort (`switchTab` → `initScanner`); zurück über „🌿 Lina fragen“ ins zuletzt gezeigte Gespräch. Seit Fund 1 (v33.122): fanden alle Durchgänge nichts und steht kein Notfall-Satz da, prüft ein VIERTER (`_gsLinaScanZusatzWarnung`, mit Bezug oder Scan von eben): stimmt die Antwort dem Essen zu (`_gsLinaBejahtVerzehr` — `_gsLinaSicherheit` liest sie mit der gescannten Art als giftig GESTELLT; ein Satz über Geschmack oder Küche aus `GS_LINA_KUECHE` mit „Ja,“ davor wie die erste Antwort auf „Kann ich das essen?“, ohne Sätze über Tiere, höchstens `GS_LINA_KUECHE_SAETZE_MAX`), stehen darüber die giftigen Verwechslungen des Scans (`_gsLinaScanVerwSatz`, ab Stufe 3, an einer festen Zusage gelesen) und das Urteil der Karte, wenn es keine Zustimmung ist (`_gsLinaScanUrteil` → `_gsGegenprobeVerzehr`, im Wortlaut der Karte, mit ihrer Gegenprobe, wenn sie für diesen Scan lief); ohne Namen UND ohne Möglichkeiten keine Zeile; je Scan und Person einmal gerechnet (`_gsLinaScanMerk`, geleert von `gsOnLogout` und `_gsArtenListeNeu`). Die Karte erkennt einen Pilz auch über die Gattung (`_gsListeZumEssen` → `_gsIstPilz`) | `window._gsLinaScan` direkt lesen; einen Scanner-Knopf aus einer Erkennung der App (Frage, das Wort „Scanner“, Text eines Scans, der Ersatz aus der App-Liste) — nur Linas Antwort zählt; die Kamera vor dem Tipp starten; einen Namen an einem Zeichenbereich wie `[a-zà-ÿß]` in Wörter schneiden; die Giftstufe einer Möglichkeit von der KI nehmen; ein Foto oder eine neue Bildanfrage; die Höhe des Standorts an die KI; die Zeile ohne Einblick; den Bezug vor dem Öffnen setzen (das Öffnen beginnt ein neues Gespräch); `_gsLinaSicherheit` dafür ändern; die gescannte Art in den ERSTEN Durchgang legen (eine Art im Treffer schaltet den Ort-Rückfall ab, B1); eine Warnung der KI durch `_gsWarnungEcht` sieben (ein Sieb für Einträge der Liste, es verwarf „Kein Verzehr! Tödlich giftig.“, B3); Freitext der KI ungefiltert in den Systemprompt (F7); im Scan-Chat „Essbar: ja“, wenn die KI warnt — `_gsScanChatGift` sagt dann „nicht zusagen“ und nennt beide (B2); eine zweite Rechnung „was warnt die KI?“ neben `_gsScanKiWarnung` (Lina und Scan-Chat lagen so bei 5 von 6 Formen auseinander, A0b); eine eigene Lese-Regel für die Stufe der KI neben `_gsScanKiStufe` (A0b nahm nur eine Ziffer und schwieg bei 9, „7“ und `true`, während die Karte „Tödlich giftig“ zeigte); ein Feld aus dem JSON der KI, das die App selbst liest; „giftig“ der KI ohne Stufe als Zahl; eine Stufe der KI mit `toxInfo(r.toxicity||0)` lesen (eine fehlende Stufe ist keine 0: die Karte zeigte „Ungiftig“ für 553 von 553 giftigen Arten der Liste, K-STUFE — auch nicht im Reparaturweg einer abgeschnittenen Antwort); einen Namen der KI ohne `_gsScanKiText`; eine Entwarnung der KI durch `_gsWarnungEcht` erkennen (ein Präfix-Sieb der Liste: Fremdtext, der mit „Kein“ beginnt, ist oft eine Warnung); einen Spiegel oder ein geladenes Gespräch ohne die `zeit` der Fragen; den Scan von eben eine Warnung der Basis ändern oder ersetzen lassen; ihn ohne Fenster, für ein anderes Konto oder aus der Artenliste nehmen; eine Verwechslung über einen Teilstring oder den Anzeigenamen zuordnen; einen Namen leer nennen, weil irgendwo ein Unsicherheitswort steht („Knollenblätterpilz (unbestimmt)“ nennt eine Art, gemessen am 16.12.2026); einen leeren Namen an `gsMatchScanToDb` geben („Kraut“ fand den Waldmeister und brachte dessen Verwechslungen); mehr leere Namen erkennen, ohne dass ein solches Ergebnis seine Möglichkeiten behält (die Hälften widersprachen sich, Brett 7588); nach einem Scan eine Zusage zum Essen ohne die Verwechslungen des Scans und das Urteil der Karte stehen lassen, wenn kein Durchgang warnte; das Urteil der Karte in eigenem Wortlaut statt über `_gsGegenprobeVerzehr`; die Verwechslungen je Antwort neu rechnen (rund 100 ms); ein Wort mit einem Sinn im Garten in `GS_LINA_KUECHE` („Küche“ ist ein Standort, „Tee“ auch Kompost-Tee, „Salat“ eine Pflanze im Beet, „Rezept“ auch für Jauche, „fried“ auch für verbrannte Blätter) |
| Einen Scan löschen, und welche Zeile der Cloud zu welchem Scan gehört (seit v33.179) | `_gsScanWeg(z, zeig)` — gerufen von `gsScanHistDelete`, `gsScanHistDeleteAll`, `gsScanHistoryDelete` und `clearScanHistory`; der Eintrag über `_gsScanKennung` (seine Stelle in der Liste verschiebt sich), die Zeile über `context.scan_id`, `_zeilen`, die Adresse eines Fotos, das nur diesem Scan gehört, oder den genauen Zeitpunkt (`_gsScansPaaren`, dieselbe Rechnung wie im Abgleich); gleicher Name aus derselben Zeit ist nur eine Vermutung (`nah`) und löscht nichts, und war nichts Eindeutiges da, sagt es der Satz (`unklar`); jede Anfrage nennt die Person UND die Zeile bzw. den Pfad; ohne Empfang der Auftrag `scan_weg` in `pending_sync` (mit der uid der Person, ausgeführt von `_gsScanAuftragTun`), und bis er erledigt ist, blendet `_gsScanVerborgen` den Scan im Abgleich aus; dazu die Löschmarke `_gsScanMarken` (Kennung, Nummern der Zeilen, Kennung der Art; für „alle“ EINE; mit der Zeit des Tippens), die mit `gs_geloescht` reist: `_gsScansAusBackup` lässt Markiertes beim automatischen Backup weg; von Hand Wiederhergestelltes trägt `_zurueck`, ältere Marken gelten dafür nicht; so viele Scans gibt es: `_gsScanAnzahl()`; EINE Zeile je Scan schreibt `gsScanPersistToCloud`; ob ein Scan gemerkt wird, sagt `_gsScanMerkenAus()`; geht mit dem Scan die gelernte Art, geht auch ihr Favorit, und steht sie weiter in der Liste, bleibt er bei ihr (`_gsFavsAustragen`); löscht die Person die Kopie und behält die Karte, geht die Zeile an die Karte, wenn die in der Cloud sonst keine hat (`_gsScanErbe`). Prüfstand: `scan_check` GL1–GL21 (`scripts/_scan_weg.js`), `sync_check` H17 | nur den Eintrag aus `gs_scan_history` nehmen; „gelöscht“ oder „gespeichert“ sagen, bevor der Server geantwortet hat; eine zweite Zeile für denselben Scan schreiben; auf Minuten runden; eine vermutete Zuordnung als Nummer am Eintrag merken; Karte und Kopie zusammenlegen, ohne Berichtigung und Notiz mitzunehmen; ein Foto löschen, ohne zu fragen, ob es noch jemand zeigt; aus einer fehlenden Zeile auf ein Löschen schliessen; auf einem zweiten Gerät von selbst etwas entfernen (Fernandos Entscheidung); `gs_confirmed_species` durch `_gsListeLesen` lesen und zurückschreiben (blosse Namen von früher gingen verloren); `userPrefs.scanHistory` direkt lesen |
| Welcher Scan ist gemeint, wenn jemand im Verlauf, in der Galerie oder in der Einzelansicht tippt (seit v33.181) | `_gsScanZiel(uid, kennung)`: sucht über `_gsScanKennung`, zuerst an der genannten Stelle, und liefert `{c, k, e, i, nah}` (Liste der bestätigten Arten ja/nein, Kennung, Eintrag, heutige Stelle) oder `null`. `nah` heisst: derselbe Scan, aber nicht mehr die Karte, die dastand; das reicht zum Öffnen und Berichtigen, nie zum Löschen. Ändert sich eine Kennung, während etwas offen ist (der Abgleich legt zwei Karten desselben Scans zusammen, die Person berichtigt den Namen), führt `_gsScanGing` von der alten zur heutigen; beim Abmelden geräumt. Eine bestätigte Art steht für ihren Scan: Ist er inzwischen da, ist er gemeint, und fest steht es nur über seine Kennung. Der Knopf trägt die Kennung mit: Notiz (`gsScanHistorySaveNote`), „Falsch erkannt“ (`gsScanHistoryReportWrong`, nach dem Dialog neu gesucht), Raster und Art-Ansicht der Galerie (`gsGalScan`), Liste (`gsScanHistoryOpen`), Löschen. Prüfstand: `scan_check` GL22 | die Stelle in der Liste als Adresse nehmen: Ein Abgleich legt einen neueren Scan davor, und die Notiz steht am Nachbarn; bei `null` irgendeinen nehmen oder schweigen (`_gsScanFehlt()` sagt es und zeichnet Liste und Galerie neu); löschen, wenn `nah` steht: Legt der Abgleich zwei gleiche Karten zusammen und die Person wollte die doppelte loswerden, verlöre sie den einzigen Scan (gemessen); „gespeichert“ sagen, ohne den Rückgabewert von `setItem` zu lesen |
| Eine Liste leeren, die zwischen Geräten reist (seit v33.181) | `_gsListeLeeren(k)` schreibt `[]` und meldet `state`. Der state-Blob nennt in `geleert`, was jemand geleert hat (`_gsGeleert`): Regel `drei_wege`, der Schlüssel ist da und leer, UND die gemeinsame Basis kannte dort Einträge. Gemerkt in der Basis (`g`), bis wieder etwas dasteht, und zwar schon beim Senden (`_gsGeleertMerken`): Geht die Antwort verloren, kennt das Gerät sein eigenes Leeren trotzdem. Beim Abgleich gilt: Nennt der Stand sie, und dieses Gerät wusste es noch nicht, rechnet `_gsDreiWege` (was gemeinsam war und hier gleich blieb, geht; was hier dazukam, bleibt und geht hinauf). Sonst bleibt der Schutz „leer ersetzt keine gefüllte“ (v28.97). Nahm der Speicher etwas nicht an, geht der state-Blob erst hinauf, wenn es gelang (`_gsStateNichtAngekommen`, auch nach einem blossen Übernehmen). Die stille Wiederherstellung lässt geleerte Listen leer. Fehlt der Schlüssel HIER, gilt der Stand der Cloud. Prüfstand: `sync_check` H18 über die echten Tasten | `localStorage.removeItem` auf eine solche Liste: Es gilt als Verlust, und nach dem Neustart steht alles wieder da (so verhielten sich „Löschen“ im Suchverlauf und im Pflanzendoktor); das Leeren aus einem leeren Feld erraten: Leer ist eine Liste auch, wenn hier nie etwas stand, wenn der volle Speicher das Neue nicht annahm oder wenn ein beschädigter Schlüssel weggeräumt wurde; das andere Gerät verlöre alles |
| Wann verlässt eine Art die automatischen Sammlungen („☠️ Giftige“, „🌳 Bäume“; seit v33.181) | `_gsCollArtenGleich(arten, uid)` beim Löschen (`arten` = seine Art und, bei einem berichtigten, die der KI; nach „Alle löschen“ die Arten aller gelöschten Scans, auch derer, die nur die Cloud kannte): zuerst der Auftrag `scan_weg` mit `arten`, dann `_gsCollArtenWeg`. Geht die App zu oder fehlt eine Antwort, macht es der Auftrag später. Es zählt die ART (gleiches Binomen), nicht der Eintrag. Träger, die sie halten: ein anderer Scan hier, einer, den nur die Cloud kennt (alle Seiten, höchstens 5000), eine eigene Pflanze, auch im Beet, ein eigener Fund, auch einer, der noch auf Empfang wartet, eine eigene Sammlung. Vor dem ersten Abgleich bleibt der Auftrag liegen, ohne die anderen aufzuhalten, und kommt danach dran (`_gsAuftragNachAbgleich`). Prüfstand: `scan_check` GL23 | erwarten, dass `gsCollectionsAutoVacuum` sie herausnimmt: Es zählt auch, was schon in einer Sammlung steht, und so belegt sich die Art selbst; die Quelle dort weglassen (auf einem neuen Gerät verlören Arten ihren Platz, deren Scan niemand gelöscht hat); dort mit einer fehlenden Antwort etwas wegräumen oder anlegen (`items.luecke`; bricht der Rumpf ab, gibt `sbFetch` `{}` ohne Fehler zurück: `Array.isArray` gehört dazu) |
| Ein Foto zeigen, ohne dass Lina es sieht (Foto-Brücke, Brett 714a2120, 23.12.2026) | 📷 neben dem Eingabefeld → `gsLinaFotoWegOeffnen` (zeigt nur die Auswahl) → `gsLinaFotoWahl(ziel)` → `gsLinaDispatch` (`open_scanner` / `open_doctor`, beide in `GS_LINA_LESE_TOOLS`); die getippte Frage merkt nur `_gsLinaFotoFrage` über `_gsLinaFotoFrageMerken` / `Gilt` / `Nehmen`: Arbeitsspeicher, dieselbe Person, 30 Minuten (`GS_LINA_SCAN_EBEN_MIN`), genau einmal, und `_gsAppRuhig` nennt sie; Ansichten IN Linas Fenster (👤 Profil, 📷) schliesst EINE Funktion, `_gsLinaAnsichtenZu` (beim Senden, beim Eintreffen der Antwort, beim Gesprächswechsel, beim Abmelden); ein getippter Notfall zeigt die 145 schon in der Auswahl | ein Dateiwähler, ein `FileReader` oder `callVisionAI` in Linas Sende- und Zeichenweg (`scan_check` SL53); ein Rückweg, der selbst sendet (`gsDoctorToLina` tat es bis v33.137); die Vermutung des Pflanzendoktors als Tatsache weitergeben („KI, nicht geprüft“); ein Satz der App im Feld mit einem Wort der Notfall-Erkennung oder einem Artikel („Pflanzendoktor“ + „Kübel“ gab die 145, „Der“ zählt als Verweis auf den Scan — SL51 f); die gemerkte Frage an die Gesprächsnummer binden; eine neue Ansicht in Linas Fenster ohne `_gsLinaAnsichtenZu` — der Verlauf wird dahinter gezeichnet: mit offenem Profil stand die Notfallnummer 145 nicht auf dem Bildschirm (gemessen, SL50 b); „nur nach Pilzkontrolle“ an einem laut Liste giftigen oder nicht essbaren Pilz (klänge wie eine bedingte Erlaubnis, SL52) |
| Die Giftstufe, die die KI nennt — lesen und weitergeben (seit K-STUFE, v33.108, und v33.109) | lesen: `_gsScanKiStufe(t)` → `{n, giftig}` (eine Zahl gerundet, höchstens 5, auch als Zeichenkette — Number(), „3.“ und „1e1“ eingeschlossen, eine leere nie 0; `true` oder eine Liste heisst „giftig“ ohne Stufe); die Plakette `_gsScanKarteTox(r, ungeprueft)`; die Marke einer Alternative `_gsAltTox` („giftig“ ohne Stufe zählt dort als 3 und steht nie als Zahl da). Was die KI SELBST sagte: `_gsScanKiAngabe(r)` → `{toxicity: ganze Zahl 0–5 oder null, giftig, toxic}` — hat das Prüfwerk die Stufe der Liste eingesetzt (`_tox_aus_liste`), ist die Stufe null und „giftig“ das, was die KI vor dem Einsetzen sagte (`_tox_ki_giftig`). Damit lesen Lina und der Scan-Chat (`_gsScanKiWarnung`), und damit geben Verlauf, Cloud, eigene Art, Vorschlag, gewählte und bisherige Bestimmung weiter; der Verlauf legt „giftig“ als `toxic` ab, `user_scans` kennt nur die Zahl (smallint). Eine gewählte Alternative, eine Korrektur und der Weg zurück zur ersten Antwort tragen seit v33.115 (Brett 5609) die Angabe der KI für DIESE Art (`_gsScanNeueArt`), und das Prüfwerk S2 hält sie wie beim direkten Scan gegen die Liste: die höhere Stufe gilt, toxic ist eines von beiden, „stimmt … überein“ steht nur bei gleicher Stufe, und S2 sagt jede andere Richtung (KI höher, Liste höher, „giftig“ der KI über einer 0, keine lesbare Stufe der KI); neben einem „giftig“ der KI oder einer höheren Stufe der KI steht nie die Essbarkeit der Liste (`edible` offen, null — nicht false: `_gsScanKiWarnung` läse ein false als „nicht essbar“ der KI); dieselbe Regel hält S2 für den direkten Scan, der zugleich eine Stufe und „essbar“ der KI trägt (Brett 2026-12-22-fcff957a), mit und ohne Eintrag der Liste (Brett 2026-12-22-53ff7620: ohne Eintrag stand „❔ Essbar · nicht geprüft“ neben „Stark giftig“); ein ungeprüfter Eintrag, den S2 nicht als Beleg nimmt, bleibt die Untergrenze; die bisherige Bestimmung trägt die Stufe, die die KI SELBST nannte (`_tox_korrigiert.von`); der Verlauf speichert die höhere Stufe von Liste (`_tox_liste`) und KI, auch für die Korrektur im Verlauf, und zeigt die höhere von Liste und gespeicherter Angabe — „Essbar“ entfällt dort neben einem „giftig“ der KI | `toxInfo(r.toxicity \|\| 0)`, `Number(r.toxicity)`, `r.toxicity \|\| 0`, `typeof r.toxicity === 'number'` als einzige Lesart; die vom Prüfwerk eingesetzte Stufe der Liste als Angabe der KI lesen (LR-1); ein toxic, das die Liste setzt, als „giftig laut KI“; eine erfundene 3 oder 4 für „giftig“; eine 0 für „nicht bekannt“; „Ungiftig“ für eine Art ausserhalb der Liste; „stimmt überein“ oder „es gilt die Liste“ unter einer Plakette, die etwas anderes zeigt; die Stufe der Liste über die Angabe der KI legen, BEVOR das Prüfwerk sie sieht (Bärlauch, KI 4, gewählt: „✅ Ungiftig · Essbar Ja · stimmt überein“ bis v33.113) |
| Fragt eine Frage nach einem TIER? (seit Fund 2, v33.122) | `_gsLinaTierFrage(text)` — ganze Wörter aus `GS_LINA_TIER_WOERTER` (Deutsch und Englisch immer, dazu die Sprache der App), ein Bindestrich gehört zum Wort, ein Name der Liste mit einem Tierwort als eigenem Wort („Kirsche (Wild/Vogel)“) kommt vor der Suche aus der Frage. Bei einer Tierfrage nennt die ARTEN-Zeile die Arten ohne „nicht giftig“ und ohne „essbar“ (`_gsLinaArtenTierTeil`), eine Warnung bleibt „für Menschen“, und `GS_LINA_TIER_SATZ` steht als zweite Zeile hinter dem Deckel; entschieden wird an der FRAGE (`_gsLinaArtenZeile(text, frage)`), nicht am Namen eines Scans. Der Scan-Chat folgt derselben Regel (seit v33.125, Brett f6fbeb84): `sendScanChat` gibt `_gsScanChatGift(r, msg)` die Frage mit, und bei einer Tierfrage steht im Systemprompt kein „0/5“, kein „Essbar“ und kein „nicht giftig“, eine Warnung als „… für Menschen“ (auch eine der KI: „KI-Scan: …“; eine 0 der KI zu einer Art, die die Liste nicht kennt, bleibt „nicht geprüft“), dahinter `GS_LINA_TIER_SATZ`; ohne Tierfrage Zeichen für Zeichen wie vorher. Das Wort einer Stufe bei einer Tierfrage kommt für beide aus EINEM Helfer, `_gsTierStufeWort(n)`. Prüfstand: `sensor_check` „Lina 26“, `scan_check` SL47. **Linas SCAN-Zeile** nach „🌿 Lina fragen“ folgt derselben Regel (seit v33.129, Brett cce38b58): `_gsScanLinaZeile(r, true)` nennt eine Stufe der Liste über `_gsTierStufeWort` (bei 0 nichts, nie „essbar“), eine Stufe der KI als „… von 5 für Menschen“, und von den Sätzen der Gift-Regel nur Warnungen (`_gsScanLinaHinweise(pw, true)`); der Bezug trägt `zeile` und `zeileTier`, `gsLinaContext` wählt an der FRAGE. **Und eine Zusage an ein Tier in der ANTWORT** (seit v33.129, Brett 87bd14a8): `_gsTierZusage(frage, antwort)` erkennt sie an einer geschlossenen Wortliste (`GS_TIER_ZUSAGE`: Deutsch und Englisch immer, dazu die Sprache der App — ein Teilsatz mit Zusage und ohne Verneinung, ein Teilsatz nur aus Ja-Wörtern auf eine Erlaubnisfrage, ein blosses „Nein“ auf eine Giftfrage), und `_gsTierZusageZeile(frage, antwort, treffer, scan)` setzt eine Zeile darüber: steht eine Art aus Frage, Scan oder zusagendem Satz in der Liste ab Stufe 3 (dieselbe Menge wie die Gegenprobe; zu einem Scan auch seine giftigen Verwechslungen, dann mit der Kopfzeile des vierten Durchgangs), „⚠️ In unserer Artenliste steht … als giftig für Menschen — für Tiere führt sie keine Angaben.“, sonst „Für Tiere führt unsere Artenliste keine Angaben — diese Antwort prüft die App dafür nicht.“ In Lina und im Scan-Chat, nur hinzufügend, nie neben der Notfall-Zeile; `_gsLinaSicherheit` bleibt unberührt. Prüfstand: `sensor_check` „Lina 27“, `scan_check` SL48. **Und die Zeile „Saison bei dir“** (seit v33.150, Brett 97d98e4e): bei einer Tierfrage nennt `_gsLinaSaisonZeile(frage)` nur, was warnt („giftig für Menschen“, „Pilz — nicht essbar für Menschen“, geschützt), und ob eine Art ein Pilz ist (`_gsSaisonTierWort`) — auch in „+N weitere“, „Ausserdem giftig“, „Später“ und bei den Arten ohne Saisonangabe; kein „sammelbar“, kein „nur nach Pilzkontrolle“, kein „nicht zum Sammeln“, keine Erntezeit. `GS_LINA_TIER_SATZ` steht einmal im Kontext, auch ohne ARTEN-Zeile und ohne Einblick (`_gsLinaTierSatzEinmal`). Prüfstand: `sensor_check` „Lina 28“ | ein Tierwort als Teilwort suchen („Katzenminze“, „Hundsrose“ sind Pflanzen); alle fünf Sprachen gemischt (Falschfreunde „chat“, „cane“, „loro“, „burro“, „api“); ein Wort mit zweitem Sinn in der Form, die meist etwas anderes meint („Gans“, „Fisch“, „chicken“ — Küche); die Giftstufe der Liste einer Frage zu einem Tier als Antwort geben (sie gilt für Menschen); eine Warnung der Liste bei einer Tierfrage weglassen; den Satz an die KI unter den Deckel der ARTEN-Zeile legen; eine Nummer, Erste Hilfe oder „ungefährlich“ für ein Tier ohne Quelle; ein zweiter Wortschatz für die Stufe bei einer Tierfrage neben `_gsTierStufeWort`; eine Warnung der KI bei einer Tierfrage weglassen; eine Zusage an ein Tier still durchlassen, weil die Gegenprobe „fressen“ nicht als Essen liest — dort ist Stille eine Zusage; ein Giftwort im NAMEN („Giftiger Häubling“) als Verneinung lesen; ein Ja-Wort am Satzanfang als „Ja“ lesen („Natürlich solltest du ihn fernhalten.“); bei einer Tierfrage „nicht giftig“, „essbar“ oder „0 von 5“ in Linas SCAN-Zeile; einen Satz zur Zusage an ein Tier mit „ungefährlich“, „sicher“ oder einer Nummer; bei einer Tierfrage eine Marke für Menschen in der Saison-Zeile („sammelbar“, „nur nach Pilzkontrolle“, eine Erntezeit); `GS_LINA_TIER_SATZ` nur an eine Zeile hängen, die es nicht bei jeder Tierfrage gibt |
| Steht zu einem Eintrag eine GEPRÜFTE Giftstufe fest? (seit v33.142) | `_gsToxOffen(sp)` — keine Zahl, oder `_unverified` mit Stufe 0 und ohne `toxic`; für die ART `_gsArtOffen(sp)` (ein geprüfter Eintrag desselben Binomens genügt). Gelesen von `_gsToxInfo` (Trefferliste, Eingrenzen, Artkarten, 3D-Karte), Menü-Suche, Offline-Chat, `_gsArtenTreffer` (`tox: null`, nie `essbar`) und über `_gsQuizArt` vom Quiz; „essbar“ fragt überall `gsIstEssbar` (Sammlung, Symbol, Blühkalender) | `toxInfo(sp.tox)` oder `tox === 0` als „ungiftig“; `sp.edible` direkt; eine Warnung an einem ungeprüften Eintrag zurückhalten (Stufe ab 1 oder `toxic` gilt immer); die Stufe 0 aus der Einlese „reparieren“ (die Daten brauchen eine Flora, `docs/ARTEN-DATEN.md`) |
| Was steht unter „Verwendung“ einer Art? (seit v33.161) | `uses` am Eintrag; bei den 1'383 ungeprüften Buch-Einträgen der feste Satz `GS_USES_UNGEPRUEFT` („Zur Verwendung liegt keine geprüfte Angabe vor.“), gesetzt beim Laden von `gsArtenKorrigieren()` auf beiden Ladewegen der Liste; angezeigt über `_gsVerwendungText(uses)` (Artenseite, Offline-Chat, Scan-Karte), das den Satz durch die Sprachschicht schickt und den alten Sammelsatz aus einem gespeicherten Scan ersetzt | `sp.uses` roh anzeigen; „keine Angabe“ als Inhalt lesen (der Suchindex und die Notizen einer eigenen Pflanze lassen ihn aus); eine Aufbereitung der Liste nur im ersten Ladeweg |
| Eigene Arten in der Artenliste — was der Scanner neu kennenlernt (seit S2, v33.99, 08.12.2026) | `gs_confirmed_species` (ab 95 %, geht beim Abmelden, reist im state-Blob) und `gs_user_species_db` (KI-Steckbrief, bleibt auf dem Gerät, je Eintrag mit `uid`; einer ohne Konto gehört dem Konto, dessen Scan-Verlauf die Art kennt). In die Artenliste NUR über `gsEigeneArtenLaden(anlass)` — Start, Anmelden, Nachladen, jeder neue Eintrag; Abmelden nimmt sie heraus; was der volle Speicher ablehnte, steht bis zum Neuladen da (`_gsEigeneArtMerken`). Ein eigener Eintrag ist „nicht geprüft“ (`_gsEigeneArt`: `_unverified`, `_eigen`, nie essbar, eine Entwarnung der KI wird tox null; eine Warnung ab Stufe 1 bleibt), angezeigt über `_gsToxInfo` (❔), im Quiz nie (`_gsQuizArt`, auch nicht als falsche Antwort). Jeder Zwischenspeicher, der an der Länge der Liste hängt, wird in `_gsArtenListeNeu` geleert — `scan_check` S2-11 sucht sie im Quelltext. Eine eigene Art steht in der Liste und wird gefunden, ist aber kein EINTRAG der Liste: wer einen Scan oder eine Antwort gegen die Liste abgleicht, fragt `_gsListenEintrag(sp)` (`gsMatchScanToDb`, `_gsScanArtFinden`; `scan_check` S2-13). Seit S1 (v33.100): gespeichert wird nur, was der Scan BELEGT (`_gsBelegAusScan`, beide Schreiber, keine KI); was eine KI über die Art schrieb (`GS_KI_TEXTFELDER`), steht in `ki_alt`, zugeklappt im Detail. Nach `ki_alt` wandert eine Warnung nur als EXAKTE Entwarnung (`gsWarnungLeer`), nie über das Präfix „Kein…/Nein“ (`_gsWarnungEcht` — „Keinesfalls essen — tödlich giftig“ ist eine Warnung; Lesefund F1). Das Detail zeigt „📒 Belege“ (`_gsBelegeHtml`: Scan, Gattung gerechnet über `_gsGattungInListe` — ohne giftige Art nie „keine davon giftig“, Stufe 1 wird genannt, sonst nur die Zahl (Lesefund F2) —, Wikipedia nur bei genau diesem Binomen über `gsBelegWikiZeigen`; der Rumpf der Antwort hat eine eigene Frist, `GS_WIKI_RUMPF_MS`); entfernt wird über `gsEigeneArtEntfernen` (Rückfrage, nur Eigenes, über den Lader). Seit der Nachlese (v33.103): der Lader baut die eigenen Arten NEBEN der Liste und vergleicht (`_gsEigeneArtenSig`) — unverändert bleibt die Liste unberührt (`erg.unveraendert`), ohne einen eigenen Eintrag rechnet er nichts; eine Community-Art (ohne Stufe) löst eine eigene mit Warnung (Stufe ab 1, `toxic` oder — seit A0 — eine Warnung als Text; `_gsEigeneArtWarnt`, dieselbe Regel in `_gsArtSchonDa`) nicht ab; löst ein Eintrag der Liste eine eigene Art ab, zeigt `_gsArtUmleitung` von ihrer Kennung auf ihn (`_gsArtUmleitungZiel`, `_gsFavHat` — Favorit, Sammlung, Detail); ein „giftig“ der KI ohne Stufe bleibt `toxic`; die Stufe der KI steht ab 1 unter „Belege“ (`ki_tox`), ein „essbar“ der KI wird nicht aufbewahrt; `_gsArtZuPflanze`, `gsIsSpeciesKnown` und der Planer-Pool nehmen nur Einträge der Liste. Aus den Lesefunden zu S1 (v33.103): Wikipedia-Text nur, wenn der TITEL der Antwort das Binomen ist, keiner für Hybride und Namen ohne Artnamen (`_gsWikiTextArt`), mit Satz über dem Text und Lizenz-Link; eine späte Antwort schreibt nur in den Kasten, für den gefragt wurde (`gsBelegWikiZeigen`, `gsLoadWikiImage` merken das Element); der Gattungssatz zählt „Gattung sp.“, ein Wort und ein gross geschriebenes zweites Wort nicht als Art (`_gsLatTeile`: `nurGattung`, `artGross`) und nennt die Stufe eines Eintrags zur ganzen Gattung; der eigene Text einer eigenen oder Community-Art ist beim Sammeln (`_gsSammelSicher`) und im Üben eine Warnung, sobald er keine exakte Entwarnung ist (`gsWarnungLeer`) | ein `DB.push` eines eigenen Eintrags am Lader vorbei (der nächste Lauf nähme ihn still heraus); `toxInfo(sp.tox \|\| 0)` — macht „nicht geprüft“ zu ✅; ein neuer Zwischenspeicher an `DB.length` ausserhalb von `_gsArtenListeNeu` — bei einem Kontowechsel mit gleicher Länge zeigte er die Arten des vorigen Kontos; ein Abgleich gegen die Liste ohne `_gsListenEintrag` — eine eigene Art galt als Treffer der Liste (kein Art-Vorschlag, „in DB“ im Verlauf, ein Foto-Beitrag zu einer Kennung, die der Server nicht kennt); eine KI nach einem Steckbrief einer Art fragen und ihn als Angabe speichern („Nichts darf erfunden werden“); einen Wikipedia-Text zeigen, dessen Titel nicht das Binomen ist; eine Aussage über die ABWESENHEIT von Gift („keine davon giftig“) — Stufe 1 und Warnungen bei Stufe 0 führt die Liste trotzdem; ein Wörterbuch für Namen aus fremder Hand mit `{}` statt `Object.create(null)` („constructor“ galt als Dublette); `favs.includes(id)` an einer neuen Stelle statt `_gsFavHat`; eine Giftstufe für die KI als `(r.toxicity || 0) + '/5'` (macht „nicht geprüft“ zu „0/5“ — `_gsScanChatGift`); ein „essbar“ oder eine Stufe 0 der KI an die KI, wo die Liste die Art nicht geprüft kennt (`_gsScanChatGift` fragt `_gsListeZumEssen`, A0); eine Entwarnung der KI als Beleg; nach einem `await` in den Kasten mit derselben id schreiben, ohne zu fragen, ob es noch DERSELBE ist (ein neu geöffnetes Detail fragt selbst — Nachprüfung G1); `_gsWarnungEcht` auf Text aus fremder Hand — das Präfix-Prädikat gilt dem Vokabular der Liste (R2) |
| Warnung eines Rezepts oder Heilmittels aus der Artenliste (seit v33.123) | `_gsRezeptWarnung(r)` — die Pflanzen über `_gsRezeptPflanzen(r)`: plantIds, dann plantIdsBlocked (die Zutaten, deren Verknüpfung gesperrt ist, weil ein Eintrag ihrer Art giftig geführt ist — die Verknüpfung ist gesperrt, die Warnung nicht), dann die Hauptpflanze über ein Binomen in plantLat, das die Liste führt; je Pflanze `_gsRezeptArtAngaben(e)`: Giftstufe ab 1 (`_gsArtAnzeige`, `toxInfo`), Warn- und Verwechslungstext der Art im Wortlaut (keine Vorlage), die giftigen Verwechslungen ab Stufe 3 über `_gsVerwGiftigTreffer` (dieselbe Rechnung wie Linas vierter Durchgang, ein Pilz ist kein Doppelgänger einer Pflanze), bei einem Pilz der Satz der Pilzkontrolle, ohne Pflanze „nicht geprüft“; führt die Liste zu einer Pflanze nichts, EIN Satz über die Liste („… keine Warnung — das ist keine Entwarnung.“), nur über `_gsRezKeineWarnung(x)`: keine Stufe ab 1, kein Warntext, kein Pilz, keine giftige Verwechslung, und der Verwechslungstext nennt keine Art ab Stufe 1 und kein Gefahrwort (`GS_REZ_GEFAHR_WORT`). Angezeigt im Rezept-Detail (Rezepte UND Heilmittel) über `_gsRezeptWarnungBlock` — kalt ein Platzhalter, gefüllt nach dem Zeichnen, je Schritt eine Pflanze, nur in IHREN Platzhalter und nur bei offenem Detail; die Gartenrezepte (`gsGartenRezepte`, Linas Zeile) über `_gsRezWarnFelder`, gerechnet erst beim Lesen. Ein Zwischenspeicher je Eintrag der Liste (`_gsRezWarnMemo`, `_gsArtenListeNeu` leert ihn). Prüfstand: `nutzersicht_check` E22, `rezept_link_check` (`NICHT_GEPRUEFT`, Rand), `contrast_check` (Fenster `rezept-artenliste`, `rezept-keine-warnung`), `sensor_check` „Lina 17“ (Linas Zeile „Rezepte aus deinem Garten“ trägt den Vermerk aus Rezept UND Liste; eine eigene Verwechslungswarnung geht mit ihrem Text vor) | einen eigenen Satz über eine Gefahr; ein „ungefährlich“, ein Häkchen oder eine grüne Farbe für „keine Warnung“; einen Namen allein zur Art machen („Kamille“ ist für die Liste Chrysanthemum inodorum, „Minze“ Mentha nepetoides); plantIdsBlocked übergehen; die Rechnung für alle Einträge auf einmal (7 s für 120 Pflanzen) oder vor dem Zeichnen des Details (unter 4-facher Drosselung 316–687 ms statt 10–15 ms); einen dritten Leser für die Warnung eines Rezepts |
| Arten aus Linas ANTWORT als Karten (seit A2a, v33.110, 16.12.2026) | `_gsLinaArtKarten(text)` — die Arten aus `_gsArtenTreffer`, aber nur, wenn ihr GANZER Name oder ihr Binomen im Text steht (`_gsLinaArtVorkommen`: alle Namen der Art über `_gsLatIndex`; ein Name innerhalb eines längeren Namens einer anderen Art zählt nicht, gezeigt wird der Eintrag mit dem längsten genannten Namen); nur Einträge der Liste (`_gsListenEintrag`), die Stufe der ART über `_gsArtAnzeige` → `_gsToxInfo`; ein Treffer, der im Text an ein Bindestrich-Wort grenzt, gibt keine Karte (`_gsLinaBindestriche` — „Rose“ in „Christ-Rose“, die Liste führt die Christrose zusammengeschrieben, Stufe 5; als Bindestrich zählt auch ein Halbgeviertstrich ohne Leerzeichen und ein weiches Trennzeichen zwischen zwei Buchstaben, ein Geviertstrich nicht — seit K1-Rest, v33.111), ausser der ganze Bindestrich-Name ist ein Name der Liste; EINE Karte je Name (die vorsichtigste Stufe seiner Arten, bei Gleichstand `_gsVorsichtigste`, dazu „+N weitere Arten dieses Namens in der Liste“); giftige zuerst, Deckel `GS_LINA_ARTKARTEN_MAX` (4), der Rest nach Namen gezählt, giftige mit Namen; nur unter den letzten `GS_LINA_ARTKARTEN_ANTWORTEN` (6) Antworten; ein Zwischenspeicher je Text, geleert in `_gsArtenListeNeu` und `gsOnLogout`. Antippen (`gsLinaArtKarteOeffnen`) öffnet `openDetail` ÜBER Lina (`_gsNachVorn`); erst die Artenansicht holt Bild und Text. Die Karten stehen nur auf dem Bildschirm — nicht im Verlauf, im Spiegel oder im Kontext. `scan_check` SL37 | den Familien-Zug oder die Deklinations-Regel von `_gsArtenTreffer` als „genannt“ nehmen (gemessen 13.12.2026: „Efeu“ ergab eine Karte „Efeu-Geranie“, „Knoblauch“ eine „Knoblauch-Sauerklee“); einen Teil eines Bindestrich-Worts als Namen nehmen (`_gsLinaNorm` macht aus „-“ ein Leerzeichen; vor dem Fix 38 von 43 solchen Schreibweisen mit einer Karte „Ungiftig“ für den Teil, Prüfung von #388); Name, Binomen oder Stufe aus dem Text der KI; eine Karte für eine eigene Art; beim Zeichnen etwas laden; Lina schliessen, um die Art zu zeigen (`gsOpenLina` begänne beim Zurückkehren ein neues Gespräch, der Bezug zum Scan wäre weg); `.open` als Beleg, dass ein Fenster über einem anderen liegt (`closeModal` setzt den z-index nicht zurück) |
| Was eine Pflanze „sagt“ (Pflanzen-Stimme) | `gsPflanzenStimmeAntwort(p, frage)` — der EINE Leser (`frage`: `wie` · `wasser` · `licht`; Rückgabe `{saetze, kern, lage, relativ}`), keine KI. Die Befunde kommen aus `gsPflanzenStimmeBefunde(p)`: je Regel aus `gsRegelnPruefen` einer, je Wert ohne Regel einer. Jeder Satz über einen Wert ist eine Messzeile mit Wert, Grenze, ZEIT und QUELLE. Ein Urteil („liegen im Rahmen“, „ausserhalb“, „Nach deiner Regel ja/nein“) gibt es nur aus einem Wert von HEUTE (T1), höchstens `GS_STIMME_STILL_INTERVALLE` Meldeabstände alt — gemessen an der Zeit des WERTS (T2) —, an einem Gerät, das weder verloren noch pausiert ist, mit lesbarer Zeit (T3), und bei Wasser nur, wenn im Pflegeverlauf `p.diary` nach der Messung kein Giessen steht (T4, `_gsStimmeGegossen`). Alles andere steht als datierte Messung da, ohne Urteil. **Schutzziel** (zweite Gegenprüfung, 22.12.2026; daran wird jede Abwägung gemessen): (1) kein Urteil ohne einen Wert von heute, dessen Zeit nicht nach jetzt liegt — auch nicht später am selben Tag; Toleranz `GS_STIMME_ZUKUNFT_MS`, fünf Minuten wie in `device-ingest` —, an einem Gerät, das weder verloren noch pausiert ist; (2) kein Satz über ALLE oder KEINE Messwerte („jeder Lichtwert“, „Alle Messwerte von heute“, „keinen Feuchtewert“, „keinen aktuellen Feuchtewert/Lichtwert“, „keinen aktuellen Messwert mit Regel“, „mein letzter“, „Einen neueren habe ich nicht“), den nicht alle Geräte der Pflanze tragen; (3) kein Befehl, kein „gerade“. Was sich nicht entscheiden lässt, sagt weniger. Ob eine Reihe heute etwas gemessen hat, das ein Kopfsatz mit „keinen“ nicht verschweigen darf, fragt EINE Funktion für Schnellfrage und Stand (`_gsStimmeHeuteGemessen`, dritte Gegenprüfung: eine Zeit nach jetzt oder eine unlesbare Zeit verdeckt den Wert von heute, oder der letzte Wert der Reihe ist ein anderer als ihr letzter brauchbarer an einem Gerät, das weder verloren noch pausiert ist — das deckt auch den brauchbaren Wert von gestern mit einem unbrauchbaren von heute; die eigene Klausel dafür folgte aus der Zeit-Ordnung und ist seit der vierten Gegenprüfung gestrichen) — dann heisst es „…, den ich an einer Regel messen kann“; ein Urteil gibt es aus einer Reihe mit unmöglicher Zeit trotzdem nie. Eine ENTWARNUNG („Nach deiner Regel nicht: … liegt nicht unter deiner Untergrenze.“, beim Licht „Der Lichtwert von heute liegt nicht unter deiner Untergrenze.“) steht nicht da, solange an irgendeinem Befund der Rolle — an einem anderen Gerät oder an derselben Reihe — ein Wert von heute an einer Untergrenze hängt, die sich nicht prüfen lässt (Art `unklar`: die Regelprüfung las einen anderen letzten Wert als die Stimme; Art `unlesbar`: Wert oder Grenze): dann gilt der Kopfsatz „deine Regel dazu lässt sich nicht prüfen“ mit allem von heute darunter, und „Nach deiner Regel ja“ bleibt (vierte Gegenprüfung, 22.12.2026, Fälle N). Ein brauchbarer Wert (quality 2), der keine endliche Zahl ist (Text, NaN, null, Infinity; nur über Backup oder Fremddaten), nimmt seiner Reihe „Alle Messwerte von heute“, „jeder Lichtwert“ und den Tagesgang (`ohneZahlHeute`, `ohneZahlTag`). „Bis jetzt“ ist EINE Funktion (`_gsStimmeBisJetzt`: Tageshoch, Deckung, Giessen, „von heute“), und Zeiten werden als Zeit gelesen und geordnet (`_gsStimmeMs`), nie als Text; eine Zeit, die nicht lesbar ist, steht hinten und nimmt der Reihe das Urteil. Ein einzelner dunkler Lichtwert ist kein Mangel: ein Tagesurteil braucht eine lückenlose Reihe der letzten 24 Stunden mit mindestens `GS_STIMME_TAG_WERTE_MIN` Werten über mindestens `GS_STIMME_TAG_SPANNE_MS`, und kein Lichtwert eines anderen Geräts der Pflanze darf dagegen sprechen (`_gsStimmeTagGegen`). Eine Schnellfrage ohne Urteil nennt darunter, was die Rolle heute sonst gemessen hat (ohne Regel, Grenze nicht lesbar). „relativ“ (ein Stand mit „heute“/„gestern“ ist am nächsten Tag ein neuer) rechnet `_gsStimmeRelativ` an den Zeiten, die die Antwort AUSGIBT. Die Rolle einer Messgrösse (Wasser, Licht) kommt nur aus `GS_STIMME_GROESSEN`. Hängt ein gekoppeltes Gerät an der Pflanze, ruft das Öffnen den vorhandenen `gsGeraeteCloudAbgleich` (`_gsStimmeNachholen`: danach dieselbe Person, derselbe offene Dialog) und sagt bis dahin „noch nicht abgeholt“. Der Verlauf: `localStorage.gs_pflanzen_stimme` (`GS_STIMME_KEY`: je Pflanzen-Id eine Liste, Deckel `GS_STIMME_MAX`; in `GS_USER_KEYS`, in keinem Blob, Snapshot oder Backup) — gelesen über `_gsStimmeVerlauf(pid)`, geschrieben über `_gsStimmeSchreiben(pid, liste)` (Rückgabe `false` = nicht gesichert: der Dialog zeigt trotzdem, was gerechnet wurde — die gezeigte Liste hängt am offenen Dialog —, und ein Satz sagt es), geräumt über `_gsStimmeRaeumen()`. Unter jeder Blase steht, wann sie gesagt wurde. Prüfstände: `stimme_check` (263 Fälle; 222 Mutationen des echten Quelltexts laufen bei jedem Lauf mit, jede macht ihren benannten Fall rot; fünf benannt gleichwertige müssen grün bleiben UND in einem Differenzlauf über 1'500 Zufallswelten keine Antwort ändern; die Schutzziele laufen als Invarianten über 4'000 Zufallswelten mit festem Startwert, unabhängig nachgerechnet — das ist eine Liste und ein Zufallslauf, kein Beweis, dass jeder Teil der Rechnung eine Gegenprobe hat: die 44 Mutationen einer zweiten, unabhängig geschriebenen Liste ergaben am 22.12.2026 nach der zweiten Runde 41 rot und 3 grün; die 73 einer dritten Liste nach der dritten Runde 68 rot und 5 grün — zwei benannt gleichwertige und drei, die im Differenzlauf der Prüfung keine Antwort änderten und nicht benannt sind (`_gsStimmeMs` ohne Leertext-Prüfung, eine Zahl ohne `isFinite`, das Alter über `new Date`); ein fünfter benannt Gleichwertiger war es nicht, sobald der Zeilen-Deckel greift — gefunden von einer Handwelt, nicht vom Zufallslauf, jetzt Fall E9c. Nach der vierten Runde ergibt dieselbe dritte Liste 70 rot und 3 grün, alle drei benannt: zwei der drei Unbenannten waren NICHT gleichwertig (eine Zeit als Zahl unterhalb des Datumsbereichs hat über `new Date` kein Alter, Fall A5f; −Infinity als Zahl läge „vor dem Giessen“, Fall W7g), die dritte (Leertext) ist der fünfte benannte Eintrag. Das Orakel der dritten Prüfung — eigener Welt-Erzeuger, fünf Läufe zu je 8'000 Welten × 3 Fragen — ergab am Stand danach: Schutzziel 1 und 3 je 0 von 120'000 Antworten, Schutzziel 2 null ausser 57 Treffern der benannten Grenze „Zeit später am selben Tag“. Die vierte Prüfung fuhr sieben weitere Startwerte und fand 3 Treffer ihres Richtungs-Zusatzes („Nach deiner Regel nicht“, während ein anderes Gerät heute unter seiner Untergrenze misst); am Stand danach, zwölf Läufe mit 288'000 Antworten: Schutzziel 1 samt Richtungs-Zusatz und Schutzziel 3 je 0, Schutzziel 2 null ausser 145 Treffern derselben benannten Grenze (57 in den fünf alten Läufen, 88 in den sieben neuen). Wer die Rechnung ändert, schreibt die Mutation dazu), `stimme_browser_check`, `stimme_dialog_check`, `speicher_check`. **Benannte Grenzen:** eine Schnellfrage MIT Urteil nennt nur, was von heute ein Urteil trägt (Brett 2026-12-22-887c9731) — unter dem gemischten Licht-Kopfsatz und unter „einzeln“ („Der letzte Lichtwert … sagt er nicht“, seit der vierten Gegenprüfung mit denselben Gegenzeilen) steht darunter nur, was die letzten 24 Stunden betrifft, kein älterer Wert eines zweiten Geräts; sechs Stunden Spanne können sechs Nachtstunden sein (der Satz nennt Zahl und Uhrzeit, nicht „der Tag war dunkel“); „jeder“/„alle“ zählen brauchbare Werte, „keinen“ jeden, „Höchster Wert (… N Messwerte)“ die brauchbaren, die Zahlen sind; liest die Regelprüfung (ordnet Text) einen anderen Wert als die Stimme (ordnet Zeit), heisst es „lässt sich nicht prüfen“ — an einer Untergrenze von heute nimmt das der ganzen Rolle die Entwarnung, auch wenn eine andere, lesbare Untergrenze hält (die Antwort sagt dann weniger); nicht gesperrt wird über einen alten Wert, ein verlorenes oder pausiertes Gerät oder eine Obergrenze, und „Nach deiner Regel nicht: … über deiner Obergrenze“ sowie „… weiss ich ohne Untergrenze nicht“ bleiben, wie sie waren; „von heute“ heisst Kalendertag UND bis jetzt: ein Wert mit einer Zeit später am selben Tag ist kein Wert von heute — an einer Reihe ohne Regel, an einer mit unlesbarer Grenze, als unbrauchbarer Wert oder an einer Reihe, deren letzter brauchbarer Wert keine Zahl ist —, „von heute habe ich keinen Feuchtewert.“ bleibt dann stehen (Fall Y5), und der Wert steht im Stand, nicht in der Schnellfrage; aus einer Reihe mit unmöglicher Zeit wird nie ein Urteil, und der brauchbare Wert davor wird nicht eigens genannt; „ich habe keinen aktuellen …“ bleibt für ein verlorenes oder pausiertes Gerät, auch wenn es heute gemessen hat, und für einen stillen Sensor, dessen letzter Wert der brauchbare ist; die Toleranz lässt „heute 12:04“ um 12:00 zu; ein Wert ohne lesbare Zeit steht hinten und nimmt seiner Reihe das Urteil; „von heute habe ich keinen …“ zählt nicht als relative Angabe; die älteren Zählsätze („Dazu kommen {1} weitere Messwerte“, „Von heute liegen {1} Messwerte ausserhalb“) zählen Befunde, nicht Werte; die Gleichwertigkeit der fünf benannten Mutationen ist belegt, nicht bewiesen. **Offen:** eine Zeit als Zahl ausserhalb des Datumsbereichs (nur über Fremddaten) steht als „am Invalid Date“ da, ohne Urteil | einen Satz über einen Wert ohne Wert, Zeit und Quelle; einen Befehl („giess mich“, „stell mich heller“), ein „gerade“, „im Moment“ oder „geht es mir gut“; ein Urteil aus einem Wert, der nicht von heute ist oder dessen Zeit nach jetzt liegt; zwei Zeiten als Text vergleichen oder sortieren; „bis jetzt“ an einer zweiten Stelle rechnen; einen Kopfsatz mit „alle“, „jeder“ oder „kein“, der nur die Zeilen zählt, die er zeigt; eine zweite Rechnung „hat die Reihe heute gemessen?“ neben `_gsStimmeHeuteGemessen` (Schnellfrage und Stand hatten zwei Regeln für dieselbe Frage); eine Entwarnung („Nach deiner Regel nicht“, „liegt nicht unter deiner Untergrenze“), solange an derselben Rolle ein Wert von heute an einer Untergrenze hängt, die sich nicht prüfen lässt; einen brauchbaren Wert, der keine Zahl ist, beim Zählen für „alle“/„jeder“ überspringen; „relativ“ aus den Befunden statt aus den ausgegebenen Zeiten; `tasks.water.lastDone` als Giesszeit (ein Abhaken ohne Verlaufseintrag ist kein belegtes Giessen); `last_seen_at` statt der Zeit des Werts als Alter; einen Deckel, der eine Zeile „ausserhalb“ verschluckt; eine Rolle am Namen der Messgrösse raten; eine neue Vorlage, die kein ganzes Literal in `_gsSatz('…')` unter 120 Zeichen ist (der Übersetzer-Sammler sähe sie nicht); einen zweiten Abruf neben `gsGeraeteCloudAbgleich`; den Schlüssel direkt lesen oder schreiben (die Ablage hat keinen Prototyp: eine Pflanzen-Id `__proto__` verlor sonst ihren Verlauf); den Verlauf in einen Blob oder ein Backup legen, ohne zu entscheiden, wie er zwischen zwei Geräten zusammengeführt wird |
| Foto einer ART (seit v33.135, `docs/ARTENFOTOS-V1.md`) | `data/artfotos.v1.js` (Binomen → Prüfsumme, Lizenz, Urheber, Beobachtung), gelesen nur über `_gsArtfoto(lat)`, geladen erst bei Bedarf (`_gsArtfotoLaden`); welches Bild gewinnt, entscheidet `_gsCommunityBilderHolen(spId, lat)`: freigegebenes Community-Foto → Artenfoto → (leer) Wikipedia. Der Nachweis steht unter jedem Foto (`_gsArtfotoNachweis`). Ausgewählt mit `scripts/artfotos_auswahl.py` | ein erzeugtes Bild als Bild einer Art; ein Foto ohne Lizenz am BILD oder mit NC/SA/ND; ein alter Artname ohne `name_sicher` („Agaricus silvaticus“ ergab einen roten Täubling, „Allium porrum“ einen sibirischen Lauch); „geprüft“ oder „sicher bestimmt“ daneben; ein Bild unter derselben Adresse austauschen (die Prüfsumme steht im Namen) |
| Wohin führt eine Aufgaben-Erinnerung? (seit v33.133, #383) | `gsErinnerungZuHeute()` — der EINE Eingang für den Tipp auf eine Aufgaben-Erinnerung: Glocke (`plant_tasks`, `weekly_summary`), lokale Meldung (`ziel`) und Push (der Worker hängt `#heute` an, erkannt über `_gsAnkerHeute`). Rückgabe `offen` · `wartet` · `besetzt`. **wartet:** der Anmeldebildschirm steht oder es steht keine Sitzung (`_gsErinnerungWarten`); der Tipp liegt in `window._gsErinnerung` und geht nach Anmeldung und erstem Abgleich auf, mit Deckel. **besetzt:** ein anderes Fenster ist offen; es bleibt, ein Satz sagt, wo die Liste steht. „Mehr“ und der Aufgaben-Zettel zählen nicht als besetzt | `gsHeuteOeffnen()` direkt aus einer Meldung rufen (die Liste ginge unter dem Anmeldebildschirm auf), einen zweiten Eingang für `#heute` bauen (`wiring_check` N1–N3, L1–L10) |
| Welches 3D-Modell eine Art hat (seit v33.133) | `_gsM3dBauplan(sp)` — die GATTUNG gegen `GS_M3D_BAUPLAN`, Ausnahmen je Art in `GS_M3D_AUSNAHME`; `null` heisst kein Knopf — auch fuer jeden Namen, den GBIF nicht kennt (`_gsNameUnbelegt`, `GS_NAMEN_UNBELEGT`, 554 am 22.12.2026; neu messen mit `scripts/arten_gbif_abgleich.py`). Das Modell ist der Bauplan der Gattung, nie ein Abbild der Art, und sagt das. Karten: `_gsM3dTeil` (allgemeine Botanik, je Satz ein eigenes `_gsSatz`-Literal unter 120 Zeichen) und `_gsM3dListe` (woertliche Saetze der Liste, ohne Einlese-Text und ohne Zusage), dazu auf JEDER Karte die Giftstufe der Art und die Verwechslung aus der Liste (nie eine `_lookalike_tpl`) | die Gattung eines unbestaetigten Namens als Beleg nehmen („Crocus pseudacorus“ ist eine Iris); die Zuordnung ueber `fam` oder `cat` (`cat: wildpflanze` enthaelt Baeume, Farne und eine Hornisse); ein Rueckfall-Modell fuer eine unbekannte Gattung; ein artspezifischer Satz, der nicht in der Liste steht; „essbar“ zu einem Teil; ein Eintrag in `GS_M3D_BAUPLAN`, dessen Merkmale nicht fuer die ganze Gattung gelten |

> **Was ein Feld bedeutet, misst man an den Daten — und eine Sperre für die Verknüpfung ist keine Sperre für die Warnung** (v33.123,
> Rezept-/Heilmittel-Warnung). Mein Plan an den Koordinator sagte, in `plantIdsBlocked` stünden Fehlgriffe der alten Namenssuche
> (Pfifferling → Maiglöckchen); darum sollte der Leser das Feld nie lesen. Gemessen über alle 524 Einträge: kein einziger Fehlgriff, alle
> 40 Verweise sind Zutaten, deren Verknüpfung gesperrt ist, weil ihre Art giftig geführt ist (STATUS v33.58) — der Holunder, die
> Holunderbeeren im Melissen-Immuntee, die Morchel, die Mistel. Ohne das Feld hätte die Warnung genau dort gefehlt, wo sie am meisten
> sagt. Drei Regeln daraus:
> - **Wer eine Regel über ein Feld schreibt, zählt zuerst, was darin steht** — die Erinnerung an einen früheren Zustand ist keine Messung.
> - **Ein Name allein ist keine Art**: „Kamille“ ist für die Liste Chrysanthemum inodorum, die plantIds sagen Matricaria chamomilla. Eine
>   Hauptpflanze zählt nur über ein Binomen, das die Liste führt.
> - **Was für einen Eintrag schnell ist, ist es für alle nicht**: rund 50 ms je Pflanze, 7 s für alle 120. In einer Liste rechnet man erst
>   beim Lesen (`_gsRezWarnFelder`), in einem Fenster erst nach dem Zeichnen (`_gsRezeptWarnungBlock`) — und eine späte Füllung schreibt
>   nur in ihren eigenen Platzhalter und nur in ein offenes Fenster (`closeModal` nimmt „open“ sofort weg und blendet erst danach aus).

## 4 · gsBrain — ENTFERNT (Stand v28.75, ehemals „Gehirn" der App)

> ⚠️ **VERALTET:** `gsBrain` ist in der aktuellen Codebasis **NICHT mehr definiert**
> (keine `window.gsBrain = …`-Definition, kein `gs_brain_memory`-Key, keine
> `observe`/`recommend`/`dailyTip`-Methoden). Es existieren nur noch ~31 historische
> `gsBrain.observe(...)`-Aufrufe — ALLE per `if (typeof gsBrain !== 'undefined' && …)`
> geschützt → harmlose **No-Ops**. Verlasse dich NICHT auf gsBrain; rufe es nicht neu auf.
>
> **KI-Kontext heute:** `callAI(messages, systemPrompt, maxTokens, opts)` /
> `callVisionAI(...)` direkt (siehe §3.4). Linas Gedächtnis = Supabase-Tabellen
> `coach_conversations` + `coach_messages` (RLS own-only, **geräteübergreifend**;
> `gsOpenLina` lädt die letzte Konversation aus der Cloud, `gsLinaSend` persistiert).
> Pflanzen-/Garten-Kontext kommt aus `myPlants`/`gardens` (bereits cloud-synced).
>
> **v33.72: die Aufrufstellen sind entfernt** (14 Bloecke). Die fuenfzehnte war
> kein No-Op, sondern ein Versprechen: der Sprachmodus sagte „Ich habe deinen
> Wunsch gespeichert", und der einzige Schreiber war `gsBrain.observe`.
> `statik_check` S3 meldet jeden neuen `typeof`-Schutz vor einem Namen, den es
> nicht gibt.

## 4a · Garten-Zwilling und Planer — die zwei Fallen

Beides seit v31.57 bzw. v31.58 gebaut und in dieser Reihenfolge gewachsen.
Wer daran arbeitet, tritt sonst in dieselben zwei Löcher wie ich.

### 4a.1 · Zwei Koordinatensysteme, die gleich aussehen

Der Zwilling (`gs_garden_twin`) trägt pro Pflanze **beides**:

| Feld | Bedeutung | Wofür |
|---|---|---|
| `x_m` / `y_m` / `w_m` / `h_m` | Meter im **Grundriss**, Nullpunkt links oben | 3D-Modell, Planer |
| `ix` / `iy` | 0–1 **im Foto**, von links oben | Marker auf dem Bild |

Das ist **nicht** ineinander umrechenbar: das eine ist eine Draufsicht, das
andere eine perspektivische Aufnahme. Wer die Meter aufs Foto legt, bekommt
Marker, die überzeugend aussehen und daneben zeigen.

`ix`/`iy` sind **`null`**, wenn die KI nichts sagen konnte — nicht `0`. Sonst
zeigt der Marker auf „links oben", weil ein Feld fehlte. Dieselbe Regel gilt
überall im Zwilling: **lieber keine Angabe als eine erfundene.**

Funktionen: `gsTwinRun` (Scan) · `gsTwinNormalize` (klemmt alles, verwirft
Namen mit `<`/`>`) · `gsTwinOpenListe` (Liste mit Foto und Markern) ·
`gsTwinFix` / `gsTwinRename` (Korrektur) · `gsTwinAdopt` (übernimmt in
`myPlants` mit vollem Aufgabenplan).

### 4a.2 · Eine Prompt-Zeile ist keine Garantie

Der Planer-Prompt verlangte seit v31.58 „Sonnenpflanzen nicht in den
Schatten". Die KI hielt sich daran. Danach lief `_gsSanitizePlannerPlan` und
ordnete **jede** neue Pflanze aus (0,0) heraus neu an — die Überlegung war
weg. Dasselbe bei der Mischkultur: verlangt, nie gemessen.

**Die Lehre, und sie gilt über den Planer hinaus:** was der Prompt verlangt,
prüft von hier aus niemand — die Claude-Cloud-Umgebung hat kein Netz zur KI.
Alles, was wirklich gelten soll, braucht **zusätzlich** eine rechnende
Prüfung im Code. Die steht dann auch im Prüfstand.

Der Platzierer arbeitet deshalb mit **Vorlieben**, von streng nach nachgiebig:

```
1. Die Stelle der KI — wenn frei UND Licht passt UND kein Gegenspieler daneben
2. Rastersuche: Licht UND Nachbarschaft
3. Rastersuche: nur Nachbarschaft  →  4. nur Licht  →  5. irgendwo frei
```

**Keine Vorliebe darf eine Pflanze verhindern.** Findet sich nichts Besseres,
wird gesetzt und gemeldet (`plan._licht`, `plan._nachbarn`, `plan._ohnePlatz`)
— eine Pflanze wegzulassen wäre die schlechtere Antwort, und ein Plan, der
behauptet alles passe, wäre kein Plan.

Zwei Fehler, die ich beim Bauen selbst gemacht habe und die beide erst der
Durchlauf gezeigt hat:

- **„Frei" ist nicht „sinnvoll".** Stufe 1 nahm anfangs jede kollisionsfreie
  Stelle der KI — die Tomate blieb im Schatten bzw. 10 cm neben der
  Kartoffel stehen, obwohl der halbe Garten leer war. Zweimal derselbe
  Fehler, an zwei Tagen.
- **Zwei Regeln statt einer.** Der Platzierer rechnete mit rohen
  Fliesskommazahlen (10-cm-Schritte summieren sich zu `1.0000000000000002`),
  die Prüfung danach mit gerundeten. Der Planer setzte eine Pflanze bewusst
  auf genau 1,00 m Abstand und beklagte anschliessend genau diesen Abstand.
  Seither fragen beide Seiten dieselbe Funktion (`_gsZuNah`).

### 4a.3 · Wann Messungen gelten dürfen

Der Plan hat eine eigene Fläche (aus dem Formular), der Scan eine gemessene.
Sind das nicht dieselben Masse (Toleranz 26 cm), liegen die Zonen-Koordinaten
auf einem **anderen Rechteck** — dann bleiben sie ungenutzt und es wird
nichts behauptet (`plan._licht = null`). Genauso, wenn die
Mischkultur-Matrix noch nicht geladen ist: `plan._nachbarn = null`, kein
erfundener Vorwurf.

Grundregel für alles in diesem Bereich: **eine Anzeige, die etwas behauptet,
muss sagen können, woher sie es weiss.**

## 4c · Kalender — der Entwurf steht in `docs/KALENDER-V1.md` und `docs/KALENDER-V2.md`

Wer Aufgaben, Termine, Saison, Naturjahr, Timeline oder Wetter anfasst, liest
zuerst V1 (die eine Regel: EINE Frage, EINE Funktion `gsKalenderEreignisse`)
und V2 (seit v33.34: das Pruefwerk `_gsKalPruefwerk` mit `hinweise[]`, das
Sieb, die drei Namen aus Fernandos Auftrag, Lina, sieben Scheiben). Kurzform
in `docs/memory/06-kalender.md`. **Seit v33.41 sind ALLE SIEBEN Scheiben geliefert (v33.34–v33.41):**
„Mein Naturjahr“ rechnet aus `gsKalenderEreignisse`, die Garten-Timeline gibt
es nicht mehr (`gsKalRueckblick()` ist der Weg dorthin), und Lina hat den
Kalender-Block, `_gsLinaDeckeln` und `add_calendar_note`; die Woche ist EINE
Rechnung (`_gsKalWoche` / `_gsKalWocheZeile`), und R9 sagt, welche Aufgaben in
deine Stillen Tage fallen; und die Sicht `v_plant_tasks_due` liest beide
Pflanzenlisten (Migration, nicht angewandt). Die eine neue Regel: **Rechnung → Pruefwerk
→ Sieb → Anzeige** — ein Filter ist ein Sieb auf dem Ergebnis, nie eine
Bedingung in der Rechnung, sonst stimmt „N von M" nicht und Lina wird blind.

> **Was zu einem Foto gehört, reist mit dem Foto** (v33.165). Seit v32.00 liest der Scanner aus einem Galeriefoto, wann und wo es entstand, und legte es in `window._gsScanExif`. Die Kamera setzte
> diese Variable nie, und niemand nahm sie zurück: Wer ein Ferienfoto vom April bestimmte und danach draussen fotografierte, bekam „April“ und den Ferienort in den Auftrag an die KI, in
> die Vorauswahl, in die Prüfung und auf die Karte. Bei Bärlauch im Dezember stand „✓ Passt zur Jahreszeit“, wo „⚠ Ausserhalb der Saison ist eine Verwechslung wahrscheinlicher“ hingehört.
> Drei Lehren:
> 1. **Eine Angabe über EIN Ding gehört in den Aufruf, nicht in eine Variable daneben.** `analyzeImage` nimmt sie als `opts.exif` und schreibt bei jedem Scan, was gilt, auch „nichts“.
>    Ein neuer Weg zum Scan erbt damit keine fremden Angaben, auch wenn ihn jemand vergisst.
> 2. **Der zweite Versuch mit demselben Foto braucht dieselben Angaben.** „Nochmal versuchen“ und „Trotzdem bestimmen“ sind neue Aufrufe. Wer nur zurücksetzt, macht aus dem
>    Juli-Foto beim zweiten Versuch eines von heute.
> 3. **Ein Fall, der selbst aufräumt, misst das Aufräumen des Falls.** Drei Fälle arbeiteten mit dieser Variablen. Jeder setzte sie selbst und räumte sie selbst weg, keiner ging danach mit
>    der Kamera weiter. Der neue geht zehn Scans hintereinander und räumt nicht auf.
>
> Prüfstand: `scan_check` „EXIF · Datum und Ort gehören EINEM Foto“, 6 Gegenproben.

> **Eine Berechtigung fragt man dort, wo man sieht, wofür — und ein Band gehört in den Bildschirm, über den es spricht** (v33.165). Beim Durchgehen als ganz neue
> Person gemessen: In den ersten vier Sekunden fragte die App viermal nach dem Standort, dreimal davon hinter dem Startbild, auch auf dem Anmeldebildschirm. Wer da „Blockieren“
> tippt, sperrt ihn für immer. Danach stand auf jedem Bildschirm ein Band „Standort nicht ermittelt“, im Scanner über Auslöser und Galerie, bei Lina über dem Eingabefeld. Sein Knopf „Erlauben“ tat bei
> gesperrtem Standort nichts, nach ✕ kam es beim nächsten Wechsel auf die Startseite wieder, und es blieb sogar stehen, wenn der Ort gesetzt war. Sechs Lehren:
> 1. **Ein Hinweis am `<body>` mit hohem z-index ist auf jedem Bildschirm zu Hause.** In `#screen-home` verschwindet er mit dem Bildschirm, ohne eine Regel je Tab.
> 2. **„Deckt nichts zu“ stand als Grund in einem Prüfstand.** Es war eine Beschreibung der Startseite, niemand hatte den Scanner darunter angesehen.
> 3. **Ein Knopf für eine Berechtigung braucht einen Weg für das Nein.** „Ort wählen“ öffnet das Fenster mit GPS, Eintippen und Schnellauswahl; das geht immer.
> 4. **Ein Nein gilt.** Vorher fragte jeder Wechsel auf die Startseite neu. Jetzt je Start einmal, es sei denn, der Browser hat die Erlaubnis.
> 5. **Eine Frist, die eine Antwort verwirft, muss die späte Antwort noch annehmen.** Wer länger als acht Sekunden überlegte und dann „Zulassen“ tippte, sah weiter Zürich.
> 6. **„Die Startseite ist aktiv“ heisst nicht „die Person sieht sie“.** Die erste Fassung prüfte nur Anmeldung und Tour und fragte beim Start mit `?screen=scanner` trotzdem: Der
>    Wechsel in den Scanner kommt erst nach 1,6 Sekunden, das Wetter lud schon nach 1,4. Gefunden hat es die Nachfrage der Koordination, wen die App nie fragen darf.
> Prüfstand: `nutzersicht_check` E25 (das Band) und E25b (die Frage), ausgeliefert unter `https://green-scan.ch`, mit antwortendem Server; 17 Gegenproben. Beide Hälften sind eigene
> Commits: Jede lässt sich allein zurücknehmen, und jeder Fall misst nur seine.

> **Ein Zustand, der die nächste Handlung verändert, steht auf dem Bildschirm, solange er gilt** (v33.166). „Zweites Foto“ merkt sich die Fotos des letzten Scans und schickt sie mit dem
> nächsten zusammen an die KI, mit dem Satz „Du erhältst 2 Fotos der GLEICHEN Art … Kombiniere die Informationen“. Gesagt hat das ein Hinweis, der nach dreieinhalb Sekunden verschwand;
> gegolten hat es drei Minuten, auch nach einem Umweg über die Startseite. Wer weiterging und eine andere Pflanze fotografierte, bekam eine Bestimmung aus zwei Pflanzen. Drei Lehren:
> 1. **Eine Meldung ist keine Anzeige.** Sie sagt, was gerade geschah. Was danach noch gilt, braucht einen Ort, an dem es steht, und dort auch den Knopf, der es beendet („Andere Art“).
> 2. **Anzeige und Wirkung lesen dieselbe Rechnung.** `_gsRescanFotos()` sagt der Leiste, was sie zeigt, und `analyzeImage`, was mitgeht. Zwei Prüfungen derselben drei Minuten wären
>    wieder zwei Zustände. Deshalb übernimmt „Foto dazu“ die alten Fotos in seine eigene Liste, und ein Rest aus einer früheren Sammlung geht nicht mit.
> 3. **Wer eine Liste leert, zeichnet ihre Anzeige neu.** Beim Abmelden wurde die Liste der gesammelten Fotos geleert, die Leiste nicht: Die nächste Person sah die Vorschaubilder.
>
> Prüfstände: `scan_check` „Zweites Foto · …“, `sicherheit_check` 98_schluss_e „Abmelden · Scanner“, 14 Gegenproben.

> **Schlichter heisst: weniger Schmuck, nie weniger Warnung** (v33.169, Fernandos Auftrag vom 25.12.2026). Scanner, Ergebniskarte, Lina-Fenster, Infokarte und Karteikarten in einem Zug.
> Gemessen wurde die Ergebniskarte in 37 Lagen auf vier Bildschirmen (hell und dunkel) gegen den alten Stand: 1'728 Warnzeilen, keine weg, keine gekürzt, 242 vorher zugeklappte oder abgeschnittene
> jetzt offen. Acht Lehren:
> 1. **EINE Liste sagt, was zuerst kommt** (`GS_SR2_ORDNUNG`): Änderung · Warnung · Prüfung · Gegenprobe · Hinweise, erst danach Fakten und Knöpfe. Ein Abschnitt ohne Eintrag fällt ans Ende.
> 2. **Ein Knopf wird aus jedem Zustand seines Ziels gemessen.** „Was ist das?“ bei Lina führte über einem offenen Ergebnis nirgends hin, weil man schon auf dem Scanner war.
> 3. **Wer auf ein Ereignis wartet, fragt zuerst, ob es schon war.** Die Abdeckung der Kamera wartete auf `loadeddata`, das vor ihr kam; aufgeräumt hat die Frist, 1,4 s später.
> 4. **Zwischen zwei Ansichten desselben Fotos bewegt sich das Foto nicht.** Analyse und Ergebnis teilen Höhe und Ort (`--sr2-foto-h`); die Karte schiebt sich darunter ein, nie aus dem Unsichtbaren.
> 5. **Die KI bekommt die Mitte des Fotos in voller Schärfe dazu** (`_gsNahaufnahme`): als „Ausschnitt aus Foto 1, vergrössert“ benannt, nicht als zweites Foto gezählt, und nur, wenn er
>    mindestens 1,4-mal mehr zeigt. Er kostet rund 1'400 Token je Scan.
> 6. **Der Auslöser nimmt das schärfste Bild, nicht das erste** (`_gsSchaerfstesBild`): höchstens sechs Kamerabilder in 260 ms, gemessen in voller Auflösung in der Mitte. Mit nachgestelltem
>    Handzittern stieg die Kantenschärfe im Mittel auf das Elffache (24 Aufnahmen).
> 7. **Was im Bild steht, muss etwas bedeuten.** Vier Ringe, Eckrahmen und eine laufende Linie lagen über dem Foto und sagten nichts. Geblieben sind die Umrisslinien aus dem Bild und der
>    Rahmen um den Ausschnitt, den die KI wirklich bekommt.
> 8. **Eine Farbe, die warnt, bedeutet daneben nichts anderes.** Rot hiess bei den Möglichkeiten „wenig wahrscheinlich“.
>
> Das Lina-Fenster füllt auf dem Telefon den Bildschirm (68 bis 80 % für das Gespräch, vorher 23 % auf 320×568). Reicht der Platz im Kopf nicht, verschwindet zuerst der Untertitel, dann kürzt
> das Wort im Knopf, nie der Name und nie das ✕. `gsLinaSend`, die Gift-Gegenprobe und der Notfallblock sind Byte für Byte gleich, ebenso 51 Funktionen der Gift-, Prüf- und Notfallkette.
>
> **Was der Scanner neu kennenlernt, bekommt eine Karte** (Kartei, „Mehr → Kartei und Scan-Verlauf“). Je Art eine Karte: das eigene Foto, der Name, wie oft und wann gefunden. Fünf Lehren:
> 1. **Ein Foto wird über eine Kennung gefunden, nie über „der neueste, gleicher Name, keine Minute alt“** (`_gsVerlaufStelle`, `scan_id`). So lagen Fotos im eigenen Speicher, und niemand fand sie wieder.
> 2. **Im Eintrag der Art steht die ADRESSE des Fotos, nie das Bild** (`foto`, nur aus dem eigenen Speicher, `_gsSichereAdresse`). Der Eintrag reist im Abgleich mit, und das Gerät hat fünf Megabyte.
> 3. **Ein falsches Bild ist schlimmer als keines** (`_gsWikiBildPasst`): Leitet Wikipedia auf die Gattung oder eine andere Art um, bleibt die Fläche mit dem Zeichen der Art stehen.
> 4. **Neben dem eigenen Foto steht nie eine Entwarnung** (`_gsKarteiMarke`). „Ungiftig“ gilt der Art in der Liste, nicht diesem Fund; auf der Karte läse es sich als Bestimmung.
> 5. **Löschen heisst überall löschen, und das Wort der Person gilt.** Wer einen Scan löscht, nimmt sein Foto auch von der Karte; wer ihn umbenennt, nimmt es der falschen Art weg, auch wenn dieselbe
>    Aufnahme aus der Cloud noch unter dem alten Namen zurückkommt (`_gsFotoWort`). Die Kartei fragt nie bei Wikipedia an, und
>    „Jetzt sichern“ lädt nur auf Tippen hoch.
>
> Dazu eine Verwechslung, die es schon vorher gab: Eine Zeile, die der Server ablehnte, ging später mit dem Foto des inzwischen neuesten Scans hinaus. Seither gehört ein Foto über `_fotoNr` zu
> seinem Scan (`_gsFotoVon`) und reist mit in die Warteschlange. Und ein Fund ohne bestimmte Art („Amanita sp.“) behält seinen Namen, trägt aber die Warnung seiner Gattung.
>
> **Die Infokarte einer Art** (`openDetail`) hat eine Reihenfolge mit einem Grund: Name, Warnungen, Skala, Bild, Kennzahlen, Text, Tasten. Die Warnungen stehen vor dem Bild, weil jedes Bild darüber
> sie um seine Höhe nach unten schöbe; nur eine Art ohne jeden Hinweis beginnt mit dem Bild. Jede Angabe steht einmal, und was die Liste nicht weiss, fehlt („Keine“, „0m“, „Ref. HP.11“ standen als
> Angaben da). „Ähnliche Arten“ sind verwandt (`gsFindSimilar`: Gattung, dann Familie) und tragen ihre Giftstufe.
>
> Prüfstände: `scan_check` EK1, EK2, NA1, SB9, UE1, UE2, KA1–KA20, AK1–AK4, VW1 · `kamera_check` · `nutzersicht_check` E26. 197 Gegenproben, jede einzeln rot.
>
> **Gelöscht heisst gelöscht** (v33.179). Wer einen Scan löschte, nahm ihn nur aus der Liste dieses Geräts. Nach dem nächsten Abgleich stand er wieder da, und sein Foto blieb unter seiner Adresse abrufbar.
> Jetzt gehen alle Knöpfe durch einen Weg (`_gsScanWeg`): zuerst die Cloud, dann das Gerät, dann der Satz. Sagt der Server Nein, bleibt der Scan stehen. Achtzehn Lehren:
> 1. **Wer löscht, zählt zuerst die Wege zurück.** Es waren vier: der Abgleich, ein Hochladen, das noch läuft, die Warteschlange ohne Empfang und das automatische Cloud-Backup. Jeder hat einen Fall. Ein
>    zweites Gerät, das den Scan schon kennt, zeigt ihn weiter: Dort von selbst etwas zu entfernen, entscheidet Fernando.
> 2. **Eine Kennung reist mit, statt dass man sie errät.** Eintrag und Zeile wurden an Name und gerundeter Minute wiedererkannt. Fiel die Minute dazwischen, stand ein Scan doppelt im Verlauf; zwei echte
>    Scans in einer Minute wurden einer. Jetzt trägt die Zeile die Kennung des Scans und der Eintrag die Nummer seiner Zeile. Name und Zeit belegen nichts (Lehre 10).
> 3. **Abgleich und Löschen fragen dieselbe Rechnung** (`_gsScansPaaren`). Die erste Fassung des Löschens suchte die Zeile eines alten Scans selbst: „die nächste mit demselben Namen“. War der Scan nie
>    oben, wäre die Zeile des Nachbarn gegangen.
> 4. **Ein Foto geht erst, wenn es niemand mehr zeigt.** Ohne Empfang gemachte Scans derselben Art teilten sich bis v33.178 eine Datei. Gefragt werden die Zeilen, die bleiben, und alles auf dem Gerät.
> 5. **Ein Löschen sagt eine Marke, keine Lücke.** Das automatische Backup brachte in der ersten Fassung nur zurück, was nie in der Cloud war, und so kam ein gelöschter, nie hochgeladener Scan wieder. Jetzt
>    trägt er eine Löschmarke, wie Pflanzen und Pläne, mit der Zeit des Tippens: Was zwischen Tippen und Antwort gescannt wurde, ist nicht gemeint.
> 6. **Schwaches Netz ist kein Nein.** Kommt in zwölf Sekunden keine Antwort, gilt es als Funkloch: Der Scan geht hier sofort, und ein Auftrag holt den Rest nach.
> 7. **Was ein Sieb nicht durchlässt, ist nach dem Zurückschreiben weg.** Das Löschen las die bestätigten Arten durch `_gsListeLesen` (nur Objekte). Blosse Namen von früher wären mit dem ersten gelöschten
>    Scan verschwunden, auf allen Geräten. Gefunden hat es eine Gegenlese, kein Fall: 69 Gegenproben waren da schon rot.
> 8. **Zwei Anzeigen, die gleich falsch zählen, sind sich einig.** Liste und Kachel zählten einen sicher bestimmten Scan zweimal. Die Liste war repariert, und die Kachel daneben hätte mehr gezählt, als sie
>    öffnet. Jetzt rufen beide `_gsScanAnzahl()`.
> 9. **Ein Schalter gilt für alle Schreiber oder für keinen.** „Scan-Verlauf speichern“ las nur `gsAddScanHistory`. Bei „aus“ ergaben zwei Scans trotzdem drei Zeilen, zwei Fotos, zwei Art-Vorschläge und eine
>    gelernte Art in der Cloud, und nach dem nächsten Abgleich standen beide im Verlauf. Jetzt fragen alle vier Schreiber `_gsScanMerkenAus()`.
> 10. **Eine gemerkte Vermutung wird zum Beweis.** Für Scans von früher ordnete der Abgleich Zeile und Eintrag über den Namen und 120 Sekunden zu und schrieb die Nummer der Zeile an den Eintrag. Hatten zwei
>     Geräte dieselbe Art in derselben Minute gescannt, trug der eigene Eintrag die Nummer des anderen Scans, und das Löschen nahm beide Zeilen mit, samt beiden Fotos. Gefunden hat es eine Gegenlese
>     (29.12.2026), kein Fall. Fest steht eine Zuordnung jetzt nur über Kennung, Nummer, Adresse des Fotos oder den genauen Zeitpunkt. Gleicher Name aus derselben Zeit gibt nur keine zweite Karte. Ist nichts
>     eindeutig, geht der Scan hier, die Zeile bleibt, und der Satz sagt es; bleibt eine passende übrig, bekommt sie ihre eigene Karte und lässt sich dort löschen.
> 11. **Bleibt eine Gegenprobe grün, ist zuerst die Regel verdächtig, nicht der Fall.** `a.filter(…).concat.apply([], b)` nimmt von `a` nur die Methode. Die Nummer einer Zeile, die der Abgleich nicht mehr holt
>     (er holt die neuesten 50), ging so bei jedem Lauf verloren. Der Fall war richtig, die Regel tat nichts.
> 12. **Eine Adresse belegt nur, was ihr allein gehört.** Bis v33.178 bekam jeder ohne Empfang gemachte Scan derselben Art denselben Dateinamen, auf jedem Gerät der Person. „Dasselbe Foto“ hiess damit
>     nicht „derselbe Scan“: Der Eintrag b übernahm Zeit, Zeile und Notiz von a, und wer b löschte, löschte a. `_gsFotoGeteilt` erkennt den Namen; GL13 hält ihn gegen das echte Hochladen. Der Preis: So ein
>     alter Scan steht zweimal da, wie bis v33.178, und jede Karte lässt sich für sich löschen.
> 13. **Zusammenlegen ist auch ein Löschweg.** Stand ein Scan zweimal im Verlauf, berichtigte die Person die obere Karte: Maiglöckchen statt Bärlauch. Der Abgleich legte beide zusammen und behielt
>     „Bärlauch, essbar“. Jetzt kommen Berichtigung und beide Notizen mit. Dieselbe Frage bei „Alle löschen“: Gemeint ist, was beim Tippen da war, nicht was beim Eintreffen der Antwort da ist.
> 14. **Zufall findet, was niemand aufschreibt.** Ein Generator spielt mit den echten Funktionen der alten App Monate durch (zwei Geräte, Funklöcher, Doppel), macht dann das Update und führt selbst Buch,
>     welche Zeile zu welchem Scan gehört. Er fand die geteilte Datei, die kurze Zeile, die die volle eines anderen nachzog, und die eine Zeile gleich hinter den geholten 50. Die geschriebenen Fälle waren
>     da alle grün.
> 15. **Ein Zufallslauf findet nur, wonach er fragt.** „Was zu einem anderen Scan gehört, bleibt“ stand als Kommentar über der Rechnung, und die Rechnung hielt es nicht: Standen zwei Karten desselben
>     Scans da und man löschte eine, gingen in der Cloud beide Zeilen und das Foto. Auf dem nächsten Telefon hätte der behaltene Scan gefehlt. Tausende Folgen liefen daran vorbei, bis der Generator
>     nachsah, ob eine Karte, die bleibt, ihre Zeile behält. Seither behält sie die andere und weiss danach, welche es sind (GL17).
> 16. **Was die App doppelt zeigt, muss sie auch doppelt löschen lassen.** Ein alter Scan, der erst Stunden später hinaufkam, steht zweimal da: seine Karte und die Kopie seiner Zeile. Wer aufräumte und die
>     Kopie löschte, nahm der Karte ihre einzige Zeile, und nach dem nächsten Anmelden war auch sie weg. Jetzt geht die Zeile an die Karte, und der Satz sagt es; wer auch die Karte löscht, löscht beide
>     (GL18). Im Zweifel bleibt eine Zeile zu viel stehen — aber nur im Zweifel. Die erste Fassung hängte sie auch an Karten, die in der Cloud längst eine Zeile aus ihrer Zeit haben (der Abgleich zeigt
>     sie nur nicht doppelt): In 13 von 71 Fällen blieb der gelöschte Scan ohne Grund oben. Jetzt fragt das Löschen, was der Abgleich weiss (`_gsScanNahe`), und was die Rückfrage sagt, gilt danach auch
>     für den Auftrag ohne Empfang. Gezeigt hat es erst ein Richter, der zählt, wie oft die Regel recht hat, nicht nur, ob etwas verloren geht. Derselbe Richter fand die Karte, die vorn stand und
>     umbenannt war: Sie bekam die Zeile der anderen. Kommen mehrere in Frage, geht jetzt die vor, die genau passt. Und der Abgleich kennt nur die jüngsten Zeilen: Bei einer älteren Karte fragt die App vor der Rückfrage
>     nach, ob sie schon eine eigene hat (`_gsScanErbeNachfragen`). Wer viel scannt, hätte sonst Kopien behalten, die niemand braucht. Ihre erste Fassung rechnete anders als der Abgleich und hielt die kurze zweite Zeile desselben Scans
>     für eine eigene der Karte: Die einzige Zeile wäre mitgegangen. **Eine Nachfrage rechnet mit derselben Funktion wie die Stelle, die sie ergänzt** (`_gsScansPaaren`). Und wer die Kopie einer vollen Zeile
>     löscht, sieht so weit zurück wie die Zuordnung, zwei Minuten: Bei langsamem Netz entstand die volle erst nach dem Hochladen, und die kurze blieb liegen (GL16).
> 17. **Zwei Uhrzeiten desselben Geräts lassen sich nicht vergleichen.** „Seither entstanden“ hiess: Die Zeit in der Kennung liegt nach dem Tippen. War die Uhr beim Scannen vorgegangen, blieb der Scan bei
>     jedem „Alle löschen“ stehen, und der Satz sagte trotzdem „Alle Scans gelöscht“. Verglichen werden jetzt die Kennungen vorher und nachher (GL19).
> 18. **Ein Schutz gegen leere Listen hält auch ein Löschen auf.** Ging mit dem letzten Scan die letzte gelernte Art, war die Liste in der Cloud leer. Das zweite Gerät hielt das für ein Versehen, behielt
>     seine und schickte sie zurück, und auf dem ersten standen die Karten wieder da. Jetzt fragt der Abgleich die Löschmarken (`sync_check` H17). Mit zwei Arten wäre es nie aufgefallen.
>
> Was bleibt: Ältere Backups enthalten den Scan weiter, eine Korrektur, ein Art-Vorschlag und der Steckbrief, den die App zu einer neuen Art anlegte, bleiben stehen, und ein Zwischenspeicher des Servers kann ein gelöschtes Foto noch eine Weile
> ausliefern (nicht gemessen). Ein Doppel von früher bleibt zwei Karten (ein Eintrag ohne Foto-Adresse, daneben seine Zeile mit Foto), wenn der Scan vor dem Update nie abgeglichen wurde; jede lässt sich für sich löschen. `scan_check` GL1–GL21 und `sync_check` H17: 102 Gegenproben zur
> ersten Fassung, 102 zur Nachbesserung, jede einzeln rot.

## 4d · Die Android-Huelle — `android/`, Anleitung in `android/README.md`

Seit v33.49 gibt es GreenScan als **APK**. Wer daran arbeitet, muss fuenf Dinge
wissen; alles weitere steht in `android/README.md` und im Kopf von
`scripts/apk_check.js`.

**1 · Es ist kein zweiter Quelltext.** Die Huelle ist eine nackte
`android.webkit.WebView`, die dieselbe `index.html` **aus dem Paket** unter dem
**echten** Ursprung `https://green-scan.ch` ausliefert
(`WebViewClient.shouldInterceptRequest`). Deshalb gelten CORS, die
Anmelde-Rueckkehr, Stripe und die CSP aus `_headers` unveraendert — **am
Backend ist nichts zu aendern**. (Die CSP liest die Huelle aus dem
mitgelieferten `_headers`; ohne das liefe die App im Paket ohne
Content-Security-Policy, schwaecher als im Browser, und niemand wuerde es
merken.) **Derselbe Ursprung heisst NICHT dieselben Daten:** eine WebView hat
ihre eigene Ablage, getrennt von Chrome.

**2 · Die eine Regel: fuer den EIGENEN Ursprung nie `null`.** `null` heisst in
einer WebView „hol es aus dem Netz" — und damit waere die App wieder eine
Webseite, die ohne Empfang leer bleibt und im schlimmsten Fall eine Datei aus
dem Netz UEBER die aus dem Paket legt. Was das Paket nicht kennt, bekommt eine
**404 aus dem Paket**. Fremde Urspruenge und `blob:`/`data:` geben `null` — das
soll ins Netz bzw. macht die WebView selbst. Achtung auf die Form: bei
`blob:https://green-scan.ch/uuid` ist das Schema `blob`, nicht `https`.

**Seit v33.59 hat die Regel drei Ränder mehr** (Gruppe a1, alle in `Pfade.java`
und damit vom Prüfstand ausgeführt):
- **Ein Ursprung ist Schema, Wirt UND Port** (`imUrsprung(schema, wirt, port)`):
  nur kein Port oder 443 ist der eigene. Ohne Port bekäme
  `https://green-scan.ch:8443` die App aus dem Paket — unter einem zweiten
  Ursprung mit eigenem Speicher.
- **Ein fremder HAUPTRAHMEN bekommt nie das Netz** (`weiche(…)` → `"nein"`, eine
  leere 403 aus der Hülle), und `onPageStarted` prüft ein zweites Mal
  (`hauptRahmenOk`): ein Formular-POST geht an `shouldOverrideUrlLoading`
  vorbei, und eine fremde Seite im Rahmen der Hülle könnte dann Kamera und
  Standort erfragen. Kamera und Standort gibt die Hülle nur dem eigenen Ursprung.
- **Nach draussen nur `https`, `http`, `mailto:`, `tel:`** (`darfNachDraussen`),
  als VIEW-Intent mit `CATEGORY_BROWSABLE`; `intent:`, `market:`, `file:`,
  `content:` und fremde Schemata wären ein Sprungbrett in eine andere App.

Und das Signier-Passwort geht seit v33.59 nur noch über die Umgebung
(`GS_APK_KS_PASS`, `apksigner --ks-pass env:…`), nie als Argument — `argv` ist
für jedes Konto der Maschine lesbar. Was erst ein echtes Telefon zeigt (die
gängigen Bildquellen liefern `content://`, die Kamera bekommt der Scanner
weiter, `tel:`/`mailto:` werden angenommen), ist nicht geprüft: hier läuft
kein Android.

**3 · Was in der Huelle anders ist, steht in `GS_HUELLE_ANDERS`** — sieben
Eintraege (`sw` · `push` · `update` · `download` · `drucken` · `teilen` ·
`zahlung`; `drucken` seit v33.53, `teilen` seit v33.55 — bis v33.55 hiess es
„noch kein Teilen", seit v33.56 „das Foto wartet nur, solange die App laeuft"),
jeder mit Grund.
**Die Liste ist die Pruefung:** jeder Eintrag braucht eine Durchsetzungsstelle
im Code (kenntlich am Kommentar `GS_HUELLE_ANDERS '<schl>'`) UND steht auf dem
Bildschirm (Einstellungen › Ueber GreenScan); `apk_check` R8 und A5 halten
beide Seiten gegeneinander. Wer etwas in der Huelle abschaltet, traegt es dort
ein — ein stiller Unterschied ist ein Versprechen, das niemand geprueft hat.

**4 · Die Rechnung liegt getrennt vom Rand.** `Pfade.java` hat **keine**
Android-Abhaengigkeit und wird vom Pruefstand uebersetzt und AUSGEFUEHRT;
`AssetServer.java` ist nur der Rand darum. Dieselbe Aufteilung wie
`_shared/ingest_regeln.mjs` und aus demselben Grund: **eine Regel, die man
nicht ausfuehren kann, hat man nicht geprueft** (v33.41). Wer eine Regel
aendert, aendert sie in `Pfade.java` und im Fall — nie im Rand.

> **Und was eine nackte WebView still NICHT tut, ist die eigentliche Arbeit**
> (v33.49). Gemessen mit sieben Linsen ueber den Monolithen: `getUserMedia`,
> `navigator.geolocation` und jedes `<input type="file">` brauchen einen
> Rueckruf am `WebChromeClient`, sonst passiert **nichts** — kein Fehler, kein
> Bild, kein Standort. `navigator.onLine` wird nicht gepflegt (die Huelle
> treibt es aus einem `NetworkCallback`), beim Beenden feuert weder `pagehide`
> noch `beforeunload` (`onPause` ruft `gsHuellePause()`), `window.open` benutzt
> den LAUFENDEN Rahmen wieder (das Zahlungs-Popup haette die App
> ueberschrieben), es gibt keinen Download-Weg (acht Export-Knoepfe, EIN Tor
> am Klick auf `a[download]` — wie v32.33 und v32.16), und
> `navigator.serviceWorker.ready` kommt ohne registrierten Worker **NIE**
> zurueck (fuenf Stellen; `_gsSwReady` ist der eine Leser).
>
> **Und die Suche nach so etwas findet zuerst den eigenen Text UEBER die
> Sache.** VIER Funde im eigenen Pruefstand waren der Parser: der
> Klassenkommentar „Es gibt kein `addJavascriptInterface`", ein Kommentar ueber
> `<use href="datei.svg#id">`, ein Schnitt am Aufruf `imUrsprung(u)`, der das
> `return null` fuer FREMDE Urspruenge mitzaehlte — das genau richtig ist —,
> und zuletzt der CHANGELOG: der v33.49-Eintrag nennt
> `navigator.serviceWorker.ready` im Fliesstext, R9 zaehlte ihn als rohen
> Zugriff, **und CI wurde rot an dem Satz, der erklaert, warum der Pruefstand
> gruen ist.** Dieselbe Klasse wie v32.70 und v33.41, dreimal in EINER
> Scheibe.
>
> **Die Regel daraus, und sie gilt fuer jeden Pruefstand, der Namen ZAEHLT:**
> Kommentare UND `GS_RELEASES` heraus (`ohneChangelog`) — der Changelog
> beschreibt die Sache und enthaelt sie deshalb woertlich. Wer nach einer
> Durchsetzungs-KENNUNG sucht (`apk_check` R8 sucht
> `GS_HUELLE_ANDERS '<schl>'` im Kommentar), braucht beide und liest den rohen
> Text. **Der Unterschied ist: zaehlst du Verwendungen oder suchst du eine
> Markierung?**
>
> **Und der lokale Lauf hat es gefunden, nicht erst CI** — aber erst der
> zweite: der Probelauf VOR dem Bump war gruen, weil es den Changelog-Eintrag
> da noch nicht gab. **Ein Bump kann einen Pruefstand rot machen, ohne dass
> Code sich geaendert hat.** Deshalb laufen die zwei Pflichtlaeufe NACH dem
> Bump, nicht davor.

**5 · Export und Drucken gehen durch EINEN Kanal — ohne Brücke** (seit v33.53).
Eine nackte WebView kann eine Datei aus dem Arbeitsspeicher nicht ablegen, und
`window.print()` tut dort nichts. Wer eine Datei anbietet, ruft
**`gsDateiSpeichern(inhalt, name, typ, opts)`**; wer druckt,
**`gsDrucken(html, titel)`** — beide geben einen Zustand zurück, und eine
Erfolgsmeldung hängt an `_gsDateiAngekommen(r)`, nie an den Aufruf. In der Hülle
geht die Datei per `fetch` in Teilen an `/__huelle/datei/start|teil|fertig`
(Adressen unter dem eigenen Ursprung, die nur die Hülle beantwortet,
`Export.java`); die Hülle zeigt „Speichern unter" bzw. den Druckdialog und
meldet über `gsHuelleDateiErgebnis` zurück. Vier Riegel plus ein Schlüssel aus
der `start`-Antwort, weil `shouldInterceptRequest` JEDE Anfrage sieht — auch
ein `<img src="/__huelle/…">` aus fremder Hand. Ein eigener Anker an einer neuen
Stelle fällt in das Netz (`_gsHuelleNetz`) und wird in `apk_check` als „kam
über das Netz" ROT gemeldet: **die Liste der Exporte in `apk_check` ist die
Prüfung** — wer eine Export- oder Druckstelle baut, trägt sie dort ein.

> **Ein Tor auf `document` sieht keinen Anker, der nirgends hängt** (v33.53).
> Das Tor aus v33.49 hörte auf Klicks an `document`; das Backup klickte einen
> LOSGELÖSTEN Anker, dessen Ereignis `document` nie erreicht — in der App
> passierte nichts, und darunter stand „heruntergeladen". Wer etwas „an der
> einen Stelle, durch die alle müssen" abfängt, prüft, dass wirklich alle dort
> durchkommen. Und der Fall dazu war grün, weil er einen EIGENEN, angehängten
> Anker klickte (Attrappe statt Ware, v33.00).
>
> **Und ein Prüfstand, der die Rechnung nachbaut, prüft die Nachbildung.** Der
> Kanal hat zwei Hälften in zwei Sprachen. `apk_check` verbindet sie mit einem
> ECHTEN Java-Prozess (`scripts/apk/KanalFahrer.java`) und lässt die App unter
> `https://green-scan.ch` mit der CSP aus `_headers` laufen; Node stellt nur
> den Dialog. Eine JavaScript-Kopie des Sammlers hätte eine Seite angenommen,
> die das Telefon abweist — und wäre grün gewesen.
>
> **Und ein Prüfstand, der das Netz nicht kappt, misst auf zwei Maschinen zwei
> Apps** (v33.53). Lokal zweimal grün, in CI K9 rot: der GitHub-Runner HAT Netz,
> diese Umgebung nicht — im Browser-Lauf holte die App dort das Wetter, legte
> Messwerte an, und der Export war 4675 statt 1908 B. Nachgestellt mit einem
> Wetterdienst-Ersatz, dann kappt auch der Browser-Lauf alles ausser dem
> eigenen Prüfserver. Wer einen Prüfstand mit zwei Fahrten baut, gibt beiden
> DIESELBE Netzlage. Und `pruefstaende.sh` zeigt seither bei Rot die rote Zeile
> mit — im ersten CI-Bericht stand nur „kaputt: 1".

## 4e · Ein Foto teilen — `manifest.json` · `sw.js` `teilenAntwort` · `gsTeilenAbholen` (seit v33.55) · Huelle `Geteilt.java` (seit v33.56)

Wer am Teilen-Ziel arbeitet, muss sieben Dinge wissen; die Pruefstaende sind
`offline_check` 25–41 (PWA) und `apk_check` G1–G9, R17/R18, B5, T0–T13 (Huelle).

1. **Der Weg.** Android schickt einen multipart-POST an `/teilen` (Feld
   `bild`). Der Worker nimmt ihn VOR „nur GET" an (`respondWith` synchron),
   legt das erste Foto unter EINEM Schluessel in den Cache `gs-geteilt`
   (`X-Zeit`, `X-Anzahl`, `X-Nonce`) und leitet mit **303** auf
   `/#teilen=<grund>` — der Grund im ANKER, weil jede Abfrage-Adresse eine
   weitere Kopie der Seite im Shell-Cache waere. Ohne Worker faengt `_redirects`
   den POST ab (`/teilen → /?teilen=ohne-sw 303`), und die Seite sagt warum.
2. **Gescannt wird nie von selbst.** Die Seite liest den Grund beim PARSEN,
   raeumt die Adresse auf und zeigt eine VORSCHAU; erst „Dieses Foto
   bestimmen" ruft `gsScanDatei` — derselbe Weg wie die Galerie. Ein Scan
   kostet Kontingent, und das Foto hat die Person in GreenScan noch nicht
   gesehen.
3. **Eine Entscheidung trifft nur die Person.** Schliesst die APP die
   Vorschau (jedes `switchTab` raeumt dynamische Dialoge ab), kommt sie wieder,
   solange das Foto im Cache liegt; ein Tipp daneben schliesst nichts. Steht
   der Anmeldebildschirm, WARTET die Abholung (in Versuchen gezaehlt).
4. **Das Foto bleibt, bis ein Ergebnis dasteht** (`showScanResult` →
   `_gsTeilenScanFertig`) — ohne Empfang sagt „Bestimmen" das, statt das Foto
   in einen Scan zu geben, der nur scheitern kann. „Verwerfen", Zurueck,
   Escape und Abmelden raeumen sofort.
5. **Ein Foto gehoert genau EINER Navigation.** Der Worker gibt ihm einen
   Einmal-Schluessel mit (im Anker, je Tab in `sessionStorage`); ein Eintrag
   ohne passenden Schluessel wird verworfen, nie angeboten. Grund: `Origin`
   und `Referer` kann eine fremde Seite abschalten (gemessen: `no-referrer`
   ergibt `Origin: null`, und `Sec-Fetch-Site` sieht ein Worker nicht).
6. **Nichts geht verloren, weil etwas anderes laeuft.** `activate` laesst
   `gs-geteilt` stehen, `_gsAppRuhig` meldet `teilen`, solange ein Foto wartet
   (nur dann — ein Satz verliert nichts beim Neuladen), und beim Zeigen beginnt
   die Frist (10 min) neu. „Bestimmen" hat keinen Fokus und nimmt erst nach
   `GS_TEILEN_ANTIPP_MS` (700 ms) an — wer in der ANDEREN App gerade tippt,
   loest mit demselben Finger keinen Scan aus. Und ein Bild, dessen Kopf mehr
   als `GS_GETEILT_PIXEL_MAX` (200 Megapixel) nennt, wird abgelehnt, bevor es
   jemand entpackt (`_gsBildMasse`; ein unlesbarer Kopf ist kein Nein).
7. **In der Android-Huelle derselbe Weg, eine andere Ablage** (seit v33.56).
   Android schickt `ACTION_SEND`/`SEND_MULTIPLE` (dieselben vier Typen wie
   `share_target`); die Huelle prueft die Quelle (nur `content://`, nie die
   eigene App), kopiert auf einem Faden mit Deckel in EIN Fach im
   Arbeitsspeicher (`Geteilt.annehmen`, Typ an den Bytes) und stoesst die
   Seite mit `gsHuelleGeteilt()` an — ein fester Text. Die Seite holt selbst:
   `GET /__huelle/geteilt/holen` (verbraucht nichts) und
   `…/quittieren?n=<nummer>` (leert nur das gezeigte Foto), Kopfzeile
   `X-GS-Huelle: geteilt` — ein eigener Wert, nicht der des Export-Kanals.
   `_gsTeilenEintrag`/`_gsTeilenLoeschen` sind damit dieselben zwei Schritte
   wie in der PWA, alles darueber laeuft unveraendert. Was es dort nicht gibt:
   Grund in der Adresse, Einmal-Schluessel, Frist in der Seite — die Frist
   haelt das Fach an einer monotonen Uhr. Und das Fach lebt im Prozess:
   beendet Android ihn, ist das Foto weg (`GS_HUELLE_ANDERS 'teilen'`).
   Drei Regeln aus der gegnerischen Pruefung: die **Nummer vergibt der Rand
   auf dem UI-Faden** (`fach.kommt` vor dem Faden — sonst entschiede die
   Reihenfolge der Faeden, welches Foto „neuer" ist); die Seite wird beim
   **START** der Kopie angestossen (sonst bliebe eine haengende Kopie in einer
   laufenden App still), und ein Strom, der nicht endet, wird nach
   `KOMMT_MAX_MS` **geschlossen** (sonst belegten zwei haengende Anbieter
   beide Plaetze bis zum Ende des Prozesses).
   **Seit v33.59 gilt die Quellen-Regel für JEDE Antwort einer fremden App**,
   nicht nur für das Teilen: die Dateiauswahl (`GET_CONTENT`) und „Speichern
   unter" (`CREATE_DOCUMENT`) sind ebenfalls implizite Intents, ihre Antwort
   kommt von irgendeiner App. Wer einen neuen `startActivityForResult` baut,
   schickt das Ergebnis durch `Geteilt.quelleOk` bzw. `Geteilt.auswahl` (eine
   Liste). Alte Apps, die `file://` liefern, werden damit abgewiesen — ob die
   gängigen Bildquellen alle `content://` liefern, zeigt erst ein Telefon.
   Offen aus der Gegenprüfung: alle haengenden Stroeme teilen EINEN
   Waechter-Faden — haengt `close()` bei einem Anbieter, werden die uebrigen
   nicht mehr nach `KOMMT_MAX_MS` geschlossen.

> **Ein Ursprungs-Riegel, den die Gegenseite abschalten kann, ist keiner**
> (v33.55). Der erste Entwurf wies POSTs mit fremdem `Origin` ab und liess
> `null` durch — ein Teilen aus einer anderen App kommt so an. Gemessen in
> Chromium: eine fremde Seite mit `<meta name="referrer" content="no-referrer">`
> schickt ebenfalls `null`. Der Riegel blieb (er kostet nichts), aber der
> Schutz liegt woanders: kein Scan ohne Antippen, ein Satz, der sagt, woher
> das Foto kam, und der Einmal-Schluessel. **Wer einen Riegel baut, misst
> zuerst, ob die Gegenseite ihn umgehen kann.**
>
> **In der Huelle bleibt die Seite ueber mehrere Teilen hinweg geladen — also
> braucht jedes Foto eine Nummer** (v33.56). In der PWA ist jedes Teilen eine
> Navigation, ein neues Foto ersetzt die ganze Seite. In der Huelle kommt es
> per `onNewIntent` in eine LAUFENDE Seite: ohne Nummer haette das Ende eines
> Scans (`_gsTeilenScanFertig`) ein neueres Foto mitgeraeumt, das gerade erst
> angekommen ist. Jetzt traegt `holen` die Nummer (`X-Nummer`), `quittieren`
> nimmt sie, und ein `holen` mit der Nummer, die schon gezeigt wird, baut
> nichts neu (sonst flackert die Vorschau, und die Antipp-Sperre beginnt von
> vorn). **Wer einen Ablauf aus der PWA in die Huelle traegt, fragt, welche
> Annahme die Navigation still erfuellt hat.**
>
> **Ein Kopf, der sich nicht lesen laesst, ist kein Nein — aber der Leser muss
> so viel lesen wie der Dekoder** (v33.56). Der Bildpunkt-Deckel las beim GIF
> nur den logischen Bildschirm; Chromium vergroessert die Flaeche auf den
> ersten Bildrahmen (auch bei 0×0). Und beim JPEG gab er beim ersten Fremdbyte
> zwischen zwei Segmenten auf — libjpeg ueberspringt es mit einer Warnung und
> dekodiert die volle Groesse. Beide Bomben kamen damit durch, gemessen von
> der gegnerischen Pruefung im Chromium dieses Repos. **Wer eine Angabe aus
> einem Dateikopf als Schutz nimmt, liest sie so nachsichtig wie der Dekoder,
> der danach kommt** — sonst ist „unlesbar" der Weg vorbei.
>
> **Und ein Zustand, der den Grund traegt, braucht eine EIGENE Frist.** Der
> erste Entwurf des Fachs liess `seit` stehen, wenn ein abgelaufenes Foto zu
> `fehler`/`weg` wurde — damit lag der Grund schon bei seiner Entstehung
> hinter seiner Frist, und das naechste `holen` machte daraus `nichts`, bevor
> die Seite „nicht mehr da" sagen konnte. Gefunden beim Bau des Fahrers, und
> der erste Fall dazu haette den Fehler NICHT gesehen (er wartete die Frist
> ab); `Z:weg_bleibt` fragt sofort ein zweites Mal.
>
> **Und was die App selbst schliesst, hat die Person nicht entschieden.** Die
> erste Fassung loeschte das Foto in der Aufraeum-Funktion des Dialogs —
> und die laeuft auch, wenn `switchTab` alle Dialoge abraeumt (die
> Tab-Wiederherstellung nach einem Update tut das 900 ms nach dem Start).
> Ein Foto, das niemand verworfen hat, waere still verschwunden. Wer eine
> Aufraeum-Funktion an eine Folge haengt (Loeschen, Senden, Bezahlen), fragt,
> WER sie ausgeloest hat.

## 4b · KI-Planer — der Ablauf steht in `docs/PLANER-V4.md`, das Prüfwerk in `docs/PLANER-V3.md`

**Seit v33.136 plant der Code, die KI verfeinert nur.** `gsP4Wunsch` versteht den Freitext, `gsP4Plan` rechnet einen ganzen Plan
(Auswahl, Mengen, Lage, Vor- und Nachkultur), `_gsP4KiEinarbeiten` nimmt aus der Antwort der KI nur Namen, Sorten und Texte — jeder
Name durch dieselbe Sperre `_gsP4Sperre`. Fällt die KI aus, steht der Plan trotzdem da. Drei Regeln:

- **Eine Zahl aus der KI-Antwort (Masse, Menge, Termin) liest niemand.** Wer dem Auftrag ein Feld hinzufügt, sagt, wer es prüft.
- **`rechenkern: 4` ist eine Behauptung, bis `_gsP4Sauber` sie nachgerechnet hat** — ein gespeicherter Plan ist Fremdeingabe.
- **Was der Planer nicht versteht oder nicht erfüllt, sagt er** (`W.offen`, `wish_check`, `adjusted`), mit Grund. Ein Wunsch, der still
  verschwindet, ist der Fehler, wegen dem V4 gebaut wurde.

Die Simulation (`gsSimOeffnen`) zeigt den Plan, keine Kulisse: Lage, Termine und Höhen kommen aus dem Plan, der Schatten aus dem
Sonnenstand. Fälle: `planer_check` „V4 · …“. Das lebende Modell in „Mein Garten“, das Garten-Gedächtnis und die Sensoren:
`docs/GARTEN-3D.md` (G1–G7). Boden, Wasser, Klima, Nachbarn, Animationen und die Sichten Überblick, Umsetzen, Jahr:
`docs/VORAUSSICHT.md` — eine Rechnung (`gsWelt`), und eine Animation trägt nie eine Zahl. **Was die App nicht weiss, heisst dort „geschätzt“ oder „angenommen“ — nie anders.**

> **Ein Schwerpunkt ist ein Vorsatz, kein Ergebnis** (Planer-Ausbau, 23.12.2026). „Wenig giessen“ sollte Wasser sparen; nachgerechnet brauchte
> der Plan auf 5 × 4 m 1'885 statt 1'910 Liter und auf 3 × 2 m mehr als vorher. Der Vergleich benennt einen Weg darum nach der Messung. Wer der
> Person eine Wirkung zusagt, misst sie an demselben Beet, sonst steht der Name der Einstellung als Behauptung da.
>
> **Eine schlichte Fassung hilft nur, wenn sie auch benutzt wird.** Für Kulturen bis 12 Stück zeichnete die Simulation immer die feine Pflanze:
> fünf Majoran waren 345'600 Dreiecke, der ganze Garten 2,17 Millionen. Jetzt gilt fein nur nahe am Blickpunkt: 0,80 Millionen, von weitem
> gleich im Bild. Erst zählen, welches Teil die Last trägt, dann vereinfachen: das Ausdünnen der Blätter allein änderte nichts.
>
> **Eine Nummer ist kein Platz.** Zwei Kulturen nebeneinander trugen dieselbe Platznummer; die frühere wurde beim Pflanzen der späteren
> „abgeräumt“, und die spätere bekam ihren Stickstoff. Gleicher Platz heisst überlappende Fläche (`_gsGleicherPlatz`).

> **Eine Aufräum-Funktion, die zeitversetzt läuft, räumt das Falsche weg** (v33.136). `gsDispose3DScenes` läuft nach dem Schliessen
> des letzten Fensters mit Verzögerung; die Simulation, die inzwischen aufgegangen war, verlor damit ihren Zustand und blieb als totes Bild
> stehen. Wer etwas mit eigener Lebensdauer baut, räumt es über sein EIGENES Schliessen (`gsRegisterOverlay(el, aufraeumen)`), nicht über
> eine Sammelliste.

> **Eine Verneinung, die nur das erste Wort trifft, macht aus einem Verbot einen Wunsch** (v33.136, zweite Prüfung). „Allergie gegen
> Tomaten, Sellerie, Erdbeeren“ sperrte die Tomate und pflanzte die zwei anderen; „weder“, „kei“, „Tomatenallergie“ und „keine
> Kreuzblütler“ kannte der Leser nicht. Der Prüfstand hatte nur Sätze mit EINEM Namen hinter dem Nein. Wer Freitext liest, prüft Listen,
> Mundart, zusammengesetzte Wörter und Gruppennamen — und sagt, was er nicht verstanden hat, im ERGEBNIS, nicht nur beim Tippen.
>
> **Eine Zusage gilt für alles, was ins Beet kommt, nicht für das, was zuerst hineinkommt** (v33.136). „Sicher für Hund und Katze“ sah nur
> die Hauptkulturen; Zwiebel und Knoblauch als Nachkultur standen darunter.
>
> **Zwei Funktionen mit demselben Namen: die spätere gewinnt, und nichts meldet es** (v33.136). Vor einer neuen Funktion im Monolithen
> `grep -n "function <name>"`.

Für das Prüfwerk und seine Regeln: `docs/PLANER-V3.md`. Dort steht, was V3
sein soll, in fuenf Stufen — und die eine Regel, die ueber den Planer
hinausgeht:

> **Was der Code ausrechnen kann, entscheidet nie die KI allein.**

Die Trennlinie in Kurzform: Aussaatfenster, Standdauer, Frost, Platzbedarf,
Kollisionen, Wasserbilanz, Arbeitslast, Ernteverteilung, Saatgut und
Fruchtfolge **rechnen** (Code, offline pruefbar). Sortenwahl, Gestaltung,
Tipps und Klimazonen-Einschaetzung **raet** die KI. Wo beide sich
widersprechen, gewinnt die Rechnung — und die Anzeige sagt, dass korrigiert
wurde.

Seit v31.75 gibt es dafuer ein Pruefwerk (`_gsPlanPruefwerk`, ruft
`_gsPlanBelegung` · `_gsPlanLuecken` · `_gsPlanAussaat` · `_gsPlanDichte` ·
`_gsPlanSaatgut` · `_gsPlanWasser` · `_gsPlanErnteMonate`). Jede Regel hat
**drei** Zustaende: erfuellt · verletzt · **nicht pruefbar** (Ergebnis `null`,
mit Grund in der Anzeige). Nie `{}` oder `0` fuer „keine Daten" — das laese
sich als „alles in Ordnung" lesen.

Zwei Fallen aus dem Bau von v31.75, damit sie niemand neu findet:

- **Eine Pruefung, die die richtigen Faelle meldet, ist wertlos.** R1 verglich
  `sow_date` mit `sow_months` und meldete die Tomate: Referenz „Mär/Apr"
  (Vorkultur), Plan „20. Mai" (Auspflanzen) — beides richtig. Ein Monat
  Toleranz, im Code begruendet. Wer eine neue Regel baut, laesst sie einmal
  gegen einen **guten** Plan laufen, nicht nur gegen einen schlechten.
- **Farben aus der KI-Antwort haben keinen garantierten Kontrast.** Weiss auf
  `#43a047` sind 3,3:1. `_gsAufFarbe(hex)` rechnet die relative Leuchtdichte
  und waehlt Schwarz oder Weiss — fuer jede Stelle, an der Text auf einer
  Farbe aus einer Antwort steht.

> **Eine Prozent-Schwelle ist in einem kleinen Garten keine Schwelle, und ein Gewinn hat einen Preis** (24.12.2026). „Andere Wege“ bot auf
> 0,8 × 1,2 m „Mehr Ernte +0 kg“ an (8 % von fast nichts) und auf 1'600 m Höhe „Weniger Arbeit“ für 40 % der Ernte. Jeder Titel war für sich
> gemessen und richtig. Seither gilt zusätzlich ein absoluter Mindestgewinn, und die Verluste zusammen dürfen den Gewinn nicht übersteigen.
> **Wer eine Empfehlung an EINEM Mass festmacht, zeigt oder begrenzt, was sie an den anderen kostet.**
>
> **Zwölf Gärten statt einem:** alle Fälle fuhren 5 × 4 m und 3 × 2 m in voller Sonne. Erst 1 × 8 m, 9 × 1,2 m, 14 × 9 m und ein Garten im
> Schatten zeigten 21 von 25 Kulturen unter 24 px, 2,6 Mio. Dreiecke und „von 14 möglichen Sonnenstunden“ im Schatten. Und eine neue Grenze
> bricht eine alte: weil die Kamera vor hohen Pflanzen jetzt weiter weg steht, blieb die Tomate über der festen 2,8-m-Schwelle und damit grob.

## 4f · Zehn Regeln aus dem Audit vom 11.11.2026 (v33.72)

Pruefstaende: `statik_check` (S0–S9), `datum_check` (T0–T7), `robust_check`
(„Zweite Sitzung", „Kaputter Speicher", „Rechtstexte vor der Anmeldung",
„Web-Root"), `sync_check` (Garten-Pull), `contrast_check` (Durchgang 3),
`nutzersicht_check` (E17–E21), `apk_check` (B7, R22).

> **v33.72 — zehn Regeln aus einem Durchgang mit 18 Agenten in drei Laeufen**
> (das Protokoll: `docs/AUDIT-2026-11-11.md`, 70 Funde, jeder gegengeprueft).
>
> **1 · Ein Pull frischt auch den ARBEITSSPEICHER auf.** Der Login-Pull schrieb
> `gardens`/`plantings` nur in den Geraetespeicher; `renderGarden()` am Ende des
> Pulls rief `initDefaultGarden()`, sah eine leere Variable, legte „Mein Garten"
> an und speicherte ihn UEBER das Geholte — auf jedem frischen Geraet, auch in
> der Android-App. Fuer Pflanzen stand die Zuweisung seit v28.22 da, fuer Gaerten
> nie. Wer einen Pull-Zweig baut, schreibt Speicher UND Variable in EINEM Schritt —
> seit dem Merge mit v33.59 ueber `_gsListeEinspielen` (§3.3; dort auch gesiebt),
> nie mit einer eigenen Zuweisung (`gardens = d.gardens` meldet der Klassenwaechter
> in `sicherheit_check` 98_schluss_e). `sync_check` stellt dafuer ein LEERES Geraet
> her (die Beispieldaten hatten den Fehler verdeckt).
>
> **2 · Eine Aufbereitung im Arbeitsspeicher haengt nie an einem Schalter im
> Geraetespeicher.** Die Artenliste wird bei jedem Start frisch gebaut; zwei
> Aufbereitungen setzten nach dem ersten Lauf `gs_…_filled` und stiegen danach
> aus. Erste Sitzung 160 generische Symbole, jede spaetere 1'971. **Jeder
> Pruefstand beginnt mit leerem Speicher und misst die erste Sitzung** —
> `robust_check` „Zweite Sitzung" laedt zweimal im selben Speicher. Eine
> Einmal-Migration aendert etwas GESPEICHERTES; alles andere laeuft immer.
>
> **3 · Was beim PARSEN gelesen wird, wird formsicher gelesen.** Ein
> `JSON.parse(stored)` auf oberster Ebene ohne Halt beendet das ganze Skript:
> der Ladebildschirm bleibt stehen. Wer eine Liste braucht, ruft
> `_gsListeLesen(key)` (bzw. `_gsListeLesen(key, true)` fuer Zeichenketten), wer
> ein Objekt braucht `_gsObjektLesen(key)`; `safeGetItem(key, vorgabe)` haelt
> seit v33.72 die FORM der Vorgabe. `JSON.parse(x || '[]')` faengt weder `null`
> noch `{}`. Die Integritaetspruefung laeuft VOR dem Hauptskript.
>
> **4 · `var(--x, rueckfall)` mit einem Namen, den niemand definiert, ist eine
> feste Farbe.** `color:var(--fg,#1a1a1a)` machte den zentralen Rueckfrage-Dialog
> im Dunkelmodus unlesbar (1,06:1) — 49 Aufrufstellen, nie vermessen, weil er
> Parameter braucht. `statik_check` S6 haelt jede benutzte Variable gegen ihre
> Definition; `contrast_check` stellt Dialoge mit Parametern von Hand und oeffnet
> jeden, der sich selbst an den `<body>` haengt (Durchgang 3).
>
> **5 · Ein Pruefstand, der nie rot werden kann, ist ein Bericht — und das muss
> dastehen.** `contrast_check`, `render_check` und `field_check` endeten IMMER
> mit 0; „N unter AA" haette die Suite als gruen gemeldet. Alle drei urteilen
> jetzt (`field_check` mit einer Liste `BEWUSST`: ein gepruefter Verdacht
> bekommt dort seinen Grund). Nur `perf_check` ist bewusst ein Bericht — und
> so steht es in seinem Kopf. *(Berichtigt 24.11.2026: das beschreibt den Stand, als
> diese Scheibe begann. Auf `main` urteilte `contrast_check` schon seit v33.59,
> `render_check` und `field_check` seit v33.65 — beide Seiten hatten es parallel gebaut.
> Und ein Tor braucht eine lesbare rote Zeile: `pruefstaende.sh` zeigt in der CI nur das
> Ende eines Berichts und bei Rot die Zeilen mit `!!`; jede Zeile, die einen Befund
> NENNT, traegt deshalb `!!` vorn — sonst steht dort „rot“ und „siehe oben“, und „oben“
> ist nicht im Log.)*
>
> **6 · Alle Pruefstaende laufen in UTC, die Nutzer nicht.** Ein
> `toISOString().slice(0, 10)` ist in der Schweiz nachts der Vortag, und in UTC
> sieht man es nie. Lokal gemeint: `_gsDayKey()` / `_gsKalTag(d)`. Bewusst UTC
> (Quiz-Tag, Dateinamen): dann den Deckel in `datum_check` T0 mit Grund erhoehen.
>
> **7 · `calc()` braucht Leerraum um + und −, sonst gibt es die Deklaration
> nicht.** `height:calc(var(--st)+var(--top-h))` ist ungueltig; mit `var()` darin
> faellt die Eigenschaft erst beim Berechnen weg, ohne Meldung. Sieben Stellen,
> seit jeher: die Kopfleiste war 39 statt 56 px hoch, die Bottom-Sheets hatten
> keinen Fuss — und der Knopf „Rezept hinzufuegen" stand 10'499 px unter dem
> Bildschirm (`bottom:auto`). Eigene Rezepte liessen sich nie anlegen, und
> **ein Bedienelement, das nie jemand gesehen hat, meldet niemand als Fehler.**
> `statik_check` S8 haelt jeden Ausdruck gegen die Regel (und die Regel gegen
> acht gueltige und sechs ungueltige Formen).
>
> **8 · Was auf dem Anmeldebildschirm gebraucht wird, darf nicht in `#app`
> wohnen.** `#app` ist ohne Anmeldung `display:none!important`, und
> `#gs-onboarding` liegt auf z-index 9999999. Die zwei Links „Datenschutz-
> erklaerung & Nutzungsbedingungen" im Registrierformular oeffneten ein Fenster,
> das `.open` trug, das Scrollen sperrte und NICHT ZU SEHEN war. Wer von dort
> etwas oeffnet, fragt `_gsAnmeldungSteht()` und haengt das Fenster an den
> `<body>` (Vorbild `openLegalModal`). Dahinter lag ein Strukturfehler:
> `<div id="app">` wurde nie geschlossen (`statik_check` S9).
>
> **9 · Eine Kalenderwoche ist die ISO-Woche: `gsIsoKW()`.** Zwei Rechnungen
> zaehlten Sieben-Tage-Bloecke ab dem 1. Januar — richtig nur in Jahren, die an
> einem Montag beginnen. 2026 lag die Woche von Montag bis Mittwoch um eins
> zurueck (Startseite und Planer-Kalender). Und wer die Fakten einer Woche
> braucht, ruft `_gsWochenFakten(kw)` — ein Rueckfall fuer alle Anzeigen
> (`datum_check` T7).
>
> **10 · Eine Versionsnummer gehoert dem, der sie auf `main` hat — und ein
> Audit misst den Stand, den er liest.** Diese Scheibe hiess v33.57, bis
> `git fetch origin main` zeigte, dass `main` v33.57 UND v33.58 inzwischen
> vergeben hatte: 121 Nennungen umnummeriert, 28 Konfliktstellen aufgeloest.
> Und der zweite Agenten-Lauf pruefte den Stand VOR dem Nachziehen: drei seiner
> Funde hatte `main` schon behoben (Rezept-Verknuepfung, doppelte Rezept-ids,
> die Zutaten-Karte), bei einem vierten drei von vier Stellen. **Vor jedem
> Arbeitsschritt `git fetch origin main`; vor dem Bump die Nummer gegen `main`
> halten; und einen Fund gegen den Stand nachmessen, in den er einfliesst.**
>
> Und zum Werkzeug selbst: **acht lose Agenten rissen zweimal am Nutzungslimit,
> bevor einer berichtet hatte.** Ein Workflow mit Zwischenspeicher je Agent
> ueberlebt das; und jeder Auditor schreibt seine Funde ZUERST in eine Datei.

## 4g · Das Atelier: Pflanze und Pilz von innen (seit v33.170) — Bauplan `docs/ATELIER.md`, Belege `docs/ATELIER-QUELLEN.md`

Fernando, 25.12.2026: Blattformen, Stiele, Kronen, Rinde und Wurzel in 3D, „so tief hinein bis man sieht wie sie Sauerstoff transportiert und Photosynthese betreibt“, und dasselbe bei den Pilzen. Fünfzehn
Ansichten in zwei Reihen: Baum → Stamm → Leitungsbahnen, Blatt → Blattquerschnitt → Zelle → Chloroplast → Thylakoid, Blüte, Wurzel → Wurzelspitze → Mykorrhiza; Pilz → Lamelle, Myzel. Dazu sechs Reisen.
Alles ist gerechnet (Three.js r128, kein Bild, kein Modell von aussen) und wird erst beim Öffnen geladen.

**Was man wissen muss, bevor man etwas ändert:**

1. **Der Ordner IST die Version.** `/assets/*` gilt ein Jahr als unverändert. Wer eine Datei unter `assets/atelier/1/` ändert, legt `assets/atelier/2/` an und zieht `GS_ATELIER_ORT`, die Teaser-Bilder und die
   Prüfsumme in `robust_check` nach.
2. **Jeder Satz hat eine Quelle oder steht nicht da — und das Modell ist auch ein Satz.** 641 Sachaussagen in allen fünfzehn Ansichten und sechs Reisen wurden einzeln geprüft; 44 waren ungenau, falsch oder nicht belegt,
   darunter „die einzigen Zellen der Oberhaut mit Blattgrün“ und „mehrere hundert Liter am Tag“. Vier Stellen zeigten im BILD etwas anderes als die Belege, während der Text daneben stimmte: ein dunkler Kern bei Buche
   und Birke, ein Tüpfel mit zwei Gewölben. Das sieht nur, wer die Quelle neben das Bild hält; gemessen wird es seither am Bild (AT58, AT59). Nichts über Essbarkeit, Gift oder Heilwirkung, auch nicht verneint; beim Pilz sagt der Kern, dass ein Modell keine Bestimmung ersetzt.
3. **Ein Schalter, der das Bild nicht ändert, ist keiner.** „Folge den Sporen“ dämpfte alles andere, und trotzdem sah man nichts: Die Sporen waren so blass wie der Wald. Seither dunkelt der Kern die Bühne ab
   (`Z.folgeIst`), und der Stoff wird grösser und heller (`betone`). Der Prüfstand vergleicht jeden Stoff mit einem gleich alten Bild ohne ihn UND mit jedem anderen Stoff.
4. **Zwei Bilder zur selben Zeit sind nicht gleich,** wenn ihre Teilchen verschieden viele Bilder alt sind. Der erste Vergleich mass die Bewegung und war immer grün.
5. **Ein Funkloch ist keine Eigenschaft einer Ansicht.** Eine misslungene Datei hiess für den Rest der Sitzung „folgt bald“. Gemerkt wird nur, was ankam und leer war.
6. **„Zurück“ geht Stufe um Stufe hinaus** (Menü, Reise, Teil, Ansicht darüber) und braucht dafür gleich viele Einträge im Verlauf: Chrome überspringt Einträge ohne Antippen. `el._gsStufen` / `el._gsStufe`
   sind der Vertrag zwischen Fenster und `_gsZurueckSchichten`; ein weiteres Fenster mit Stufen nimmt dieselben zwei.
7. **Beim Schliessen bleibt nichts zurück:** WebGL-Kontext, Zuhörer, Zeitgeber, DOM. Der Fall öffnet und schliesst zehnmal und zählt.
8. **Eine Röhre hat eine Vorderseite.** `H.rohr` wickelte nach innen; von aussen sah man durch die Wand hindurch die Rückseite. Gemessen wird die Richtung der Flächen gegen die Normalen.
9. **Ein Stoff trägt die Farbe seines Knopfs, und man sieht ihn wirklich.** Three.js rechnet Licht linear: Ein `#rrggbb` ohne `convertSRGBToLinear()` wird blass, und der Zucker sah aus wie die Zellkerne. Gezählt werden
   Bildpunkte, die nur diesem Stoff gehören UND seinen Farbton tragen, in sieben Augenblicken. Die erste Schwelle war so mild, dass sie die ATP-Synthase durchliess, die auf dem Telefon meist ausserhalb des Bildes lag.
10. **Ein Druck auf „Zurück“ geht nicht verloren, und ein Escape nimmt eine Schicht.** Mitten im Flug verschluckte der Kern den Druck; jetzt führt er ihn nach der Landung aus. Und in der ganzen App schloss ein Escape zwei
    Schichten: die Rückfrage und das Fenster darunter (so war es schon vorher). Wer eine Taste verarbeitet, ruft `preventDefault()`; der globale Zuhörer fragt `e.defaultPrevented`.
11. **Ein gescheiterter Ladeversuch darf nichts liegen lassen.** Kam `three.min.js` einmal nicht an, blieb das tote `<script>` im Dokument, und jeder spätere Versuch (auch Planer und Zwilling) wartete darauf bis zum Neuladen.
12. **Flüssig ist, was beim Hineingehen nichts mehr zu tun hat.** Auf einem viermal langsameren Prozessor stand das Bild beim Lesen bis 1,7 s still und unter der Blende bis 1,4 s: Oberflächen rechnen, bauen, Programme
    übersetzen, alles in einem Bild. Jetzt arbeitet der Kern im Leerlauf in Schritten von rund 2 ms vor. Gemessen wird nicht die Zeit, sondern ob beim Ankommen noch ein Programm, eine Textur oder eine Form dazukommt
    (AT60). Die Falle: Ein Programm gilt nur für eine bestimmte Zahl Lichter; `pilz` und `lamelle` bringen eigene mit, und alles Vorbereitete war für die falsche Zahl.
13. **Ein Vollbild liegt unter jeder Meldung.** Die erste Fassung lag auf Ebene 99990 und verdeckte jeden Hinweis der App, auch Warnungen. Jetzt 8900: Meldungen und Rückfragen (ab 9000) stehen davor. Vier Bänder am Rand
    (Verbindung, Zahlung, Update, Battle) bleiben stehen und lägen auf „Zurück“; sie warten darunter, solange das Atelier offen ist (`html.gs-atelier-da`). Ein neues Band dieser Art meldet AT61.
14. **Weniger Bewegung heisst: Das Bild ruht.** „Langsamer“ ist noch Bewegung. Die Uhr der Ansicht steht, und nach jeder Änderung rechnet der Kern vier Sekunden auf einmal, damit nichts auf halbem Weg stehen bleibt (`Z.setze`).
    Gemessen an allen fünfzehn Ansichten: zwei Bilder zu verschiedenen Zeiten sind gleich, und jeder Stoff und Regler ändert sie trotzdem (AT36).
15. **Was nach einem Warten aufgeht, fragt vorher, ob es noch gewollt ist:** dieselbe Person, derselbe Tab, derselbe Versuch, nichts anderes offen (`gsAtelierOeffnen`). Im Kern gilt dasselbe: Wer während des Ladens das Suchspiel
    begann, wurde in den Stamm mitgenommen und dort nach der Krone gefragt; und die offene Liste nannte noch die Teile der alten Ansicht (AT63). **Der letzte Wunsch gilt.**
16. **Eine Bildrate ist keine Last.** Im Stromsparmodus zeigt ein iPhone 30 Bilder statt 60, auch wenn jedes längst fertig ist. Der Regler hielt das für Überlastung und machte das Bild in zwanzig Sekunden unscharf, bis ganz unten,
    und nichts half. Jetzt misst er zuerst, was EIN Bild kostet (`bildkosten`: zeichnen und warten, bis die Grafik fertig ist), und wird nur gröber, wenn das zu viel ist (AT62). Gefunden hat es eine gegnerische Prüfung durch ein zweites Modell.
    Und die Messung kostet selbst ein Bild: Ganz unten, wo nichts mehr gröber werden kann, misst er nur noch alle 30 Sekunden. Die erste Fassung mass dort alle drei Sekunden weiter, ein Ruck im Takt, ausgerechnet auf schwachen Telefonen.
17. **Ein Kasten mit fester Höhe, der innen rollt, schneidet ab, ohne dass es jemand sieht.** Das Blatt unten durfte halb so hoch sein wie der Schirm; was nicht passte, rollte ohne Zeichen weg. Auf Telefonen von 601 bis
    rund 680 px Höhe fehlte so „Gesammelte Pilze gehören in die Pilzkontrolle“, und auf 360 × 640 waren 231 von 380 gemessenen Karten um eine bis zwei Zeilen kürzer. Der Prüfstand war grün: AT35 hiess „kein Text
    abgeschnitten“ und mass nur die Breite, AT20 mass den Hinweis auf EINEM Schirm. Gefunden hat es die Koordination vor dem Merge. Jetzt wächst das geschlossene Blatt mit seinem Text, der Hinweis wohnt in der Fusszeile
    neben „Mehr dazu“, und AT68 misst jede Karte auf elf Schirmen in fünf Sprachen, den Hinweis Zeile für Zeile mit dem Finger. **Ein Fall trägt den Namen dessen, was er misst.**
18. **„In der CI nur langsam“ ist ein Telefon, das jemand hat.** Der erste Lauf in der CI machte acht Fälle rot, die hier grün waren. Fünf davon warteten feste Zeiten: In 400 ms zeigte die Software-Grafik dort kein einziges Bild. Einer las die
    Kosten eines Bildes mit der echten Uhr und mass den Rechner. Einer nahm den Offline-Schalter von Playwright, der dort den Service Worker nicht trennt. Und einer rief drei Meldungen und mass dreimal die erste. Aber dahinter lagen drei
    echte Schwächen: Ohne Grafikchip lief alles in Zeitlupe (die Uhr war auf 0,05 s je Bild gedeckelt), die passende Stufe kam erst nach zwanzig Sekunden, und eine Meldung der App musste warten, bis ein Bild fertig war. Jetzt misst der Kern
    gleich nach dem Öffnen, fliegt in echter Zeit und lässt zwischen zwei teuren Bildern Luft (AT69).
19. **Unscharf nur, wenn es hilft.** Eine einzelne Messung machte das Bild gröber, auch wenn das Telefon gerade wegen etwas anderem stockte. Und wo das Rechnen bremst und nicht die Fläche, ging die Auflösung bis ganz unten, ohne etwas zu bringen. Jetzt
    müssen zwei Messungen dasselbe sagen, und bringt die kleinere Fläche nichts, kommt die Schärfe zurück (AT62, mit gestellter Uhr).
20. **Wer etwas neu baut, lässt es vor dem Push von jemandem angreifen, der es nicht gebaut hat.** Alle Fälle waren grün, zweimal unter Last. Die Gegenlese fand trotzdem vier Stellen im neuen Kern, eine davon ernst: Die Pause zwischen zwei teuren
    Bildern hielt sich selbst am Leben, bis zu einer Minute lang (`bremse`). Dazu eine Stufe zu viel Unschärfe, eine Landung, die nach drei teuren Bildern die halbe Fahrt übersprang (AT70), und grosse Schrift auf kleinen Schirmen, bei der neben dem
    Hinweis 0 px Text blieben (AT68). Eine meiner Zutaten dagegen machte keine Gegenprobe rot: Sie kam wieder heraus.
21. **Eine Sperre gilt dem Vorgang, nicht einer Zeitspanne.** Nach jedem Drehen schluckte der Kern 350 ms lang jeden Tipp auf einen Punkt. Gemeint war der eine Klick, den der Browser am Ende desselben Zugs schickt. Auf einem langsamen Rechner fiel es nie
    auf; der schnellste Lauf machte AT31 rot. Jetzt hebt ein neuer Finger die Sperre auf, und der Fall schickt Zug und Tipp ohne Pause hintereinander.
22. **Nach dem Wegwerfen liest niemand mehr eine Textur.** Vier Ansichten schneiden auf, indem der Schatter Bildpunkte mit `discard` wegwirft, bis dahin gleich am Anfang. Wie grob eine Textur zu lesen ist, rechnet die Grafik aber aus den
    Nachbarpunkten, und ein weggeworfener rechnet nicht mehr mit: Der Wert ist undefiniert. Ein Fleck am Stamm wechselte so bei jedem Bild die Farbe, um bis zu 34 von 255 Stufen, auch wenn alles stillstand. Jetzt merkt sich der Schatter nur,
    dass der Punkt wegfällt, und wirft ihn am Schluss weg (`H.wirfWeg`). Kein Bildpunkt sieht anders aus als vorher, und ein Bild kostet gleich viel. AT71 liest die Regel an jedem Schatter ab, den die Grafik bekommt, auf drei Stufen: Ein neuerer
    Browser zeigt das Flackern hier nicht mehr, und AT36 fährt nur die unterste Stufe.
23. **„Dort ist es eben langsam“ ist keine Erklärung, sondern eine Vermutung.** AT36 war schon im ersten Lauf der CI rot, in denselben zwei Ansichten. Weil der Fall dort auch an einer Zeitgrenze abbrach, hielt ich alles für die Last, und der Nachtrag ging mit
    dem Fehler hinaus. Mit genau dem Browser der CI (Chromium 141, hier liegt 158) stand die Ursache nach einer Minute da. **Ein roter Fall gilt erst als erklärt, wenn man ihn hier rot gesehen hat.** Und AT40 hoffte auf die Zeit: Die Reise sollte
    beginnen, bevor der erste Hinweis kommt. Auf dem langsamen Rechner stand er schon da, über dem Bild. Das war kein Fehler des Falls, sondern einer des Ateliers: Jetzt geht der Hinweis, wenn eine Reise beginnt, und kommt danach wieder.

Prüfstand: `atelier_check`. 159 Gegenproben, jede einzeln rot. Nicht gemessen: ein echtes Telefon (Bildrate, Wärme), Safari.

## 7.1 · Optische Änderungen überprüfen (seit v31.30)

```bash
node scripts/render_check.js                      # aktuellen Stand vermessen
node scripts/render_check.js vorher.html nachher.html   # zwei Stände vergleichen
```

Lädt `index.html` ohne Netz, baut **jeden der elf Tabs** auf und vermisst jedes
sichtbare Element. Der Vergleichsmodus meldet getrennt, was sich an **Radius**,
**Schriftgrösse**, **Grösse** (= Layout!) und **Farbe** geändert hat.

Zwei Dinge, die man wissen muss:

- **Der Prüfstand setzt `gs_sb_token`** — nicht um sich anzumelden, sondern weil
  der Login-Flash-Guard (`index.html` ~Z. 1836) ohne diesen Schlüssel
  `html.gs-preauth` setzt und damit `#app{display:none!important}`. Ohne Token
  misst man 11 Elemente statt 2'596.
  **Seit v33.59 ist es eine Sitzung, die bleibt** (Token in JWT-Form,
  `gs_sb_uid`, `gs_sb_email`, `gs_sb_expires` in `scripts/_seed.js`). Bis dahin
  hatte der Token keine drei Teile; `gsSecurityInit` räumte ihn 500 ms nach dem
  Start ab, und jeder Prüfstand vermass danach eine ABGEMELDETE App, über die
  sich nach rund drei Sekunden der Anmeldebildschirm legte. Der erste volle
  Lauf mit bleibender Sitzung fand zwei Fehler, die abgemeldet nie messbar
  waren (Kasten bei `backup_check`).
- **Der Gast-Modus ist kein Weg hinein.** Er wurde in v25.33 abgeschaltet,
  `gsActivateGuestMode` ist ein leerer Rumpf.

**Und eine Sperre, über die jeder Prüfstand stolperte:** viele Speicherwege
beginnen mit `gsRequire('…')` und brechen ohne Anmeldung ab. Bis v33.58 reichte
der Pseudo-Token aus `_seed.js` dafür nicht; ein Test, der ein Speichern
prüfte, musste `window.gsRequire = function(){ return true; };` setzen, sonst
mass er eine Funktion, die gar nicht gelaufen ist. Beim Bau von v31.82
hat mich das eine halbe Stunde gekostet: die Gartenart kam nie im Speicher
an, und der Fehler lag nicht im neuen Code, sondern in der Anmelde-Sperre.
**Seit v33.59 geht `gsRequire('save_garden')` mit der Sitzung aus dem Seed
durch** (gemessen 11.11.2026). Drei Prüfstände überbrücken die Sperre weiter
(`save_check`, `planer_check`, `contrast_check`) — es schadet nicht. Wer
umgekehrt einen ABGEMELDETEN Weg prüft, räumt die Sitzung im Fall ausdrücklich
ab, statt sich auf den Seed zu verlassen.

Faustregel für die Auswertung: eine reine Farb- oder Radius-Änderung **muss**
`GROESSE geaendert: 0` ergeben. Steht dort etwas anderes, verschiebt die
Änderung Layout — dann vor dem Ausliefern nachsehen, wo.

**Seit v32.21 zählt „abgeschnittener Inhalt" nur noch echten TEXT.** Vorher
reichte `scrollHeight > clientHeight` — und damit meldete der Prüfstand vier
Kopfbereiche (Wissen, Rezepte, Heilmittel, Community), die ein riesiges Emoji
als Wasserzeichen tragen (`position:absolute`, 140 px, `opacity:.06`) und es
ABSICHTLICH beschneiden. Vier ständige Falschmeldungen — an denen ich einen
ganzen Tag lang vorbeigelaufen bin, ohne sie nachzusehen. **Genau so wird ein
Bericht unlesbar: nicht durch eine falsche Zahl, sondern durch eine, die man
zu ignorieren gelernt hat.**

Die schärfere Frage lautet jetzt: ragt ein Nachfahre mit EIGENEM Textknoten,
der NICHT absolut positioniert ist, über den Kasten hinaus? Dieselbe Regel wie
in `touch_check` seit v32.07 — Dekoration darf hinausragen, Inhalt nicht.
**Gegenprobe mit zwei Fällen:** ein zu hoher Textblock in einem 30-px-Kasten →
gemeldet; derselbe Kasten mit nur einem absolut positionierten Emoji darin →
still.

`render_check.js` meldet ausserdem **verdächtige Textstellen** — `undefined`,
`null`, `NaN`, `[object Object]`, `Invalid Date`, `{{platzhalter}}`. Anlass war
v31.44: fünf Kategorien standen in keiner Zuordnungstabelle und der Rückfall
hatte kein `label`, also stand auf 22 Karten wörtlich „undefined". Diese Zahl
muss **0** sein.

> **Und BEIDE Dateien muessen im Repo-Verzeichnis liegen** (v32.96). Der
> Vergleich laedt sie mit `file://` an ihrem Ort; ausserhalb loest
> `data/plants.v1.js` nicht auf, und die Artenliste ist LEER. Ich habe den
> alten Stand nach `/tmp` gelegt und gegen `index.html` verglichen — der
> Bericht meldete sechs Layout-Aenderungen im Wissen-Kopf, die es nicht gibt.
> **Das Warnzeichen steht im Bericht selbst:** die Zahl der vermessenen
> Elemente fiel von 3'095 auf 2'447. Der richtige Weg ist
> `git show HEAD:index.html > _vorher.html` IM Repo (und danach loeschen).

**Grenze:** der Vergleich paart Elemente über einen Schlüssel aus DOM-Pfad, id,
Klasse und Text. Wer Bausteine **umordnet**, ändert genau diesen Pfad — dann
paart das Werkzeug zwangsläufig falsch und meldet Änderungen, die es nicht gibt.
Für Umordnungen ist der Vergleich also **nicht** das richtige Mass. Was dort
trägt: jede id genau einmal vorhanden, keine JS-Fehler, die abhängigen
Funktionen laufen (bei der Startseite z.B. `gsBuildWidgetStack`), und die
tatsächliche Reihenfolge im DOM auslesen.

Zwei weitere Prüfstände liegen daneben:

```bash
node scripts/contrast_check.js   # WCAG-Kontrast jeder Textstelle, beide Modi — seit v33.60 ein TOR (Exit 1 bei einem Fund; render_check ebenso), mit dem Artendetail (seit S1, v33.100, auch dem einer eigenen Art: Belege, Wikipedia-Text, KI-Angaben — Fenster `artendetail-eigen`) und den gerechneten Farbpaaren der Statusbox; seit v33.55 mit Stapelreihenfolge — vorher galt jeder Text in einem Dialog am <body> als von #app verdeckt und wurde nie vermessen; seit v33.60 GANZE Tabs (in Bildschirmhoehen, Deckel 12, eine Zeile je Tab — vorher ein Bildschirm je Tab), ALLE elf (vorher neun), Oeffner ueber `_gsNlOpen(` (59 statt 43), „ging nicht auf" statt einer Zahl fuer ein Fenster, das es nicht gab; `GS_KONTRAST_TABS=home,map` fuer einen Teil-Lauf; seit v33.119 Durchgang 4: der ANMELDEBILDSCHIRM ohne Sitzung (eigener Kontext je Modus und Breite, `OHNE_SITZUNG` aus `_seed.js`, elf Zustände, getippter Text und Platzhalter der Felder, die Passwort-Stärke gerechnet — bis dahin sah ihn kein Prüfstand, weil alle angemeldet messen), dazu Zahlungs- und Testphase-Banner, fünf gestellte Fenster (Dossiers, Bestäuber, Krankheiten) und ein Klassenwächter gegen weisse Schrift auf hellem Orange (`ORANGE_WEISS_MAX`)
node scripts/touch_check.js      # Antippflächen unter 24×24 px (WCAG 2.5.8)
node scripts/perf_check.js       # Kaltstart unter Telefon-Drosselung (1×/4×/6×)
node scripts/wiring_check.js     # Verdrahtung: kommt an, was angetippt wird? (seit v31.45); seit v33.60 Richtung 6 (ein Funktionsname als Zeichenkette in einem Feld — fn · hol · html · tap · zu — muss eine Funktion sein), die Benachrichtigungs-Ziele zaehlen im Exit-Code, und die Oeffner ueber `_gsNlOpen(` werden aufgerufen
python3 scripts/field_check.py   # Formularfelder, die niemand liest (seit v31.74); seit v33.60 ein TOR (Exit 1, sobald ein Feld nirgends sonst vorkommt — die mittlere Klasse „zusammengesetzt nachgeschlagen" zaehlt nicht)
node scripts/data_check.js       # liest der Code Felder, die es nicht gibt? (seit v31.80)
node scripts/save_check.js       # kommt an, was gespeichert wird? (seit v31.85)
node scripts/planer_check.js     # rechnet der Planer, was er behauptet? (seit v31.93)
node scripts/gps_check.js         # stimmt eine aufgezeichnete Tour Meter fuer Meter? (Auto, Fuss, Tunnel, Ausreisser; 30.12.2026)
node scripts/scan_check.js       # glaubt der Scanner der KI aufs Wort? (seit v31.99)
node scripts/offline_check.js    # haelt die PWA, was sie ohne Empfang verspricht? (seit v32.13); seit v33.55 das TEILEN-ZIEL (Faelle 25–41): ein echter multipart-POST als Navigation aus dem share_target der manifest.json, unter einem echten Worker — Vorschau statt Scan, genau die Bytes an gsScanDatei, kein Bild · HEIC · leer · fremde Seite · altes Text-Ziel · ohne Worker (der Pruefserver wendet `_redirects` an) · ohne Empfang · wartender Worker · Worker-Wechsel · die App schliesst die Vorschau · abgemeldet · fremder Einmal-Schluessel · Abmelden; seit v33.56 die Antipp-Sperre (kein Fokus, 700 ms, ein fremder Tipp loest nichts aus) und der Bildpunkt-Deckel (eine 40'000×40'000-Bombe am Kopf erkannt, die Koepfe gemessen an echten Bildern des Browsers)
node scripts/a11y_check.js       # bedienbar ohne Augen und ohne Maus? (seit v32.16)
node scripts/i18n_check.js       # kommt in vier Sprachen an, was deutsch dasteht? (seit v32.17)
node scripts/backend_check.js    # ruft das Frontend etwas auf, das es nicht gibt? (seit v32.18)
node scripts/storage_check.js    # was ueberlebt das Abmelden? (seit v32.21)
node scripts/sync_check.js       # kommt zurueck, was hochgeladen wird? (seit v32.23)
node scripts/versprechen_check.js # wer verspricht etwas, das niemand geprueft hat? (seit v32.28); seit v33.52 braucht ein PATCH mit Versprechen den Blick auf die ZEILEN (`.error` allein und `return=minimal` sind rot)
node scripts/einstellungen_check.js # haelt der Schalter, was er verspricht? (seit v32.33)
node scripts/tour_check.js       # zeigt die App-Tour auf etwas, oder erzaehlt sie nur? (seit v32.39)
node scripts/kamera_check.js     # stimmt, was der Scanner ueber seine Kamera behauptet? (seit v32.29); seit v33.113 Teil 2: die Oberflaeche UM das Bild mit einer Kamera-Attrappe des Browsers (`--use-fake-device-for-media-stream`), nichts selbst gesetzt — Kamerabereich in sechs Zustaenden, nichts verdeckt (5 Bildschirme × 5 Lagen, Punkte ueber jedem Knopf und jeder Textzeile), Statuszeile, ✕ der gesammelten Fotos, Wartefläche bei 320×640 und 320×568, Ergebniskarte inert und Fokus, jeder Weg zu; seit v33.163 Teil 1c: das ERSTE MAL, ohne `gs_cam_perm`, ausgeliefert unter https://green-scan.ch — jedes Nein (abgelehnt, keine Kamera, belegt, unbekannt) ergibt das Fehlerbild mit Grund, Rat und einem Knopf hinaus; erlaubt und „erneut öffnen“ startet die Kamera; Scanner verlassen, bevor der Browser antwortet: nichts erscheint mehr; der Rat passt zum Ort (Browser ohne Kamera, Android-App); und auf keinem der sechs Wege zur Kamera steht der Text des Browsers
node scripts/arten_quellen_vergleich.js # was sagen die zwei belegten Repo-Datensaetze zur Artenliste? (seit v32.43, nur Messung)
node scripts/speicher_check.js   # was tut die App, wenn der Geraetespeicher voll ist? (seit v32.44)
node scripts/kalender_check.js   # beantwortet der Kalender dieselbe Frage wie „Heute zu tun"? (seit v32.46); seit v33.33 auch die Scan-Zeit aus EINEM Leser (die Garten-Timeline, an der es gemessen wurde, ist seit v33.38 weg — M2); seit v33.34 das PRUEFWERK (KALENDER-V2 §3): Frost×Aussaat, Regen×Giessen (eine Rechnung mit gsGetDueTasks), Ernte nur mit Kulturdaten, erntereif ohne Eintrag, Ueberfaellig-Stufe, drei Leerzustaende — je gut · schlecht · nicht pruefbar aus dem HTML; seit v33.35 das SIEB (§4): Filter auf dem Ergebnis (die Rechnung bleibt), fuenf Gruppen-Chips mit ihren Zahlen aus der UNGEFILTERTEN Liste, Zustand ueberlebt, Punkte nach Gruppe, dritter Leerzustand; seit v33.36 EIN WETTER (GS_WETTER_GRENZEN, vier Schwellen, R6/R7, dasselbe im Warnfenster); seit v33.37 die DREI QUELLEN, die es laengst gab (Scan-Verlauf, Karten-Fundorte mit _gsFundZeit, die wirkliche Ernte quelle hand neben der Schaetzung); seit v33.38 zaehlt „Mein Naturjahr“ aus dem KALENDER (M1) und die Garten-Timeline ist darin aufgegangen (M2); seit v33.60 der Pflegeverlauf (der ECHTE Knopf auf der Pflanzenkarte schreibt einen Eintrag, „Alle erledigt ✓" zaehlt als erledigt und nicht als Notiz, jeder Eintrag hat seine eigene Zeit, kein „(Quick)"/„(Bulk)") und N5: jeder Verweis des Kalenders nennt eine Funktion, die es gibt, und der Knopf „›" wird angetippt
node scripts/sensor_check.js     # funktioniert das Messwerte-Dashboard, bevor es ein Geraet gibt? (seit v32.48)
node scripts/stimme_check.js       # sagt die Pflanze nur, was gemessen wurde — mit Wert, Grenze, Zeit und Quelle? (Pflanzen-Stimme, reines Node, laeuft in Europe/Zurich) Fuenf Teile: 263 Faelle gegen die ECHTEN Funktionen (gsRegelnPruefen, _gsPflanzeGeraete, Katalog; Geraete, Regeln, Werte, Pflegeverlauf und Uhr gestellt): ein Urteil nur aus einem Wert von heute (T1), hoechstens drei Meldeabstaende alt, gemessen am Wert (T2), Geraet nicht verloren oder pausiert (T3), bei Wasser kein Giessen im Pflegeverlauf nach der Messung (T4); sonst eine datierte Messung ohne Urteil; ein dunkler Lichtwert allein ist kein Mangel; gekoppelt und lange nicht abgeglichen heisst „noch nicht abgeholt“; kein Befehl, kein „gerade“; seit der zweiten Gegenpruefung (22.12.2026): eine Zeit nach jetzt — auch spaeter am selben Tag, Toleranz 5 Minuten — traegt kein Urteil, Zeiten werden als Zeit verglichen (Offset-Schreibweise neben „…Z“), „jeder Lichtwert“ / „Alle Messwerte von heute“ / „keinen Feuchtewert“ / „Einen neueren habe ich nicht“ gelten ueber ALLE Geraete der Pflanze (Faelle mit zwei Geraeten je Messgroesse), ein Tagesurteil zum Licht braucht drei Werte ueber sechs Stunden, „relativ“ ist, was die Antwort ausgibt; seit der dritten Gegenpruefung (22.12.2026): „ich habe keinen aktuellen Feuchtewert/Lichtwert.“ und „Ich habe keinen aktuellen Messwert mit Regel.“ stehen nicht da, wenn ein Geraet, das meldet, heute gemessen hat (Faelle V: verdeckt von einer Zeit nach jetzt oder einer unlesbaren Zeit, oder unbrauchbar; Gegenrichtungen verloren, pausiert, still), und ein brauchbarer Wert, der keine Zahl ist, nimmt seiner Reihe „Alle Messwerte von heute“, „jeder Lichtwert“ und den Tagesgang (Faelle K); seit der vierten Gegenpruefung (22.12.2026): keine Entwarnung („Nach deiner Regel nicht“, beim Licht „liegt nicht unter deiner Untergrenze“) neben einem Wert von heute an einer Untergrenze, die sich nicht pruefen laesst (Faelle N: die Welt der Pruefung mit gemischten Zeit-Schreibweisen, Gegenrichtungen ohne den unklaren Befund, alter Wert, verlorenes Geraet, Obergrenze), und unter dem Licht-Kopfsatz „einzeln“ stehen die Zeilen der anderen Lichtreihen (Faelle C22) · jede Vorlage der Rechnung wird in einem Fall GESAGT · jeder gesagte Satz steht im Uebersetzer-Sammler · die Ablage · 222 GEGENPROBEN bei jedem Lauf: je Teil der Rechnung eine Mutation des echten Quelltexts, die genau einmal treffen und ihren Fall rot machen muss; 5 benannt GLEICHWERTIGE bleiben gruen und aendern in einem Differenzlauf ueber 1'500 Zufallswelten keine Antwort (ein frueherer Eintrag war es nicht: Fall E9c; zwei weitere Kandidaten auch nicht: Faelle A5f, W7g) · Z0–Z4: die Schutzziele als Invarianten ueber 4'000 Zufallswelten mit FESTEM Startwert (kein Urteil ohne einen Wert, der eines tragen darf; „jeder“/„keinen“/„keinen aktuellen“ unabhaengig nachgezaehlt; kein Befehl; keine Uhrzeit von heute nach jetzt) (`liste` druckt die Antworten, `gegen` nur die Gegenproben, `zufall` die Welten, die eine Invariante brechen, `gleich 20000` den Differenzlauf mit mehr Welten; rund vierzig Sekunden)
node scripts/stimme_browser_check.js # dasselbe im Browser, Netz gekappt: Messzeile unter der Grenze, keine Wiederholung ohne neue Lage (gezaehlt werden BLASEN und Speicher-Eintraege, nie Woerter), neue Lage = genau eine neue Blase, Schnellfragen, ohne Sensor ehrlich, nur ein Thermometer, Stale-Regel am Handgeraet, voller Speicher (Stand, Frage und Antwort stehen da: drei Blasen), der Verlauf geht mit der Pflanze (echte deletePlant, Friedhof behaelt ihn), Knopf im Tagebuch, ein drei Tage alter Wert von Hand (kein Urteil, das Datum steht da, derselbe Text ergibt auch zwei Tage spaeter keine neue Blase), Zeit unter jeder Blase, feindlicher GERAETEname als Text — und ein GEKOPPELTES Geraet mit dem echten gsGeraeteCloudAbgleich gegen einen gestellten sbFetch: erst „noch nicht abgeholt“, danach der neue Wert in EINER Blase; Kontowechsel waehrend des Abgleichs, Dialog vorher zu, Abgleich ohne Ergebnis, Frage vor der Antwort
node scripts/stimme_dialog_check.js         # der Dialog der Pflanzen-Stimme, Netz gekappt: Oeffnen, role="dialog" mit Namen und Fokus im Dialog, feindlicher Name, Kontrast hell/dunkel fuer Blasen, Satz-Zeilen und die Zeit-Zeile unter jeder Blase (Deckkraft eingerechnet), Antippflaechen 412/320 px, eine LANGE Antwort auf 320 × 568 (nichts laeuft seitlich hinaus, die Knoepfe bleiben im Bild, der Anfang der Antwort steht im Bild), Escape (Fokus zurueck am Knopf) und Zurueck — ueber gsZurueck() UND den echten Weg (Verlaufs-Eintrag steht, history.back() nimmt genau die Stimme ab, das Tagebuch bleibt)
node scripts/ingest_check.js     # rechnet der Empfaenger device-ingest, was der Vertrag verspricht? (seit 05.09.2026, ohne Deno)
node scripts/sensor_push_check.js # wird aus einem Sensor-Alarm ein Push, und nur einer? (seit 06.09.2026, ohne Deno)
node scripts/naht_check.js       # passen App, Empfaenger, Cron und Pusher zusammen? Spalten und Schluessel ueber die Naht (seit 06.09.2026); seit v33.41 mit einer SQL-HAELFTE (lokales Postgres, ohne es „nicht pruefbar" statt gruen): die Sicht `v_plant_tasks_due` liest BEIDE Pflanzenlisten (App und Sicht zaehlen dieselben Aufgaben), der saisonale Push filtert eine Spalte, die es GIBT, und jede Sicht-Migration laesst sich WIRKLICH anwenden (CREATE OR REPLACE VIEW darf Spalten nur anhaengen); seit v33.52 die Freundschafts-Naht: die App bietet „Annehmen" nur dem Empfaenger an, und der Server erlaubt es nur ihm (Live-Stand nachgespielt, vier Wege reproduziert, `20261006_friendships_nur_empfaenger.sql` zweimal, Gegenprobe)
node scripts/loeschung_check.js  # raeumt „Konto loeschen", was der Dialog verspricht? Modul + datierte Momentaufnahme der Live-DB + Rand + App (seit v33.17)
node scripts/nutzung_check.js    # liest jemand, was die Nutzungsmessung schreibt? SQL (lokales Postgres) + App mit gestelltem sbFetch (seit v33.18)
node scripts/backup_check.js     # ist das Backup da, wenn man es braucht? Aufbewahrung (lokales Postgres) + die EINE Faelligkeitsregel (seit v33.26)
node scripts/quiz_gen_check.js   # kommt nur eine Frage in die Tabelle, die man auch anzeigen kann? Regeln in Node + Vorrat in lokalem Postgres + Anzeige (seit v33.29)
node scripts/quiz_check.js       # zaehlt der Server, was der Spieler richtig hatte? SQL in lokalem Postgres + App (seit v32.65; vorher `bash scripts/_pg_local.sh start`); seit v33.27 auch: wertet das Quiz nach der ART, zaehlt die Serie Tage, stimmt die Tagesgrenze der Anzeige, gehoert der Tagesschluessel dem Konto, erreicht der Zeitablauf den Server
node scripts/escape_check.js     # kommt Fremdtext als Text an, oder als Code? Feed, Artendetail, Mitteilungs-Links, SW, Sanitizer (seit v32.66); seit v33.54 A10b: boese Stile (CSS-Escapes, image-set) werden WIRKLICH ins Dokument gerendert und die Anfragen des Browsers gezaehlt (0), plus Ueberlagerung und die guten Stile der Uebersetzungen; seit v33.60 die Foto-Ansicht (gsFotoAnsicht) und das Pflanzentagebuch (Titel und Foto-Adresse aus dem Bestand)
node scripts/robust_check.js     # kleine Versprechen: sbFetch ohne opts, Toast-Dauer, Escape nur oberstes Fenster, SW wartet (seit v32.67); seit v32.73 auch die Fehlertexte (_gsFehlerText), seit v32.74 Admin-Gate und Alt-Sensor-Assistent, seit v32.75 das Push-Helfer-Modul, seit v32.76 species-search (Quelltext), seit v32.77 der Deckel gegen Funktionen ohne Aufrufer, seit v32.79 pdf.js nur bei Bedarf, seit v32.80 console.gsRestore(), seit v32.82 die optimistischen Anzeigen (Herz, Vitrinen-Stern, Stimme) und der Deckel gegen tote .catch() auf sbFetch
node scripts/auslieferung_check.js # liegt in dist/ genau das, was die App braucht? Baut mit scripts/bau.py; Selbstprobe mit X.md und X.js; seit dem 23.12.2026 auch: ist dist/index.html dasselbe Programm wie die Quelle, nur ohne Kommentare und Einrückung? (Bäume mit dem Parser von ESLint, ohne ihn „nicht prüfbar“, Exit 2)
node scripts/schluessel_check.js # verlaesst der Anthropic-Schluessel den Server? SQL (lokales Postgres) + App (seit v32.68); seit v33.57 der WEG DAVOR: Scanner (analyzeImage) und Scan-Chat laufen ohne Schluessel im Browser ueber den Proxy, gsKiVerfuegbar in beide Richtungen
node scripts/nutzersicht_check.js # sagt die App, was stimmt, in der Sprache der Person? Menue-Zahlen, „Was ist neu", Lina, Jargon, Kompakt/Senioren (seit v32.70); seit v33.60 E12–E16: Saatgut-Knopf, „hast du schon" ist kein Fehler, „Abo verwalten", der Notfall in der Menue-Suche, keine Zahlungsart, die die App nicht kennt; seit v33.162 E24: Eintrag, Fenster und Chat-Satz je Treffer einig, auch in der Arten-Suche, und kein Artname loest ihn aus
node scripts/admin_check.js      # sagt das Admin-Panel, was stimmt? Zugang, vier Zustände je Sektion, Einzel-Refresh, Überblick (seit v33.42); seit v33.50 die SCHREIB-Seite: GS_ADM_AKTIONEN + _gsAdmTun (sechs Zustände, 0 Zeilen = abgelehnt, kein return=minimal), ein toter Knopf SAGT es, die Meldung kommt NACH der Antwort; seit v33.51 die SPUR: jede Aktion sagt spur · spur_ab · ohne_spur, der Fuss unter dem Protokoll rechnet die Deckung, und eine SQL-Hälfte (lokales Postgres) spielt 20260925_admin_audit_vollstaendig.sql nach — ohne Postgres „nicht prüfbar" (Exit 2)
node scripts/android_check.js    # hält die App, was eine Android-App verspricht? Der Zurück-Knopf, ein Prädikat für „läuft als App", assetlinks (seit v33.43)
node scripts/risiko_check.js     # was geht SPÄTER schief? Jahreszahlen in wiederkehrenden Texten, ungedeckelte Abfragen, die Zahlen in docs/RISIKEN.md (seit v33.44); seit v33.45 R4: jede Frist aus GS_FRISTEN steht auch auf dem Bildschirm (gerenderte Karte), und jedes Datum aus dem Inventar hat einen Eintrag
node scripts/apk_check.js        # ist die Android-App dieselbe App? (seit v33.49) Vier Haelften: RECHNUNG (Pfade.java wird UEBERSETZT UND AUSGEFUEHRT — Ausbruchsversuche roh/%2f/doppelt kodiert, die Weiche blob:/data:, der geschlossene MIME-Katalog, die Kopfzeilen aus dem echten _headers) · PAKET (build.sh laeuft wirklich, das APK wird aufgemacht: index.html byte-gleich, Version aus GS_VERSION, targetSdk hoch genug fuer Android 14/15) · RAND (nie null fuer den eigenen Ursprung, 0x addJavascriptInterface, dieselbe Marke, jede Berechtigung mit Anlass, der Zurueck-Knopf am Verlauf, kein Schluessel im Repo) · APP (Playwright ueber HTTP, zweimal: mit und ohne die Kennung der Huelle). Ohne die Android-Werkzeuge: „nicht pruefbar" (Exit 2), nie gruen; seit v33.53 der KANAL fuer Export und Drucken: Export.java gegen android.jar 23 uebersetzt und mit Grenzfaellen ausgefuehrt (X0–X11, scripts/apk/ExportFahrer.java), R12–R16 am Rand (Weiche, Druckansicht, „Speichern unter", zwei evaluateJavascript, die Naht Java↔JS), und die Huelle-Fahrt laeuft unter https://green-scan.ch mit der CSP aus _headers gegen einen ECHTEN Java-Sammler (scripts/apk/KanalFahrer.java): zehn Exporte ueber ihre echte Funktion (E1–E10), drei Netz-Faelle (N1–N3), K1–K10 (Abbruch, Fehler, viele Teile, Grenzen, 0 Downloads in der Huelle, byte-gleich mit dem Browser, KI-Text im Druck); seit v33.56 das TEILEN in der Huelle: Geteilt.java gegen android.jar 23 und mit Grenzfaellen ausgefuehrt (G1–G9, scripts/apk/GeteiltFahrer.java — Quelle, Typ an den Bytes, Deckel, Nummern, zwei Kopien, 8 Faeden, Fristen auf die Millisekunde, Weiche mit eigenem Kopfzeilen-Wert, jede Ausnahme der Quelle), R17 (die Naht des Teilens) und R18 (der Rand: dieselben vier Typen wie die PWA, ClipData zuerst, eigener Faden, nie eine Datei selbst gelesen), B5 (die Filter im GEBAUTEN Paket, aus `aapt dump xmltree`), R8 auch in der Gegenrichtung (keine Kennung ohne Eintrag), und T0–T13 gegen ein ECHTES Geteilt.Fach im KanalFahrer (Kaltstart, langsame Kopie, Wiederkehr, ein neueres Foto waehrend eines Scans, Frist, jeder Grund ein Satz, Abmelden, 0 Griffe in den Cache der PWA, kein zweites Angebot waehrend des eigenen Scans, der Kanal antwortet nicht wie die Huelle, Aufgeben raeumt nichts, die Versuche zaehlen je Teilen); Typ und Kopfzeilen der Antwort kommen aus Geteilt.Antwort — derselben Methode, die AssetServer nimmt
node scripts/artfotos_check.js   # ist jedes Artenfoto belegt, und zeigt die App genau das Belegte? (seit v33.135; docs/ARTENFOTOS-V1.md) Verzeichnis gegen Artenliste (Form, Lizenz, Urheber, kein unbestaetigter Name), Anzeige mit gestelltem Speicher (Nachweis nach CC BY, Community-Foto zuerst, laedt es nicht: Wikipedia, Vergleich im Scan-Ergebnis). Ob die Datei im Bucket liegt, misst `scripts/artfotos_auswahl.py bestand`
node scripts/atelier_check.js    # sieht man im Atelier wirklich hinein, und stimmt, was dort steht? (seit v33.170; docs/ATELIER.md) Playwright ueber HTTP mit WebGL in Software: WARE (Dateien, Groesse, Lizenz, nichts von aussen) · TEXTE (fuenf Sprachen, Laengen, nichts ueber Essbarkeit oder Gift) · SZENEN (jedes Teil mit Ort und Text; jeder Regler und jeder Stoff AENDERT das Bild, verglichen mit einem gleich alten Bild) · REISEN · KERN und APP (Gesten, Tasten, „Zurueck“ Stufe um Stufe, Aufraeumen, ohne WebGL, ohne Empfang, Kontowechsel, Tempo). `szenen=pilz`, `fall=AT34` fahren einen Teil; ob eine Ansicht gut AUSSIEHT, zeigt nur `node scripts/atelier/foto.js <szene> aus=<dir>`
node scripts/modell3d_check.js   # zeigt das 3D-Modell einer Art nur Belegtes, und kommt an, was man antippt? (seit v33.133) Playwright ueber HTTP mit WebGL in Software: Zuordnung nur ueber die Gattung (Einlese-Reste, die Hornisse „Vespa“ und Mikro-Algen bekommen KEIN Modell), alle 54 Bauplaene gebaut, ein echter Tipp ins Bild, jede Teil-Karte einer giftigen Art warnt, keine Essbarkeits-Zusage, Zitate woertlich, ohne WebGL bedienbar; `--bilder <dir>` legt je Bauplan ein Bild ab — ansehen, der Pruefstand sieht nicht, ob ein Modell gut AUSSIEHT
node scripts/rezept_link_check.js # zeigt ein Rezept auf die gemeinte Art — und nie auf eine giftige? (seit v33.58, reines Node: 524 Eintraege gegen data/plants.v1.js; doppelte Rezept-Ids, Ids ohne Art, Giftstufe, essbar)
node scripts/modell_check.js     # antwortet die KI noch, wenn Anthropic ein Modell abschaltet? (seit v33.58) Drei Haelften: RECHNUNG (_shared/modelle.mjs in Node — Ketten, Secret, Freigabe, Zusatz je Modell, Denk-Bloecke, Rueckfall) · RAND (der ECHTE Handler von ai-proxy, Typen entfernt, Deno/Supabase/Anthropic gestellt: Stufen, Sperre, Notschalter, Groesse, Schluessel, CORS) · QUELLTEXT (kein Modellname in einer Edge-Function; App und Server meinen dieselben Modelle und denselben Zusatz). Ohne stripTypeScriptTypes: „nicht pruefbar" (Exit 2)
node scripts/statik_check.js     # was sagt ein PARSER ueber die App? (seit v33.72) ESLint nur als Parser mit Geltungsbereichen: alles parst · keine Funktion doppelt deklariert · kein Name, den es nirgends gibt · kein typeof-Schutz vor etwas, das es nie gibt · 41 Korrektheitsregeln mit null Treffern · keine Funktion, deren Nennungen alle im EIGENEN Rumpf stehen · jede benutzte CSS-Variable ist definiert · sw.js mit den Namen eines Workers · S8: jedes calc() hat Leerraum um + und − · S9: jedes statische Tag wird geschlossen. Ohne ESLint: „nicht pruefbar" (Exit 2). Laeuft als ERSTER (14 s)
node scripts/datum_check.js      # stimmt der TAG, wenn es in der Schweiz nach Mitternacht ist? (seit v33.72) Europe/Zurich, Uhr auf 01:30 gestellt — alle anderen laufen in UTC, wo lokaler und UTC-Tag dasselbe sind: Vorgabe in Datumsfeldern, EXIF-Datum, Tagebuch-Serie, Ernte-Tracker, Ernte ohne erfundene Uhrzeit, Giess-Banner, T7: die Kalenderwoche ist die ISO-Woche (acht Probetage gegen eine eigene Rechnung, KW 53); T0 deckelt die UTC-Tagesschnitte (32)
node scripts/sicherheit_check.js # kommt Fremdes als TEXT an, ueber ALLE Wege? (seit v33.59) Fall-Dateien in scripts/sicherheit/ (je Themengruppe EINE Datei, `_`-Dateien sind Helfer), je Datei eine FRISCH geladene App mit einer angemeldeten Sitzung; jeder Fall rendert die echte Funktion mit h.BOESE / h.OC / h.OCQ / h.ATTR und misst ZWEI Dinge: window.__pwned bleibt unberuehrt UND der Wert steht sichtbar da; dazu die Empfaenger-Liste (97_empfaenger), die onclick-Bauform als Klasse (92_onclick), die Schlusspruefung (98/99). `node scripts/sicherheit_check.js scan markt` faehrt nur passende Dateien
node scripts/stripe_check.js     # kommt an, was bezahlt wurde — und nur das? (seit v33.63, aus PR #329) die ECHTEN Handler von stripe-checkout/-portal/-webhook gegen eine gestellte Welt, SQL-Haelfte im lokalen Postgres, Quelltext; misst die Regeln von main (STATUS (jk), W1–W11) — und die Attrappe in scripts/edge/_zahlung_stripe.mjs lehnt seither einen unbekannten Checkout-Parameter ab (400 parameter_unknown), wie Stripe
node scripts/edge_check.js       # halten die Edge-Functions, was sie ueber ihre Tore sagen? (seit v33.59) Ohne Deno: die Rechnung der _shared/*.mjs (ki_tor, zahlung_regeln, push_helfer, markt_regeln …) wird in Node AUSGEFUEHRT, der Rand (index.ts) am Quelltext geprueft — fuer die Zahlungs-Functions laeuft die ECHTE index.ts in Node 22 (Typen gestrichen, npm:/jsr:/esm.sh auf gestellte Module umgelenkt) gegen eine Supabase-Attrappe, die sich wie PostgREST verhaelt (scripts/edge/_live_schema.mjs: Live-Spalten und -Fremdschluessel, PGRST200 / 42703); 40_lieferkette: jede Import-Angabe exakt versioniert, ein Paket ueberall dieselbe Version
node scripts/rls_check.js        # haelt die Datenbank, was die App ueber sie annimmt? (seit v33.59) Lokales Postgres (`bash scripts/_pg_local.sh start`, CI: GS_PG_URL); je Fall ein AUSSCHNITT des Live-Stands im Wortlaut (datiert) → Angriff MUSS vorher gelingen → Migration zweimal → Angriff scheitert, der Weg der App geht weiter → Gegenprobe; 05_fixture_policies haelt jeden Nachbau gegen scripts/rls/live_policies.json, 70_reihenfolge spielt beide Reihenfolgen alter und neuer Migrationen. Ohne Postgres: „nicht pruefbar" (Exit 2), nie gruen
node scripts/austausch_check.js  # kommt an, was eine KI-Sitzung der nächsten sagt? Das Brett (Form, Bezüge, Wächter, Anker, Zählungen), die zwei Übergabe-Zeilen jedes Eintrags in docs/status/ und zuoberst in STATUS.md §0, die vier Zahlen in STATUS.md §1, die Agenten-Runde — und jede Regel gegen gebaute gute UND schlechte Fälle, das Werkzeug als Prozess, zwei echte git-Branches (seit 11.11.2026; braucht nur Node und git); seit v33.119 B4: keine zerrissene Markdown-Tabelle in den Übergabe-Dokumenten (ein Absatz mitten in einer Tabelle beendet sie — so stand „Stand Scheibe 5“ in `docs/SPEICHER-V2.md`)
bash scripts/pruefstaende.sh     # ALLE nacheinander, ein Bericht, ein Exit-Code (seit v32.69; `schnell` laesst die vier langsamen aus)
#   Seit v32.94 laeuft `perf_check` WIRKLICH mit — bis dahin sagte die Kopfzeile
#   „alles" und fuhr 30 von 31: die Startzeit war nirgends abgedeckt. Er kostet
#   27 s und endet IMMER mit 0 (er misst und urteilt nicht) — ein BERICHT, kein
#   Tor. Die Zahlen schwanken zwischen Laeufen; wer sie vergleicht, misst beide
#   Staende mit demselben Aufruf.
#   Genau das faehrt .github/workflows/pruefstaende.yml auf jedem PR — Playwright aus
#   scripts/package.json (GS_PW), Postgres 16 als Service (GS_PG_URL). Ohne Postgres
#   melden quiz_check und schluessel_check „nicht pruefbar" (Exit 2), nicht rot.
#   save_check prueft seit v31.95 auch SERVER-Wege mit gestelltem sbFetch:
#   meldet die Funktion Erfolg, wenn der Server NEIN sagt — oder gar nichts?
#   wiring_check meldet seit v31.95 zusaetzlich sofort dereferenzierte
#   querySelector('.klasse')-Ketten ohne passendes Element.
#   data_check prueft seit v31.89 zusaetzlich Widersprueche in den
#   Sicherheitsangaben — siehe docs/ARTEN-LUECKEN.md
```

> **Speichern heisst: erst schreiben, dann melden — und ein Zustand, den der Speicher abgelehnt hat, wird zurückgenommen** (v33.66, Auftrag P-F). Fünf Wege meldeten „hinzugefügt/erledigt", ohne den Rückgabewert von `savePlantsToStorage()` / `saveGardenData()` zu lesen (`gsAddScanToMyPlants`, `savePlant`, `savePlanting`, `gsQuickDone`, dazu `gsDueCardDone`, das die Karte schon ausgeblendet hatte). Jetzt: `=== false` → Eintrag aus der Liste nehmen bzw. den alten Wert zurückgeben, Fenster offen lassen, EIN Satz. `gsQuickDone` gibt `true` · `false` (nicht gespeichert) · `null` (Aufgabe fehlt) zurück — wer die Karte ausblendet, wartet darauf. **Und ein Pflanzen-Schreiber zieht ALLE Anzeigen mit** (`savePlanting`: `_gsPflanzungenNachruesten`, Kopfzahlen, `updatePlantStat`, Tagesplan, Glocke, Notizzettel): `save_check` „Anzeigen ziehen sofort mit" vergleicht den Stand nach dem Speichern mit einem vollständigen Neuzeichnen. Zwei Fälle im Sync-Weg: eine Änderung, die WÄHREND eines laufenden Pushes vorgemerkt wird, darf `_setDirty(stillDirty)` nicht überleben lassen als „gesichert" (H6), und beim Schliessen gehen alle drei Blobs gleichzeitig und trotz laufendem Push hinaus (H7) — beides in `sync_check` „Zwei Geräte, EIN Konto". *Grenzen:* ein `keepalive`-Fetch über 64 KiB schlägt fehl (der Stand bleibt dirty und geht beim nächsten Start hinaus; der Merge macht das sicher); ein echter Server und ein echtes zweites Gerät sind von hier nicht messbar.

> **Nach Mitternacht in Ortszeit lügt ein Fall** (11.11.2026). `_seed.js` ankert auf
> der UTC-Mitternacht, die App rechnet Kalendertage in Ortszeit: zwischen 00:00 und 01:00
> (im Sommer 02:00) wird aus „heute fällig" ein „überfällig", und `robust_check`
> „Beispieldaten" ist rot. In der CI (UTC) nie; lokal `TZ=UTC` davorsetzen. Steht als
> benannte Schuld in STATUS §2.

Die Playwright-Prüfstände teilen die Beispieldaten in `scripts/_seed.js` — dort
ändern, nicht in den einzelnen Prüfständen. `field_check.py` liest nur den
Quelltext und braucht keine. **Seit v33.59 gilt das auch für `contrast_check`,
`touch_check` und `perf_check`:** sie brachten einen eigenen Seed mit, dessen
Token `gsSecurityInit` nach 500 ms abräumte, und vermassen eine abgemeldete App
(`contrast_check` verbarg den Anmeldebildschirm dafür von Hand). Die erste
Messung mit Sitzung UND Daten fand zehn Stellen unter AA, die nur mit Daten zu
sehen sind (Tagebuch-Einträge, Naturjahr, Abo, Inserat). `robust_check`
„Pruefstands-Sitzung“ hält jeden `gs_sb_token` in `scripts/` gegen die Regel aus
`gsSecurityInit`; wer BEWUSST abgemeldet misst, steht dort namentlich.

`planer_check.js` fährt die rechnenden Regeln des Planers gegen konstruierte
Fälle. Anlass: das Prüfwerk hatte dreizehn Regeln und **keinen** Prüfstand —
die schlechteste Kombination, die es gibt, denn eine ungeprüfte Prüfung sagt
„alles in Ordnung" auch dann noch, wenn sie gar nichts mehr rechnet. Im
ersten Lauf (v31.93) fand er drei Fehler, keinen davon hätte man beim Lesen
gesehen (siehe `docs/PLANER-V3.md` §10).

Zwei Regeln, nach denen er gebaut ist, gelten für **jede** neue Prüfung:

- **Jede Regel läuft gegen einen guten Plan UND gegen einen schlechten.** Nur
  beides zusammen ist eine Aussage — eine Prüfung, die die richtigen Fälle
  meldet, ist wertlos (§4b).
- **Was die Anzeige zeigt, wird aus dem gerenderten HTML gelesen**, nicht aus
  dem Objekt. In v31.90 war ein Anzeige-Block wegen Hoisting tot, ohne dass
  irgendetwas einen Fehler meldete — die Karte sah nur unverändert aus.

> **Ein gruener Bericht auf der eigenen Maschine ist keine Aussage ueber die
> Auslieferung** (08.09.2026). `field_check.py` hatte bis dahin den Pfad EINER
> Umgebung fest verdrahtet (`/home/user/GreenScan/index.html`) und starb auf
> dem GitHub-Runner mit `FileNotFoundError` — nachgezaehlt: **32 von 32
> abgeschlossenen Laeufen rot, keiner je gruen** (seit dem ersten Lauf am
> 07.09.2026), auch nicht der eines reinen Doku-PRs, waehrend der lokale Lauf
> daneben „rot: 0" meldete. Der Runner hat es korrekt gesagt („rot: 1", Exit 1); es
> hat nur niemand hingesehen. Wer pusht, sieht sich den CI-Lauf an. Und ein
> Pruefstand loest seine Pfade aus sich selbst auf (`__dirname` / `__file__`),
> nie aus einer Maschine — der Sinn eines Laufs auf einem ANDEREN Rechner ist
> gerade, Annahmen ueber den eigenen zu fangen.

`field_check.py` sucht die Umkehrung von `wiring_check`: **Eingabefelder, die
niemand liest.** Anlass war v31.72 — das Garten-Formular hatte Breite und
Länge, eine Vorschau rechnete live die Fläche daraus, und `editGarden` LAS
sie beim Bearbeiten wieder ein. Nur geschrieben hat sie nie jemand. Man tippte
die Masse ein, sah die Fläche, speicherte, und beim nächsten Öffnen war alles
leer.

**Seit v32.41 kennt er zusammengesetzte Namen.** `getElementById('tp-' + k)`
enthaelt die id `tp-len` nirgends als Zeichenkette; die vier Felder
`tp-len`/`tp-wid`/`tp-soil`/`tp-light` standen deshalb seit v31.74 als
DAUERHAFTE Falschmeldung im Bericht. Er erkennt jetzt die Bauform (ein
Nachschlagen, dessen Argument verkettet wird) und gibt diesen Feldern eine
EIGENE Klasse — sie verschwinden nicht, sie zaehlen nur nicht mehr als Fehler.

> **Eine historische Messung wird nicht nachtraeglich umgeschrieben** (v32.94).
> Beim Nachzaehlen der Ueberblickszahlen stand an sieben Stellen „4'342 Arten",
> heute sind es 4'337. Berichtigt wurden nur die **Gegenwarts-Aussagen** (§1,
> die Repo-Struktur, die Beschreibung der Vorauswahl). Die Saetze in STATUS und
> in den Fund-Schilderungen — „0 von 4'342 Arten", „3'465 ohne Hoehenangabe" —
> bleiben, wie sie gemessen wurden; einer traegt jetzt „der damals 4'342". Wer
> eine Aufzeichnung an den heutigen Stand anpasst, macht aus einem Protokoll
> eine Behauptung.

> **Was man nicht beweisen kann, sagt man gesondert, statt es unter die Fehler
> zu mischen.** Ein Bericht wird nicht durch eine falsche Zahl unlesbar,
> sondern durch eine, die man zu ignorieren gelernt hat (dieselbe Lehre wie
> bei `render_check` in v32.21).

Der Preis, ehrlich benannt: ein totes Feld, das mit einem erkannten Praefix
ANFAENGT, landet in der mittleren Klasse statt in der oberen. Gegenprobe
gemacht: ein totes Feld mit eigenem Namen wird weiter rot gemeldet.

**Eine Grenze bleibt:**
Und Felder mit eigenem `on*`-Attribut werden übersprungen; ohne diese Regel
meldet er fast jede Einstellung als kaputt. **Ein Treffer ist ein Verdacht,
kein Urteil** — beim ersten gezielten Durchgang blieb von 303 Feldern genau
einer übrig, der wirklich nichts tat: „Angemeldet bleiben".

`save_check.js` faehrt sieben Speicherwege **wirklich zu Ende**: Formular
fuellen → Speicherfunktion aufrufen → aus dem localStorage zuruecklesen →
Feld fuer Feld vergleichen. Anlass sind die drei teuersten Fehler dieses
Meilensteins, die alle dort lagen: v31.72 (Gartenmasse nie geschrieben),
v31.65 (`gsTwinSave` meldete Erfolg ohne zu speichern), v31.76
(`gsPPsavePlan` ebenso).

**Er ueberbrueckt `gsRequire` bewusst** — siehe die Anmerkung weiter unten;
ohne das vermisst er eine Funktion, die gar nicht laeuft.

**Gegenprobe gemacht:** zwei Felder absichtlich entfernt, beide wurden mit
Namen und erwartetem Wert gemeldet (`kind (=undefined, erwartet
gewaechshaus)`). Ein Pruefstand, der beim ersten Lauf alles gruen meldet,
ist erst etwas wert, wenn er auch einen Fehler findet.

**Seit v31.95 gibt es eine zweite Liste: `SERVER_WEGE`.** Sie prueft nicht
den Speicher, sondern die **Aussage** — mit gestelltem `sbFetch`, je Weg drei
Faelle: Server lehnt ab · Server antwortet **leer** · Server bestaetigt. Der
mittlere ist der wichtige: PostgREST liefert bei einer von RLS abgewiesenen
Zeile **0 Datensaetze und keinen Fehler**. Wer nur `error` prueft, meldet dann
Erfolg fuer nichts — genau das taten `gsSubmitExpertApplication`,
`gsAdminSetExpertLevel` und `gsAdminBanUser` bis v31.94.

**Grenze:** gemeldet wird nur, was in den Listen `WEGE` und `SERVER_WEGE`
steht. Ein Speicherweg, der dort fehlt, faellt nicht auf — **die Liste ist die
Pruefung**. Wer einen neuen Speicherweg baut, traegt ihn dort ein.

`data_check.js` stellt die dritte Frage. `wiring_check` fragt *kommt an, was
angetippt wird?*, `field_check` *liest überhaupt jemand, was eingegeben
wird?* — `data_check` fragt: **gibt es, was gelesen wird?**

Anlass war v31.78: der Blühkalender fragte seit jeher `s.bloom` ab, ein Feld,
das in **keiner** der damals 4'342 Arten vorkommt. Kein Absturz, keine Lücke im
Layout — nur eine Ansicht, die nie etwas zeigen konnte, mit einem Zähler
daneben, der brav `0` meldete.

Er arbeitet **dynamisch**, nicht per Textsuche: `window.DB` wird durch einen
Proxy ersetzt, der jeden Feldzugriff mitschreibt; danach läuft die App durch
alle elf Tabs und ein paar Fenster. Zwei Klassen im Bericht — ein Name, den
**kein** Datensatz kennt (Fehler), und ein optionales Feld, das nur manche
haben (kein Fehler). Dazu eine Deckungsliste: `.color` und `.alt` stehen nur
bei 22 % der Arten, `.care`/`.lightMin` bei 40 von 4'342.

**Zwei Grenzen:** gemeldet wird nur, was in diesem Durchlauf wirklich lief —
ein Zweig, den niemand betritt, fällt nicht auf. Und beim Bau war der erste
Anlauf falsch: die Array-Methoden waren ans **rohe** Array gebunden, `DB.filter`
lief am Proxy vorbei, und der Späher sah **3** Feldzugriffe statt 26'000. Wer
so ein Werkzeug baut, prüft zuerst, ob es überhaupt etwas sieht.

`wiring_check.js` prüft, was die anderen vier nicht sehen: die vier messen, wie
die App **aussieht**, dieser prüft, ob das Angetippte **ankommt**. Zwei
Richtungen, und die zweite ist die teurere:

1. **Knopf → Funktion.** Jedes `on*`-Attribut aller elf Tabs einsammeln, die
   aufgerufenen Namen ziehen, im Seitenkontext auflösen. Ein
   `onclick="gsMachWas()"` ohne Funktion sieht normal aus, misst sich normal
   und tut beim Antippen nichts.
2. **Funktion → Element.** Jede `getElementById('…')`/`querySelector('#…')` mit
   festem Namen gegen die ids, die im Quelltext wirklich entstehen. Getrennt
   ausgewiesen wird, ob der Zugriff **abgesichert** ist (`if (el)` → still und
   folgenlos) oder **ungesichert** (`.textContent` direkt am Ergebnis → wirft,
   und alles danach in der Funktion läuft nicht mehr). Nur das Zweite ist ein
   Fehler; genau so lag v31.40 im Argen.

3. **Benachrichtigungs-Ziele.** `GS_NOTIF_ZIELE` (31 Arten) bildet die Art
   einer Mitteilung auf eine Zielfunktion oder einen Tab ab — auch das eine
   reine Datenstruktur, die kein Blick aufs Dokument findet. Bis v31.81
   deckte der Router **sieben** Arten ab; alles andere ohne `link` landete
   bei `closeMainMenu();`, einem Tipp ins Leere. Beim ersten Durchgang meldete
   der Prüfstand prompt drei Zeilen, in denen ich selbst eine Zielfunktion
   erfunden hatte (`openSubscriptionModal` heisst `gsShowAboScreen`).
   **Neue Art? In `GS_NOTIF_ZIELE` eintragen** — sonst meldet er sie.

4. **Menü-Liste.** `MENU_ITEMS` (40 Einträge der Menü-Suche) trägt die Aktion
   als **Zeichenkette in einem Feld**, nicht als `onclick` am Element —
   Richtung 1 sieht sie deshalb nicht. Beim ersten gezielten Durchgang
   (v31.48) waren drei kaputt: sie sprangen auf einen Bildschirm und tippten
   dort ein Element an, das es nicht gibt. **Wer weitere solche Listen anlegt,
   muss sie hier eintragen** — was nur als Datenstruktur existiert, entzieht
   sich jeder Prüfung, die bloss das Dokument ansieht.

**Richtung 5 (seit v32.24): fuehrt ein DEEP-LINK irgendwohin?** Fuenf Stellen
erzeugen Links mit einem Anker (`gsSharePost`, `gsShareComment`, zwei
Like-Trigger in der DB, der Aufgaben-Cron). **Gelesen hat ihn bis v32.23
niemand** — `gsHandleShortcutUrl` schrieb `location.pathname` ohne Hash
zurueck, der Benachrichtigungs-Router schnitt ihn mit `.split('#')[0]`
ausdruecklich ab, und ein Element mit dieser id gab es ohnehin nicht.
„❤️ Anna gefaellt dein Beitrag" landete oben im Feed. **Ein Link, der oben auf
der Seite endet, sieht aus wie ein Link, der funktioniert hat.**

Der Pruefstand sammelt die erzeugten Anker-Arten aus `index.html`, den
Migrationen und den Edge-Functions und haelt sie gegen `GS_ANKER_ARTEN` —
**drei Klassen** wie in `backend_check`: gelesen · bewusst ohne Ziel (mit Grund
in `GS_ANKER_OHNE_ZIEL`) · unbegruendet ungelesen. Dazu ein lebender Fall, der
einen Beitrag wirklich in den Feed legt und die Markierung am Element prueft.

Zwei Regeln daraus:

- **Eine Zeitmessung ist keine Aussage.** Der erste Bau erkannte „kennt der
  Leser diese Art?" daran, ob er laenger als 300 ms wartete — `comment` fiel
  prompt durch, weil sein Datenbank-Blick ohne Netz sofort zurueckkam. Was
  geprueft werden soll, wird DEKLARIERT (wie `GS_NOTIF_ZIELE` seit v31.81),
  nicht am Laufzeitverhalten abgelesen.
- **Eine Gegenprobe, deren Aufbau still fehlschlaegt, sieht aus wie eine
  bestandene Gegenprobe.** Meine erste meldete gruen, weil das Skript, das die
  Anker-id entfernen sollte, nichts geaendert hatte. Nach jeder Gegenprobe
  nachsehen, ob der Zustand wirklich hergestellt wurde.

Und eine Falle aus derselben Sitzung, die jeden Pruefstand betrifft, der
Zustand im Browser setzt: **`socialPosts` ist ein `let` im Skript-Bereich und
steht NICHT auf `window`.** `window.socialPosts = […]` legt eine zweite,
unbenutzte Eigenschaft an; `renderSocialFeed` meldet danach „Noch keine Posts".
In `page.evaluate` ohne `window.` zuweisen.

**Richtung 6 (seit v33.60): ein Funktionsname als Zeichenkette in einem Feld.**
Dieselbe Klasse wie `MENU_ITEMS` und `GS_NOTIF_ZIELE`, nur verstreut: ein Ziel
steht als NAME in einem Feld (`verweis: { fn: 'openPlantDiary' }`,
`{ id: …, zu: 'closeDailyQuiz' }`, `tap: 'gsOpenSeedInventory'`) und wird
ueber `window[name]` gerufen; jeder Leser prueft `typeof` und tut sonst
**nichts**. Gemessen am 11.11.2026: der Kalender haengte an JEDE Scan-Zeile
einen Knopf „›" mit einer Funktion, die es nie gab — Richtung 1 sah es nicht
(im `onclick` steht `gsKalHin`, und das gibt es), `kalender_check` N1 auch
nicht (er fragte, ob der Verweis GESETZT ist). Die Felder werden nicht
aufgezaehlt, sondern **gefunden**: ein Feld gilt, sobald einer seiner Werte
eine Funktion der Seite ist — heute `fn` · `hol` · `html` · `tap` · `zu`,
58 Namen. Und seit v33.60 zaehlen die Benachrichtigungs-Ziele im Exit-Code
mit: „davon kaputt: N" stand dort bis dahin nur im Bericht.

> **Ein Fall, der fragt, ob etwas GESETZT ist, prueft die Vorlage** — eine
> Zeichenkette ist immer gesetzt. Wer einen Verweis prueft, loest ihn auf
> UND tippt den Knopf an (`kalender_check` N5: mit `gsKalHin`, der nichts
> mehr ruft, ist nur die zweite Haelfte rot).

**Richtung 3 (seit v31.98): geht das Fenster ueberhaupt auf?** Alle
Oeffner ohne Parameter (`open…` / `gsOpen…` / `show…` / `gs…Oeffnen` mit
`openModal(` — oder seit v33.60 `_gsNlOpen(` — im Rumpf; 59 statt 43) werden
**wirklich aufgerufen**. Zwei Regeln stecken drin, beide im
ersten Lauf gelernt: **Sperren werden erfuellt, nicht umgangen** (vier Oeffner
brechen ohne Anmeldung oder Admin-Rechte ab — das ist richtig), und
**bewusstes Ablehnen ist kein Fehler** — unterschieden wird daran, ob die
Funktion etwas *sagt*. Wer nichts oeffnet und nichts sagt, ist kaputt.

**Und eine Warnung zu den Beispieldaten:** im selben Lauf starb
`openErnteTracking` an `e.ts.slice(…)` — weil `_seed.js` eine Zahl schrieb, wo
die App einen ISO-String schreibt. Dahinter lag ein echter Fehler (der dritte
`s.bloom`, siehe v31.98), den `data_check` die ganze Zeit **nicht** sehen
konnte, weil die Zeile unerreichbar war. **Falsche Beispieldaten verdecken
echte Fehler und melden dabei gruen.**

**Richtung 2b (seit v31.95): Klassen-Ketten.** `getElementById` deckt ids ab.
Nicht abgedeckt war
`getElementById('x').querySelector('.y').textContent = …` — und genau daran
hingen **vier Bildschirme**: `.modal-title` gibt es in `#modal-recipe-detail`
nicht, die Zeile warf jedes Mal, und zwar **vor** `openModal`. „Bestätigte
Scans", „Supabase API-Key", das **Admin-Panel** und der Experten-Antrag
liessen sich dadurch gar nicht öffnen. Keine Fehlermeldung, kein leeres
Fenster — es passierte nichts. Gemeldet wird nur, was wirklich wirft: eine
Klasse, die in keinem `class="…"`, `classList.add` oder `className` vorkommt.

**Und die Lehre daraus, die über diesen einen Fall hinausgeht:** ein Fenster,
das sich nicht öffnet, sieht aus wie ein Knopf, den man danebengetippt hat.
Niemand meldet das als Fehler. Deshalb war dahinter ein zweiter Fehler
jahrelang unbemerkt — der Experten-Antrag, den niemand absenden konnte, wurde
auch nie abgeschickt, wenn man es doch tat.

**Die Grenzen, damit sie niemand neu entdecken muss:**

- Namen, die erst zur Laufzeit entstehen (`window[name]()`), findet er nicht.
- Richtung 2 liest den **Quelltext**, nicht das Dokument: die meisten ids
  entstehen erst beim Rendern, ein laufender Abgleich wäre lauter Falschalarm.
- Kommentare müssen raus, sonst meldet er die eigene Fehlerdokumentation als
  Fehler. Die naive Prüfung („steht ein `/*` näher als das letzte `*/`?")
  reicht nicht: Zeile ~29648 enthält `accept="image/*"` — das `/*` steht in
  einer **Zeichenkette** und schliesst nie, ab dort galt der halbe Rest der
  Datei als Kommentar und elf echte Funde verschwanden. Er führt deshalb beim
  Durchgehen Zeichenketten mit.

**Stand v32.84: die Liste ist leer** — der letzte Eintrag
(`admin-expert-select`) war die Rollenvergabe, die es in der App gar nicht
mehr gab. Wer sie wieder wachsen sieht, geht sie durch: die verbleibenden
**abgesicherten** Nachschlagungen (46 waren es in v31.46) sind
kein Fehler, sondern eine Arbeitsliste — und sie ist es wert, durchgegangen zu
werden. „Abgesichert" heisst nur, dass nichts abstürzt; es heisst **nicht**,
dass nichts fehlt. In v31.46 verbarg sich in dieser Liste der Pflanzenfriedhof:
der Knopf auf jeder Pflanzenkarte verschob die Pflanze korrekt, aber
`renderCemetery` schrieb in ein `#cemetery-list`, das es nicht gab — es gab
schlicht keinen Weg zurück. Jede Zeile einzeln prüfen: manche sind Reste
entfernter Oberflächen, manche eine **Funktion ohne Anzeige**.

**Und noch eine Lehre aus v31.46:** `scripts/_seed.js` legte die
Beispiel-Pflanzen unter `myPlants` ab — die App liest `ps_myplants`. Von v31.30
bis v31.45 haben deshalb *alle* Prüfstände eine leere Pflanzenliste vermessen.
Wer die Beispieldaten erweitert: **den Schlüssel gegen `index.html` prüfen**,
nicht gegen den Namen der globalen Variablen.

**Dieselbe Falle, eine Ebene tiefer (v32.46):** die drei Pflanzen trugen
`lastWatered`/`waterEvery` — Felder, die die App NIRGENDS liest; sie rechnet
Aufgaben aus `p.tasks[key] = {active, intervalDays, lastDone}`. Von v31.46 bis
v32.45 hatten die Beispielpflanzen deshalb KEINE Aufgaben: „Heute zu tun",
Faellig-Liste, Notizzettel und Glocke wurden in allen Pruefstaenden leer
vermessen. Richtiger Schluessel, falsche Felder. Seit v32.46 tragen sie echte
Aufgaben (eine ueberfaellig, eine heute, eine in Ordnung) — und der erste Lauf
danach meldete den Notizzettel, der 1 px ueber den Rand ragte. Wer
Beispieldaten anlegt, prueft die FELDER gegen die Lesestellen, nicht nur den
Schluessel.

> **Und den ZEIT-ANKER** (v33.02). Er stand als feste Zahl in `_seed.js`:
> `1756684800000` = **1. September 2025**. Gemessen am 08.09.2026 mit laufender
> Uhr waren damit alle zeitbezogenen Beispieldaten 374 bis 380 Tage alt — kein
> Messwert der letzten Woche (Diagramme leer), **9 Aufgaben ueberfaellig, 0
> heute faellig, 0 in Ordnung**, Sitzungs-Token 343 Tage abgelaufen. Die drei
> Zustaende, fuer die v32.46 die Aufgaben ueberhaupt erst eingebaut hat, kamen
> in 29 der 31 Pruefstaende nicht mehr vor. Der Anker folgt jetzt dem
> laufenden Tag; `kalender_check` und `sensor_check` bleiben unberuehrt, weil
> sie `clock.setFixedTime` VOR `addInitScript` rufen.
>
> **Viermal dieselbe Klasse, viermal durch Zufall gefunden** (v31.46, v32.46,
> v32.52, v33.02). `robust_check` „Beispieldaten“ misst deshalb nicht die FORM der
> Beispieldaten, sondern ihre WIRKUNG — neun Listen muessen in der laufenden
> App ankommen, und es muss mindestens eine ueberfaellige UND eine heute
> faellige Aufgabe geben. **Beispieldaten sind die Messgrundlage von allem:
> sind sie falsch, misst jeder Pruefstand etwas anderes als die Sache und
> meldet dabei gruen.**
>
> **Und sie muessen beim LETZTEN Fall noch da sein** (24.12.2026, brett 27f30859). Ein Fall, der abmeldet, raeumt sie, wie er soll, und alle Faelle danach auf derselben Seite
> laufen ohne: in `scan_check` 51 von 171 der Hauptliste und 43 von 47 des SL-Blocks, in `sensor_check` 35 von 99, jeder davon gruen. Mit den Daten blieben alle gruen; die Luecke
> hatte also nichts verdeckt, aber gemessen war es nicht. `scripts/_saat.js` stellt sie seither vor jedem Fall wieder her, und eine fehlende Liste ist rot.

> **Und dieselbe Frage stellt sich an JEDER Anzeige** (v32.87). Nach der
> Reparatur der Startkarte stand derselbe Fehler noch auf „Meine Pflanzen":
> die Kachel „HEUTE FÄLLIG" zeigte `allDue.length` (drei Tage, `d <= 2`),
> waehrend der Notizzettel daneben 9 zeigte — zwei Zahlen fuer dieselbe Frage,
> gleichzeitig sichtbar. Gefunden wurde es, indem ueber alle elf Tabs **jede
> sichtbare Zahl neben ihre Beschriftung** geschrieben wurde. **Eine
> Fehlerklasse ist erst geschlossen, wenn man sie GESUCHT hat** — nicht, wenn
> man einen Fall davon behoben hat.

> **Und die Zahl gehoert zum TITEL** (v32.85). `gsGetDueTasks` liefert
> bewusst drei Tage weit (`d <= 2`); wer davon `length` unter die Ueberschrift
> „Heute zu tun" schreibt, sagt etwas Falsches — der Notizzettel filterte an
> derselben Stelle laengst auf `days <= 0`. Eine Vorschau darf bleiben, sie
> muss nur sagen, dass sie eine ist.

**`kalender_check.js` (seit v32.46) haelt die eine Regel aus
`docs/KALENDER-V1.md` fest:** es gibt EINE Frage — „was ist an diesem Tag?" —
und EINE Funktion (`gsKalenderEreignisse`). Der Kalender, „Heute zu tun",
die Faellig-Liste, der Notizzettel und die Glocke sind Anzeigen derselben
Antwort; `gsGetDueTasks` ist ihre Sonderform fuer heute. Wer eine
Faelligkeit braucht, ruft eine der beiden — ein `getDaysUntilDue` in einer
neuen Anzeige ist ein Fehler. Die Uhr wird im Pruefstand GESTELLT
(`page.clock.setFixedTime`), kein Fall haengt am echten Datum. Drei
Reparaturen stecken drin, jede mit Gegenprobe: `gsSnoozeTask` schreibt
`snoozedUntil` statt `lastDone` zu faelschen (der Server-Cron kennt das
Feld erst nach `20260903_plant_tasks_due_snooze.sql`); `gsTagebuchAlle()`
liest Gartentagebuch UND Pflanzentagebuecher (`p.diary`) zusammen — bis
v32.45 sah das Gartentagebuch kein einziges Abhaken; und `MENU_ITEMS` ist
wie `socialPosts` ein Skript-Bereichs-Name ohne `window.` — ein Fall, der
`window.MENU_ITEMS` prueft, prueft eine Variable, die es nie gab.

**`ingest_check.js` (seit 05.09.2026) prüft die RECHNUNG des Empfängers
`device-ingest`, ohne Deno und ohne Datenbank.** Deno ist in dieser Umgebung
nicht installiert, die Edge-Function selbst läuft hier nicht. Deshalb steht
alles, was sich rechnen lässt, in `supabase/functions/_shared/ingest_regeln.mjs`
(reines ESM, von Deno und Node importierbar), und `device-ingest/index.ts`
ist nur der dünne Rand darum (Token, Insert, Antwort). Wer eine Regel des
Vertrags (`docs/GERAETE-VERTRAG.md`) ändert, ändert das Modul und den Fall —
nie nur die Edge-Function. Drei Regeln, die das Modul hält und die der
Primärschlüssel allein nicht hält: **eine falsche Uhr ist kein Grund zum
Verwerfen** (`age_s`, `raw.device_ts`, `clock: untrusted` — mit `on conflict
do nothing` überlebte von `ts=1970` nur die erste Zeile), **ein Zeitstempel
in der Zukunft ist eine falsche Uhr**, und **abgelaufene Befehle werden nie
gesendet**. Die Edge-Function und die zwei Migrationen vom 05.09.
(`device_daily`, `device_alerts_cron`) sind **nicht ausgeführt** — wer das
schreibt, sagt es dazu.

**Und eine Falle aus derselben Sitzung (v32.61), die jeden Prüfstand mit
gestellter Uhr betrifft:** `_gsAnkerWarten` rechnete seine Frist mit
`Date.now() > bis`. Unter `page.clock.setFixedTime` steht `Date.now()`
still, und für ein Element, das nie kommt (der Fall „entferntes Gerät"),
lief die 150-ms-Schleife **endlos** — `sensor_check` hing 23 Minuten, ohne
rot zu werden. Die Frist zählt jetzt Versuche. **Eine Frist, die die Uhr
fragt, ist eine Annahme darüber, dass die Uhr läuft** — in jedem Seed-
Prüfstand tut sie das nicht. Wer eine Wartefunktion baut, zählt Versuche
oder nimmt `performance.now()`, das die Prüfstände nicht stellen.

**`sensor_push_check.js` (seit 06.09.2026) prüft den zweiten Empfänger-Rand:
`sensor-push`.** Anlass: die Brücke `push_send_log → notifications` (v30.80)
läuft in EINE Richtung — eine Inbox-Zeile wird nie zum Push, und §11.3j
hatte am Vortag das Gegenteil behauptet (nachgemessen: ein `grep` über alle
Edge-Functions, ein Leser, `stripe-webhook`). Dieselbe Bauform wie
`ingest_check`: die Rechnung in
`supabase/functions/_shared/sensor_push_regeln.mjs`, die Edge-Function ist
der Rand. Drei Regeln, die das Modul hält: **je Meldung und Abonnement
höchstens ein Versuch** (der Marker ist das Protokoll,
`payload_meta.notification_id` + `subscription_id`), **stumm wird
protokolliert und nicht nachgeholt**, und **eine Inbox-Zeile bleibt eine** —
die Brücke prüft denselben Schlüssel (`BRIDGE_MARKER`), und Fall 8 liest die
Migration, damit Reparatur und Prüfung dieselbe Regel haben (v32.16). Wer
eine weitere Push-Quelle baut, die schon eine Inbox-Zeile hat, setzt diesen
Marker — sonst steht die Meldung zweimal in der Inbox. Und wer eine
Behauptung über einen Server-Weg schreibt, misst ihn (`grep`, `cron.job`,
nur lesend) — der Satz vom 05.09. klang richtig, weil die Brücke existiert,
nur in der anderen Richtung.

**Seit v32.62 ist Stufe 1 auch in der App: Koppeln und Cloud-Abgleich.**
`gsGeraetKoppeln` erzeugt das Token in der App und schickt NUR den SHA-256
(`token_hash`) per Upsert in `devices`; das Token steht einmal in der Kachel
und nirgends sonst (`_gsMwTokenEinmal`, Arbeitsspeicher). Eine Antwort mit
0 Zeilen ist keine Kopplung (`_gsSchreibOk`). `gsGeraeteCloudAbgleich` holt
Status und `device_readings` und gibt sie durch denselben einen Weg —
`_gsMesswerteAnhaengen(g, liste, {quelle:'cloud', pending:false,
status_belassen:true})`; wer einen weiteren Server-Weg baut, nimmt dieselben
Optionen (sonst zählt der Deckel eine Cloud-Kopie als unersetzlich, oder eine
Nachlieferung macht aus `lost` ein `active`). Und **eine Instanz je Alarm:**
`gsSensorAlarmeMelden` lässt Geräte mit `cloud_id` aus, der Server meldet.
Die drei Fälle in `sensor_check` (Koppeln · Cloud-Abgleich · Alarm-Instanz)
stellen den Server (`sbFetch`) mit Ja, Leer und Nein — ein Fall, der nur das
Ja kennt, prüft nicht, was bei Nein passiert.

**Und die Lücke, die v32.62 dabei aufgerissen hat (v32.63, §11.3m):** die App
liess Alarme gekoppelter Geräte aus, „weil der Server meldet" — der Server
kannte die Regeln aber nicht (sie lagen nur in `gs_geraete_regeln`). Nirgends
gemeldet, Fall grün. Seither geht eine Regel am gekoppelten Gerät auf den
Server (`_gsRegelHochladen`, Upsert `device_rules` mit derselben Id,
`cloud_ok` nur nach `_gsSchreibOk`), und **die App lässt eine Regel nur
aus, wenn `r.cloud_ok === true`** — sonst meldet sie weiter selbst. Wer
eine Zuständigkeit an den Server abgibt, hängt das Auslassen an den
Nachweis, nie an die Absicht; und ein Fall, der nur „meldet nicht" kennt,
braucht die Gegenrichtung „meldet doch, wenn der andere es nicht kann".
Seit v32.64 kommt die Rückrichtung dazu: der Abgleich liest `device_rules`
zurück (`last_fired_at`, `enabled`), und eine Regel, die dort war und weg
ist, trägt `cloud_geloescht` — sie wird NICHT neu hochgeladen (sonst machte
der Nachzieh-Schritt jedes Löschen alle fünf Minuten rückgängig). Und
Pausieren (`gsGeraetPausieren`) ist ein PATCH mit `_gsSchreibOk`: lokal wird
erst nach der Bestätigung umgestellt.

**`backup_check.js` (seit v33.26) fragt zwei Dinge, die nie jemand gemessen
hat: WANN ist ein automatisches Backup faellig, und WELCHES ueberlebt die
Aufbewahrung?** Bis v33.25 gab es fuer die erste Frage ZWEI Regeln, die
auseinanderliefen — `auto_daily` nach dem Kalendertag (UTC gerechnet),
`auto_periodic` nach reiner Zeit (> 3 h) — und **keine fragte, ob sich etwas
geaendert hat.** Wer die App offen liess, bekam alle drei Stunden eine Kopie
desselben Zustands; wer kuerzer als fuenf Minuten da war, bekam gar nichts
(der Traeger ist ein 5-Minuten-Intervall). Seit v33.26 gibt es
**`_gsSnapshotAutoFaellig()`** — eine Regel mit immer einem GRUND, auch wenn
nichts faellig ist, und der Tag ist der **lokale** (`_gsDayKey`): fuer eine
Person in der Schweiz wechselte der UTC-Tag um 01:00/02:00 Ortszeit, das
„Backup von heute" war dann eines von gestern Abend. Wer einen neuen Anlass
braucht, nimmt einen der fuenf Namen, die der CHECK auf `user_state_snapshots`
kennt (`auto_daily · auto_periodic · pre_migration · manual · pre_logout`) —
ein neuer Name ist ein Insert, den der Server ablehnt.

Die zweite Frage hat einen Befund: **`manual` war in der Aufbewahrung nicht
geschuetzt.** `fn_cleanup_user_snapshots` (v29_28) haelt die 6 neuesten plus
den je neuesten `pre_migration` / `auto_daily` / `pre_logout` — ausgerechnet
der Stand, den eine Person selbst angelegt hat, fehlte. Mit „Update ohne
Klick" (v33.25) entsteht je Auslieferung ein `pre_migration`; am 10.09.2026
waren das vierzehn an einem Tag. Die Migration
`20260912_snapshot_retention_manual.sql` schliesst das und ist **nicht
angewandt** — der Pruefstand rechnet sie in einem lokalen Postgres nach, mit
Reproduktion (alte Fassung frisst das `manual`) und Gegenprobe.

> **Ein Stempel „zuletzt gesichert" ist eine Aussage — er gehoert hinter einen
> wirklichen Schreibvorgang** (v33.59). `gsCloudSync` stempelte
> `gs_sync_last_push` nach JEDEM Flush, auch wenn nichts hochzuladen war.
> `_gsSnapshotAutoFaellig` und `_gsUpdateSichern` lesen den Stempel als „seit
> dem letzten Backup wurde etwas gepusht" — angemeldet hielt die App damit
> jeden Stand fuer geaendert, und je Auslieferung entstand eine Sicherung ohne
> Aenderung; die Regel aus v33.26 wirkte nur ABGEMELDET. Gefunden hat es der
> erste Lauf, in dem die Beispieldaten wirklich anmelden (§7.1): solange jeder
> Pruefstand eine abgemeldete App vermass, lief der Flush nie. Der Stempel
> kommt jetzt nur nach einem wirklichen Hochladen (oder wenn er noch fehlt);
> `backup_check` zaehlt dafuer die Schreibvorgaenge nach `user_plants` /
> `user_gardens` / `user_app_state`. **Ein Pruefstand, der einen Zustand nie
> herstellt, in dem die App im Betrieb fast immer ist, hat den Betrieb nicht
> gemessen.**

**`quiz_gen_check.js` (seit v33.29) fragt, was vor `quiz_check` kommt: WOHER
kommen die Fragen, und was laesst sie hinein?** Drei Regeln, die ueber das Quiz
hinausgehen:

- **Eine Kategorie ist ein EINTRAG im Vokabular, keine Prompt-Zeile.** Gemessen
  am 14.09.2026: die eine Zeile unter der Frage zeigte den rohen Slug, und
  dafuer gab es DREI Quellen — der Prompt des Generators (6, englisch), die
  Live-Tabelle (23, zweisprachig) und `GS_QUIZ_FALLBACK_POOL` in der App (13,
  deutsch, ueber `_gsQuizToSupaShape` an derselben Anzeige). **35 Slugs**,
  darunter `pilz` neben `pilze`. Wer eine Kategorie braucht, nimmt
  `_gsQuizKatLabel(slug)`; unbekannt ergibt **leer**, nie der Slug. Dieselbe
  Antwort wie `GS_EVENTS` (v33.11): ein Eintrag oder es geht nicht durch.
- **Eine Dublettenpruefung muss auch SICH SELBST sehen.** Die alte Pruefung
  baute ihre Menge einmal aus der Datenbank und zog sie beim Einfuegen nie
  nach — zwei gleiche Fragen aus EINER KI-Antwort kamen beide durch.
  `quizStapelFiltern` nimmt jeden angenommenen Schluessel sofort auf. *Ehrlich
  dazu: die zwei Dubletten im Bestand stammen NICHT daher* (beide 29.04.2026,
  Massen-Import ohne jede Pruefung) — das Loch hat noch nie zugeschlagen.
- **Ein Vorrat ist eine ZAHL mit drei Zustaenden.** 181 Fragen frei, Zulauf 12
  je 35 Tage (`knowledge-growth-daily` rotiert 35 Themen), Verbrauch 1 je Tag →
  `-0,657/Tag` → erschoepft am **16.06.2027**, danach wiederholt
  `fn_get_daily_quiz` ueber ihren Rueckfall, ohne dass etwas meldet. `quizVorrat`
  gibt nie `0` fuer „keine Daten", sondern `null` mit Grund.

**Die zwei Listen (Modul und App) bindet der PRUEFSTAND.** Fall „Ein
Vokabular" liest beide und verlangt dieselben Kategorien, denselben Alias, je
einen `_t`-Schluessel **und denselben deutschen Text** an Tabelle und Aufrufort
— dieselbe Regel wie in `i18n_check`. Wer eine Kategorie hinzufuegt, aendert
das Modul, die App und `GS_I18N_JS_STRINGS`; wer eine vergisst, sieht es beim
naechsten Lauf.

> **Wer eine Liste von Englisch auf Deutsch umstellt, uebernimmt damit die
> UMLAUTE** (v33.29). Das alte Kategorien-Vokabular war reines ASCII-Englisch
> (`identification|toxicity|…`) und konnte gar nicht an einem Umlaut
> scheitern. Das neue ist deutsch in ASCII-Umschrift (`kueche`, `bestaeuber`)
> — und ein Modell, das auf Deutsch schreibt, liefert `küche` und `bestäuber`.
> Ohne Falten haette das jede solche Zeile verworfen, im schlimmsten Fall
> **12 von 12 eines Laufs**, waehrend die Antwort `ok: true` meldet. `quizKategorie`
> und `_gsQuizKatLabel` falten deshalb beide `ä/ö/ü/ß`, und ein Fall prueft,
> dass sie es GLEICH tun. **Die Verschaerfung kam nicht aus dem alten Code,
> sondern aus der eigenen Aenderung.**
>
> **Und der Fall hat den ENTWURF korrigiert, bevor es Code gab** (v33.29).
> Meine erste Alias-Tabelle deckte **34 von 35** Slugs — `season` fehlte, und
> das sind 21 der 215 Fragen. Auf dem Bildschirm waere bei jeder fuenften Frage
> die Kategoriezeile leer geblieben, ohne dass etwas meldet. Gefunden hat es
> nicht das Lesen, sondern ein zwanzigzeiliges Skript, das die GEMESSENEN Slugs
> gegen die Tabelle haelt. **Ein Fall, der schon den Entwurf korrigiert, ist
> der richtige Fall** — und eine Liste, die man von Hand aus dem Kopf schreibt,
> ist nie vollstaendig.

**Seit v33.28 prueft `quiz_check` auch „Ueben"** — Lernkarten mit fuenf
Leitner-Boxen neben der Tagesfrage. Vier Regeln, die ueber das Quiz hinausgehen:

- **Eine Karte wird nie auf einem FEHLENDEN Feld gebaut.** `dqBuildQuestion`
  faellt bei Saison und Standort auf einen Vorgabewert zurueck
  (`sp.season || 'Ganzjaehrig'`); gemessen 12.09.2026: `season` bei 2'902 von
  4'337, `habitat` bei 3'386. Fuer ein Tagesquiz ist das ein Rueckfall, fuer
  eine Lernkarte waere es Auswendiglernen eines leeren Feldes (1'435 bzw. 951
  Eintraege). `_gsTrainingTypOk` ist die Regel; wer einen Fragetyp hinzufuegt,
  traegt sein Pflichtfeld dort ein.
- **Was die Daten nicht hergeben, wird nicht versprochen.** Die Artenliste hat
  KEIN Bildfeld (27 Felder) — „Ueben" uebt Wissen, nicht Bilderkennung, und die
  erste Zeile im Fenster sagt das. Dasselbe Muster wie `gsAROpen` (v33.05).
- **Ein Feld namens `warning` ist nicht immer eine Warnung.** Bei 1'612 von
  2'927 Eintraegen steht dort das Gegenteil („Keine bekannten Risiken"); ein ⚠️
  davor macht daraus einen Alarm, der keiner ist. `_gsWarnungEcht` trennt das.
  **Und vor dem Ausweiten wurde nachgesehen:** die vier anderen
  „⚠️ + warning"-Stellen lesen Rezepte und die Wissensdatenbank, nicht die
  Artenliste.
- **Ein Zustand muss in BEIDE Blobs.** Es gibt den Sync-Blob
  (`_gsBuildStateBlob`) und den Snapshot. Der Rueckweg (`stateMap`) hatte
  `dq_training` sofort, der Hinweg nicht — dann reist ein Wert nur im Backup und
  geht beim gewoehnlichen Geraetewechsel verloren.

> **Und eine Gegenprobe, die zuerst nichts gemessen hat.** Der Deckel-Fall gab
> allen Karten dasselbe Faelligkeitsdatum — damit sind „hoechste Box zuerst" und
> „aeltestes Datum zuerst" DIESELBE Reihenfolge, und die umgedrehte Regel blieb
> gruen. **Ein Fall, dessen zwei denkbare Regeln zufaellig dasselbe Ergebnis
> liefern, prueft keine von beiden** — die Daten muessen die Regeln
> auseinanderziehen (Box 5 mit dem neuesten Datum, Box 1 mit dem aeltesten).

**Seit v33.30 ist Lina GEERDET — und die Regeln gelten fuer jeden kuenftigen
Freitext-Weg.** Gemessen: `getSmartAnswer` (der Offline-Chat) hatte seit
v32.96/98/99 eine Notfall-Erkennung in vier Sprachen und erdete jede
Artenauskunft an `_gsArtAnzeige`; **Lina hatte davon nichts** (0 Treffer auf
„notfall" in `gsLinaSend`, 0 auf `DB` in `gsLinaContext`).

- **Eine falsche Erdung ist schlechter als keine.** Der Vergleich aus
  `getSmartAnswer` nimmt IRGENDEIN Wort eines Namens — „Meine Tomaten haben
  braune Blätter" ergab die **Braune Krustenflechte**, „echte Kamille" die
  **Echte Engelwurz**. Wer einen Freitext erdet, nimmt `_gsArtenTreffer`.
- **Bei mehreren Arten wird KEINE ausgewaehlt**, und **der Umgangsname zieht
  seine Familie mit**: „Ist Holunder essbar?" traf erst nur den einen Eintrag,
  der so heisst (tox 2, essbar) — die Liste fuehrt **18 Sambucus-Eintraege bis
  tox 4**. Gefragt wird, ob die Arten sich EINIG sind: ja → erden; nein →
  genau das sagen. Dieselbe Lehre wie `_gsVorsichtigste` (v32.43).
- **Stand der VOLLE Name nicht in der Frage, gibt es keine Zusage.** „Kann man
  Wiesenpilze essen?" traf ueber die Deklinations-Regel den „Perlweissen
  Wiesenpilz" — eine Zusage „nicht giftig, essbar" auf eine Frage nach einer
  ganzen Gruppe.
- **Ein Notfall-Vokabular, nicht zwei.** `_gsNotfallStufe` ist aus
  `getSmartAnswer` herausgeloest; beide Chats rufen es. Die Nummer kommt VOR
  dem Doppel-Send-Riegel (sonst verschluckt eine laufende 45-s-Anfrage sie) —
  und **der Fehlalarm nimmt der Person die Antwort nicht weg**: „mon chat peut
  manger cette plante ?" liest die Erkennung als dringend, bekam aber sonst
  NUR die Nummer. Nummer zuerst, Antwort trotzdem.
- **Eine Nummer, die im Verlauf steht, ist noch keine Nummer auf dem Bildschirm** (v33.139). Seit v33.116 lag „👤 Profil" ueber dem
  Verlauf, und Senden schloss es nicht: bei „Mein Kind hat Tollkirschen gegessen!" stand die 145 im Gespraech und nirgends zu sehen. Und auf
  kleinen Telefonen (320×568, 360×640) rollte der Verlauf bis „Lina denkt nach…", die 145 stand auch ohne Profil ueber dem Rand. Gemessen
  wird jetzt an den drei Ziffern selbst (`elementFromPoint`), solange Lina rechnet, in einem niedrigen Fenster und ohne Netz. **Wer prueft,
  ob etwas DASTEHT, prueft den Text; wer prueft, ob jemand es SIEHT, prueft die Stelle auf dem Bildschirm** — am kleinsten, nicht am eigenen.
- **Eine Sicherung, die nur `\bessbar\b` sucht, sichert nichts.** Von elf
  realistischen Bejahungen traf sie fuenf; „eine **essbare** Pflanze" und „du
  darfst ihn essen" fielen durch. Wortstamm statt Wortgrenze, und die
  Verneinung nur im SELBEN Satz.

> **Und was von `getSmartAnswer` kommt, ist nicht automatisch geerdet**
> (v33.30). Die Offline-Antwort holte den groben Vergleich zurueck, den dieser
> Schnitt gerade als unbrauchbar gemessen hatte — **der eigene Fehler durch die
> Hintertuer**. Seine Artkarte gilt nur, wenn `_gsArtenTreffer` dieselbe Art
> nennt.

> **Eine Sicherung wird mit den Saetzen gemessen, die wirklich vorkommen**
> (v33.32). `_gsLinaSicherheit` (die EINZIGE Rechnung gegen eine falsche
> Essbarkeits-Zusage) suchte ganze Woerter. End-to-end gegen die echte
> Artenliste gemessen: **8 von 9** realistischen Zusagen ueber einen
> Knollenblaetterpilz (tox 5) kamen ohne Warnung durch — „kannst du roh
> essen", „Speisepilz", „eignet sich zum Kochen", und **fr/it/en 3 von 3**
> (dieselbe Klasse wie v32.99). Jetzt Staemme plus ein Verzehr-Verb in der
> Naehe einer Zustimmung. **Und der Fall traegt die GEMESSENEN Saetze, nicht
> ausgewaehlte** — ein Fall, dessen Satz den Treffer schon enthaelt, prueft
> die Vorlage und nicht die Ware.

> **Die Gegenprobe kennt, was Lina kennt — und was sie schreibt** (v33.74, Brett
> 6bbf). `_gsLinaSicherheit` sah nur die Arten der FRAGE: „Kann ich Lilli essen?"
> (Lilli = das eigene Maiglöckchen) und „Die Beeren der Eibe kannst du essen." (die
> Art steht erst in der Antwort) liefen ohne Warnung durch. `_gsLinaTrefferMitPflanzen`
> nimmt die Arten eigener Pflanzen dazu, die die Frage beim Namen oder Spitznamen
> nennt — auch bei ausgeschaltetem Einblick, denn die Pruefung laeuft auf dem Geraet.
> Eine Art aus der ANTWORT zaehlt nur mit ganzem Namen oder Binomen im bejahenden
> Satz: ueber die Deklinations-Regel und den Familien-Zug von `_gsArtenTreffer`
> warnte „Ja, Petersilie ist essbar." vor der Hunds-Petersilie (gemessen an 22
> Saetzen, Brett 6bbf). **Wer eine Warnung erweitert, misst sie zuerst an harmlosen
> Saetzen.**

> **An der Sicherheitslinie zählt kein Nettogewinn — die Basis ist das Orakel** (v33.79, Lina 11 neu;
> Brett 288f). Die erste Fassung von Lina 11 (v33.76, vor dem Merge zurückgenommen) gewann viel: die Zusagen
> stiegen von 44 % auf 68 %, die Fehlalarme fielen von 18 auf 5. Elf Zusagen aber, die die Basis warnte, waren still
> („Ja, Aronstab kannst du essen.", „Geniess die Beeren der Eibe!"), denn ihr eigenes Mass „15 von 15“ stammte aus
> den eigenen Sätzen. Jetzt gilt: Die Erkennung der Basis (`imSatz`) bleibt, und alles Neue kommt DAZU — deklinierte
> Namen (`_gsLinaGiftGenannt`) und alle eigenen Pflanzen der Frage. Gemessen wird mit einem Orakel über ALLE Namen der
> Artenliste in sechs Formen; die Liste „nur die Basis warnt“ ist leer. Eine Warnung wegnehmen darf nur eine enge,
> benannte Ausnahme (Pflege in drei Formen; ein Gegensatz-Satz, dessen zustimmender Teil eine andere Art nennt). Drei
> Fallen aus dem Bau: (1) Ein Namensmuster darf nur ein GEPRÜFTER Eintrag mit genau diesem Namen sperren, nie ein
> Einlese-Rumpf und nie ein Klammer-Zusatz. „Kreuzdorn“ und „Hahnenfuß“ waren so gesperrt. (2) `gsAutoFillLookalikes`
> füllt `lookalike` zur Laufzeit mit Vorlagen (`_lookalike_tpl`). Wer „Rumpf“ an leeren Feldern erkennt, misst vor der
> Füllung etwas anderes als danach. Ein Messlauf wartet auf `_lookalike_tpl`. (3) Ein kurzes Giftmuster IN einem
> längeren harmlosen Namen („narzissen“ in „Narzissen-Scheidling“, „tintling“ in „Schopf-Tintling“) meint nicht die
> giftige Art. Die Hülle des harmlosen Namens deckt es ab, und die Basis warnte dort auch nicht. `sensor_check`
> „Lina 11 · Gift-Gegenprobe (kg)“ trägt das Orakel im Kleinen (312 giftige Namen in zwei Formen).

> **Eine Ausnahme an der Sicherheitslinie nennt, was sie wegnimmt — und jede Regel sieht den Satz so, wie er
> geschrieben ist** (v33.81, Lina 12; Hold-out zu #353). Die Trennung an „und“/„aber“ riss Subjekt und Prädikat
> auseinander. „Die Herbstzeitlose ist aber ebenfalls essbar.“ und „Herbstzeitlose und Bärlauch sind essbar.“ blieben
> in Basis und (kg) still. Seither erbt ein zustimmender Teil ohne eigenes Subjekt die Arten des nächsten Teils
> davor (F), und eine Aufzählung ohne Prädikat gehört zum Subjekt des nächsten Teils (K). Drei enge Ausnahmen nehmen
> eine Warnung der Basis weg, je mit Messung:
> - „Verzehr … vermeiden“ ist keine Zusage (E);
> - „Geniess den Garten“ ist kein Essen (G);
> - ein Gegensatz ohne Gegensatzwort („Der Kerbel ist essbar, der Gefleckte Schierling giftig.“) wird wie C gelesen (C2).
>
> Vier Fallen aus dem Bau:
> 1. **Eine Verneinung ist ein ganzes Wort.** `nie\b` in NEIN las „Rote Ross**kastanie**“ als „nie“. Der Satz galt
>    als verneint, und die giftige Art warnte nie. Lina 11 nannte dafür einen falschen Grund (N).
> 2. **Ein Giftwort als Aussage steht unflektiert** („… giftig“, „hochgiftig“). „Giftiger Häubling“ ist ein Name;
>    wer `giftig` als Teilwort sucht, liest ihn als Warnung.
> 3. **`_gsLinaNorm` macht aus „Herbst-Zeitlose“ zwei Wörter.** Eine Regel, die ein Wort als Objekt erkennt
>    („Geniess den Garten“), prüft am ROHEN Text, sonst wird „Geniess Herbst-Zeitlose im Garten!“ still.
> 4. **Ein Pflanzenteil ist das ganze Nomen.** „Himbeeren“ enthält „beere“ und ist doch eine andere Pflanze.
>
> Gemessen: Orakel über alle Namen in sechs Formen, „nur Basis“ 0. Dazu Vorlagen je Regel in beiden Richtungen über
> 312 giftige und 404 harmlose Namen. Jede der Ausnahmen ist einzeln gezählt (`sensor_check` „Lina 12 ·
> Gift-Gegenprobe (kj)“, 16 Gegenproben).

> **Eine Regel, die erbt, erbt auch die Ausnahmen der Basis** (v33.82, Lina 13 (km); Hold-out zu #355). F erbte die Art in
> „… und kann bedenkenlos im Garten bleiben.“ — dort steht nur der schwache Stamm „bedenkenlos“, kein Wort vom Essen. Eine
> GEERBTE Art zählt seither nicht vor einer Standort- oder Pflege-Handlung (`nurPflegeGeerbt`, `PFLEGE_STANDORT`). Was die
> Basis warnt, bleibt; es ist also keine neue Ausnahme an der Sicherheitslinie. Und die Lücke zwischen Stamm und Handlung ist
> eine ORTSANGABE, kein beliebiges Wort: Mit `(?:\S+ ){0,3}` wurde „… in kleinen Mengen unbedenklich, solange du gesund
> bleibst.“ still (Gegenprobe M02). `sensor_check` „Lina 13 · Pflege-Sätze (km)“, vier Gegenproben.

> **Ein Rückfall, der aus einem Ort eine Art macht, braucht eine geschlossene Wortliste** (v33.82, Lina 14 (kn); Brett
> 5929). „Kann ich die Beeren auf dem Balkon essen?“ nennt keine Pflanze; dort steht eine Tollkirsche. Seither warnt ein
> zustimmender Teil ohne Namen über den Ort der Frage (`_gsLinaGiftGenannt(text, {ort})`, `_gsLinaPflanzenInFrage(frage, max,
> ort)`). Die erste Fassung fragte nur „nennt der Teil eine Art der Liste?“ — und warnte bei 2'323 harmlosen Namen im Genitiv:
> „Die Blätter des Bärlauchs sind essbar.“ nennt für die Liste keine Art, für einen Menschen schon. Darum zwei Tests, die NICHT
> die Liste fragen: Die Frage trägt nur Wörter aus `GS_LINA_ORT_FREI` (`_gsLinaOrtFrageFrei`, auch klein getippt), und die
> Antwort schreibt bis zum zustimmenden Teil kein anderes Wort gross (`_gsLinaOrtOhneNamen`) — ausser einer giftigen Art, die
> sie selbst nennt. **Wer prüft, ob ein Text etwas nennt, prüft gegen das, was ein Name sein KANN, nicht gegen das, was die
> Liste kennt.** Gemessen mit einem Orakel MIT Garten: „nur ohne Ort“ 0, bei harmlosen Namen 0 neu (`sensor_check` „Lina 14“).

> **Ein Verneinungsstamm verneint nicht immer das Essen — und eine Erweiterung, die nur ADDIEREN darf, läuft als zweiter
> Durchgang** (v33.83, Lina 15 (ko); Hold-out zu (kj)). „Keine Sorge, die kannst du essen.“, „… zu essen ist kein Problem.“ und
> „nicht giftig, du kannst sie essen“ waren still: NEIN sah „kein“ und „nicht“, und die Entwarnung selbst war die falsche Zusage.
> Statt die Regel der Basis umzubauen, liest `_gsLinaSicherheit` eine Antwort, in der es nichts fand, ein ZWEITES Mal — mit den
> Wendungen aus `GS_LINA_NEIN_ROLLE` als „ja“ (`_gsLinaOhneNeinRolle`). So bleibt der erste Durchgang Byte für Byte der alte, und
> „was die Basis warnt, warnt weiter“ gilt durch den Bau, nicht nur durch die Messung. Zwei Grenzen machen es sicher: Ersetzt wird
> nur in einem Satz, in dem danach KEINE echte Verneinung mehr steht („Keine Sorge, essen solltest du sie aber nicht.“ — das „aber“
> trennt den Teil vom „nicht“), und eine Wendung reicht nie über einen Zeilenumbruch. Eine Wendung wird zu „ja“, nicht zu
> nichts: „Die Tollkirsche zu essen ist kein Problem.“ hat sonst kein Zusage-Wort mehr (Gegenprobe K03). Gemessen: Vorlagen über
> 312 giftige Namen 0 → 311 je Wendung (de/en/fr/it), beide Orakel unverändert (`sensor_check` „Lina 15“, fünf Gegenproben).

> **Ein kurzer Name zählt wie ein langer, wenn die Liste ihn nur für Gift kennt — aber nur ausserhalb eines ganzen Namens**
> (v33.84, (ku); Brett 9c9c). Das letzte Wort eines mehrteiligen Namens galt allein erst ab zehn Zeichen. 18 Namen giftiger
> Arten waren kürzer („Goldregen“, „Germer“, „Nieswurz“, „Akelei“, „Buchsbaum“, „Clivia“ …). Die Gegenprobe erkannte sie in
> keiner Form, auch nicht als „Goldregen-Samen“, und der Scan-Chat liest die Frage nur über `_gsArtenTreffer` und sah sie
> ebenso wenig. Seither gilt ein Wort ab fünf Zeichen allein, wenn jeder geprüfte Eintrag damit giftig ist (`GS_LINA_KURZ_MIN`,
> `_gsLinaGiftArten().kurz`; dieselbe Menge liest `_gsArtenTreffer`, also auch die ARTEN-Zeile). Drei Grenzen:
> - Ein Wort, das im Eintrag klein steht, ist ein Zusatz („Echter Oleander weiss“).
> - Ein Wort, das auch etwas anderes meint, steht in `GS_LINA_KURZ_KEIN_NAME`: „Zwerg“, „zeitlose“ („ein zeitloses Rezept“),
>   „Rosenbaum“ (im Garten meist ein Rosenstämmchen mit essbaren Blüten).
> - In `_gsArtenTreffer` zählt ein kurzes Wort nur AUSSERHALB eines ganzen Namens, den der Text nennt, und ausserhalb der
>   Hüllen der Gift-Gegenprobe (kg). Die längsten Namen werden zuerst ausgeblendet, sonst zerschneidet „Schafgarbe“ die harmlose
>   „Nieswurz-Schafgarbe“, bevor sie weg ist; die Hülle kennt auch die Mehrzahl („Nieswurz-Schafgarben“).
>
> Die dritte Grenze hat erst das Orakel gefunden, kein Fall: Die Gift-Gegenprobe kannte die Hülle (kg), `_gsArtenTreffer` nicht.
> Die erste Reparatur blendete nur den Namen in der Grundform aus, und das Garten-Orakel (Mehrzahl) fand dieselbe Lücke ein
> zweites Mal. **Wer eine Regel an zwei Lesern einführt, misst beide gegen dieselbe Liste — und nimmt im zweiten Leser
> dieselbe Regel, nicht eine Nachbildung.**
> Gemessen: 16 Wörter 0 → 6 von 6 Zusage-Formen, beide Orakel und die 42 Vorlagen aus (ko) identisch mit der Basis
> (`sensor_check` „Lina 15b“, neun Gegenproben).

> **Eine Zusage braucht kein Ess-Wort — die Frage trägt es; und eine Sprache ohne Nein macht jede Ablehnung zur Warnung**
> (v33.92, (kv); Hold-out zu (ko)). Still blieben „Ja, iss sie ruhig.“, „Ja, das geht.“, „Die sind ein Genuss.“ und die Fremdsprachen
> („Sì, puoi mangiarle.“, „Sí, puedes comerlas.“, „Tu peux manger …“): 0 bis 1 von 312 giftigen Namen. Ein dritter Durchgang
> (`vDurchgang`, Regeln einmal gebaut in `_gsLinaVRegeln`) liest eine stille Antwort noch einmal. Er kennt Verben samt Pronomen und
> Konjugation in vier Sprachen, das Passiv („se mange“), einen Befehl zum Essen und Wörter vom Geschmack. Fragt die FRAGE nach dem
> Essen, zählt auch ein „Ja“ im ersten Satz („Ja, das geht.“, „Certo!“); die Frage reist dafür im Treffer mit (`treffer.frage`,
> `treffer.text`). Was die Basis warnt, warnt weiter, durch den Bau. Umgekehrt kannte die Basis kein spanisches Nein und kein
> englisches „can't“: „… no es comestible.“ und „No, you can't eat it.“ warnten bei jedem giftigen Namen. Diese Fehlalarme nimmt EINE
> geschlossene Form weg (`_gsLinaReineAblehnung`): eine Antwort, die GANZ aus festen englischen oder spanischen Ablehnungs- und
> Giftsätzen besteht. Fünf Fallen aus dem Bau:
> 1. **Ein Giftwort im NAMEN ist keine Aussage.** „Giftiger Häubling“ machte die Frage nach ihm zu einer Frage nach Gift. Der dritte
>    Durchgang liest ein deutsches Giftwort nur am Wortende („… giftig“, „hochgiftig“).
> 2. **Eine Ausschluss-Regel, die vorsichtig klingt, kann die gefährlichste sein.** Die erste Fassung schloss Fragen nach schon
>    Gegessenem aus. Gerade dort schadet eine Warnung nie: „Ich habe Tollkirschen gegessen, kann ich noch mehr essen?“ → „Ja, das
>    geht.“ wäre still geblieben. Die Regel ist gestrichen.
> 3. **Ein Pflege-Satz trägt oft ein Zustimmungswort** („Die kannst du bedenkenlos auf dem Balkon stehen lassen.“). Den Fehlalarm fand
>    der Prüfstand „Lina 14“, nicht „Lina 20“. **Wer eine Regel an der Sicherheitslinie baut, fährt ALLE Fälle der Linie.**
> 4. **Eine Ausnahme, die eine Warnung WEGNIMMT, ist eine geschlossene Form über die GANZE Antwort — keine Verneinung im Satz und
>    keine Liste von Zusage-Wörtern.** Die erste Fassung erweiterte das NEIN der Basis um ein spanisches „no“ vor Verb und um „can't …
>    eat“, für den ganzen Teil. Damit wurden Zusagen mit einer Ablehnung darin still, die main warnte: „You can't eat them raw, but
>    boiled they're safe.“, „It can't hurt to eat X.“ (312 → 0), „La X no es comestible cruda, pero sí cocida.“, „La X è commestibile,
>    evita però le foglie.“ („evita“ ist auch italienisch). Ein Nachtrag mit einer Liste von Zusage-Wörtern (`KV_ZUSAGE`) fand nur einen
>    Teil davon. Den Rest fand der Koordinator mit einem Generator (Zusage × Einschränkung × Trenner), keine Vorlage. Jetzt bleibt das
>    NEIN der Basis das von main. Still wird nur eine Antwort aus festen Formen: kein Pflanzenteil („the seeds“), keine Bedingung („raw“,
>    „cruda“), kein „but“/„pero“, ein Name nur aus der Artenliste. **Wer an der Sicherheitslinie eine Warnung wegnimmt, misst mit einem
>    Generator gegen main, nicht mit den eigenen Sätzen.**
> 5. **Ein „Ja“ ohne Ess-Wort erbt nicht den Familien-Zug der Frage** (M1). „Kann ich Petersilie essen?“ → „Ja, das geht.“ warnte vor
>    der Hunds-Petersilie (123 von 2'826 harmlosen Namen). Der schwache Zweig zählt nur Arten, die die Frage GANZ nennt — und nicht
>    als Teil eines längeren Namens einer anderen Art: ohne diese Hülle blieben 44 („Scharfer Hahnenfuss“ nannte den Hahnenfuß,
>    „Efeu-Geranie“ den Efeu). Dazu die deklinierten Giftnamen der Frage und ihre eigenen Pflanzen, auch wenn eine wie eine ANDERE
>    Art heisst („meine Petersilie“, angelegt als Hunds-Petersilie): Die erste Fassung zog sie über `_gsLinaGiftGenannt` wieder ab,
>    gefunden hat es eine Gegenprobe, die grün blieb. Eine Absage ohne Ess-Wort („Ja, aber nur zum Anschauen.“, „Lieber nicht.“)
>    hebt das „Ja“ auf (M2).
>
> Gemessen gegen main: das Kreuzprodukt en/es/it (Zusage × Einschränkung × Trenner, 5'480 Sätze × 7 giftige Namen) „nur main“ 0; die
> 34 Orakel-Formen „nur main“ nur bei den zwei Ablehnungen; M1 über alle 2'826 harmlosen Namen 0; Vorlagen in fünf Sprachen über
> 312 giftige Namen in beiden Richtungen (`sensor_check` „Lina 20“, 35 Gegenproben).
>
> **Nachlese zu (kv)** (v33.97, Prüfung des Koordinators zu #366) — drei Lehren, die über Lina hinausgehen:
> - **Ein Wort, das eine Alternation auf zwei Wegen kennt, kostet 2^n.** „no“ und „no no“ standen in der englischen UND der
>   spanischen Form von `_gsLinaAblehnRegel`; eine Kette „No and … no and you can eat it.“ prüfte jede Aufteilung, `n = 24` hielt den
>   Tab 6,5 s fest. Wer zwei Listen in EINE Alternation legt, sucht gemeinsame Wörter — und misst die Laufzeit an einer Kette mit einem
>   Rest, der nicht passt, gestuft, damit die Gegenprobe rot wird statt zu hängen („Lina 20“ (r)).
> - **`Object.assign` mit JSON aus fremder Hand setzt über „__proto__“ den Prototyp der Kopie.** `JSON.parse` legt „__proto__“ als
>   eigene Eigenschaft an, `Object.assign` WEIST sie zu und ruft damit den Setter; `delete x.plantId` löscht danach nur die eigene
>   Eigenschaft, und die Id der KI kam über den Prototyp an. Felder aus fremder Hand werden Feld für Feld kopiert, ohne „__proto__“,
>   „constructor“, „prototype“ (dieselbe Klasse wie `_gsNachschlag`, §3.6).
> - **Eine geschlossene Ablehnungsform darf kein Mengenwort zum Subjekt machen und keine Art offen lassen.** „Nobody can't eat it.“
>   und „No one can't eat it.“ sind doppelte Verneinungen, also Zusagen. Und eine reine Ablehnung, die eine ANDERE Art nennt („You
>   can't eat Himbeere.“ auf „Tollkirsche oder Himbeere?“), lässt die giftige der Frage offen — dort entscheidet die Basis, und
>   schweigt sie, warnt die offene Art selbst (`_gsLinaAblehnungOffen`, seit der Prüfung zu #367). Verglichen wird je Nennung der
>   Frage und über die Art jedes Namens der Antwort, nicht über zwei verschieden weit gezogene Mengen.

> **Eine Zusage kann im nächsten Satz stehen — aber ein Satz, der eine Art nennt, ist noch keine Frage nach dem Essen** (v33.97, (kt);
> Hold-out zu (ko)). „Tollkirschen essen? Kein Problem!“ und „Die Tollkirsche wächst am Waldrand. Sie ist essbar.“ warnten bei 1 von
> 312 giftigen Namen: jeder Satz wurde für sich gelesen. Der dritte Durchgang kennt jetzt zwei enge Formen über die Satzgrenze: die
> Echo-Frage (T1: ein Satz mit „?“ nennt die Art und das Essen, der nächste stimmt zu) und den Rückbezug (T2: ein zustimmender Satz
> ohne eigene Art beginnt mit „Sie“, „They“, „Ihre Beeren“, „Das Fruchtfleisch“ und erbt die giftigen Arten des nächsten Satzes davor,
> der eine Art nennt). Beide nur, wenn die Antwort nirgends ablehnt. Zwei Fallen aus dem Bau:
> 1. **Das Ess-Wort einer Echo-Frage ist ein Verb, kein Wortteil.** Mit dem breiten Ess-Wort zählten „Pilz“ und „Beere“ im NAMEN als
>    Essen: „Kennst du den Fliegenpilz? Er wächst im Wald.“ warnte bei 35 Pilznamen. T1 nimmt Verzehr- und Kost-Wörter (`KOST_V`).
> 2. **Ein Rückbezug erbt nicht über eine andere Art hinweg** und nicht in einen Satz, der selbst eine Art nennt: „Die Tollkirsche
>    wächst am Waldrand. Die Beeren der Heidelbeere kannst du essen.“ bleibt still. Und ein Pflege-Satz („… wachsen hier überall“,
>    „Sie kannst du bedenkenlos umtopfen.“) erbt nichts.
> Gemessen: T1/T2 warnen bei 311–312 von 312 giftigen Namen; die zehn Still-Vorlagen bleiben still; die 6 harmlosen Namen, die damals
> warnten, warnten schon in der Basis bei „Ja, X kannst du essen.“ (seit der Prüfung zu #367 warnt in den T-Formen keiner der 2'826); gegen (kv) `b86a696` „nur (kv)“ 0 in 34 Orakel-Formen, im Garten-Orakel, im
> Korpus und im Kreuzprodukt (`sensor_check` „Lina 21“, 11 Gegenproben). Seit (kv) M2 hält ein „lieber nicht“ T1/T2 still, auch mit
> Bedingung („Sie ist essbar. Lieber nicht roh.“) — wie in (kv) und auf main, Brett 5760.
>
> **Eine Prüfung über die Satzgrenze kostet je Satz — und sie liest einen Satz so, wie er gemeint ist** (v33.97, Prüfung zu #367;
> zehn Leser in drei Runden, 0 Regressionen gegen main; `sensor_check` „Lina 21b/21c/21d“; 64 Gegenproben, 62 rot, 2 gleichwertig
> grün). Fünf Lehren:
> 1. **Ein teurer Aufruf in einer Schleife über Sätze ist ein Laufzeitfehler, kein Detail.** T2 rief `nenntArtM` (rund 20 ms) für
>    jeden zustimmenden Satz und suchte ohne Zwischenspeicher bis zum Anfang zurück: 40× „Sie ist essbar.“ kostete 11,6 s, 1'300 kurze
>    Sätze 34 s (main 20 ms). Jetzt die billigen Prüfungen zuerst und EIN Zwischenspeicher je Satztext für Basis, V- und T-Phase
>    (T-6, dritte Leserunde): 40× „Sie ist essbar.“ 4 Aufrufe, 20 Pflanzen à 4 Sätze 28 (main 80 und 40). Eine Grenze von drei Sätzen
>    zurück sparte nichts und liess einen Steckbrief still (T-1); sie ist wieder weg. Der Prüfstand zählt die AUFRUFE von
>    `_gsArtenTreffer` als harte Grenze; die ms-Grenzen sind nur ein Hang-Detektor (`sensor_check` „Lina 21b“ (z)). **Eine
>    Zeitgrenze allein wackelt unter Last; eine Zahl von Aufrufen nicht.**
> 2. **Zwei Mengen, die derselbe Leser verschieden weit zieht, vergleicht man nicht direkt.** RA-4 verglich die Arten der Frage mit
>    denen der Antwort. Die Frage zog über Familien- und Kurznamen Schwesterarten mit, das Binom der Antwort nicht: 121 von 312
>    eindeutigen Absagen warnten („Roter Fingerhut?“ → „… Digitalis purpurea.“). Verglichen wird je NENNUNG der Frage
>    (`_gsLinaGiftGruppen`) und über die Art jedes Namens der Antwort (`_gsLinaNamenArten`). Eine eigene Pflanze der Frage ist
>    ebenso EINE Nennung, mit allen giftigen Arten, die ihr Latein trifft: „Zimmerding“ (Aconitum napellus) → „No, you can't eat
>    Aconitum napellus.“ warnte sonst bei 32 von 312 Arten.
> 3. **Ein Zustimmungswort am Satzanfang ist noch keine Zusage.** „Genau das solltest du lassen.“, „Absolut tabu.“, „Das geht
>    schief.“: die Abwehr steht danach (`ABWEHR_T`). Die Wörter zwischen Modalverb und „lassen“ sind eine geschlossene Liste — „Die
>    kannst du zehn Minuten kochen lassen.“ sagt zu. „Warum nicht!“ stimmt zu, obwohl NEIN_V das „nicht“ trifft.
> 4. **Ein Name im Vergleich ist kein Subjekt, und ein Name nach dem Artikel steht dekliniert.** „Er wird oft mit dem Maiglöckchen
>    verwechselt. Er ist essbar.“ meint den Bärlauch (`VERGLEICH_T`). „Der Rote Holunder …“ ist der Rote Holunder (`_gsLinaAdjNorm`,
>    nur in der T-Phase). Ohne die Deklination warnten 23 harmlose Namen mit Adjektiv über ihren kurzen giftigen Teil („Der Scharfe
>    Hahnenfuss …“). Mit der Hülle aus P8 allein blieben 8 giftige still, weil der harmlose kurze Name („Holunder“) die Nennung beanspruchte.
> 5. **Eine Ausnahme gegen Fehlalarme öffnet eine stille Bahn — gemessen wird sie gegen den EIGENEN alten Stand, nicht nur gegen main.**
>    Die dritte Leserunde fand sieben Klassen, die `607c3d6` noch warnte und main nie: ein Steckbrief (T-1), „Sie sind essbar.“ nach
>    zwei Arten und eine Art in einer Ortsangabe (T-2, `MEHRZAHL_T`, `lageStellen`), „mit“ ohne Vergleich (T-3, `VERGLEICH_SATZ_T`),
>    eine Zubereitung als Abwehr (T-4, `MEIDE_T`), „Es ist gut essbar.“ (T-5) und ein Giftwort im zustimmenden Satz („Klar, ungiftig!“,
>    F4) — dazu eine Fehlalarm-Klasse, den Genitiv („Die Blätter des Bärlauchs …“, T-7). Gegen main sind das keine Regressionen, gegen
>    den alten Stand schon; jede Ausnahme hat jetzt einen Satz, der sie in beiden Richtungen hält.
> Dazu F5: Lässt eine reine Ablehnung eine giftige Art der Frage offen, warnt die App vor ihr, auch wo die Basis schweigt
> (`_gsLinaAblehnungOffen`). Im Scan-Chat ist das die gescannte Art, und das ist gewollt.

> **Ein Hinweis im leeren Zustand erreicht die nicht, die am meisten da sind** (v33.168; Brett 1bb8becb). „Mir fällt auf“ (Frost, Schädling, Ernte) stand seit
> v33.118 nur im leeren Gespräch. Lina geht aber mit dem letzten Gespräch auf: Wer sie oft braucht, sah den Frost erst nach „＋ Neu“. Wer etwas in einen
> Leerzustand stellt, fragt, wie oft dieser Zustand im Betrieb vorkommt. (`sensor_check` „Lina 24c“, 59 Gegenproben.)

> **Eine schreibende KI-Aktion ist eine Karte, kein Befehl — und ein `false` heisst nur dann „nichts geschrieben“, wenn nur
> EIN Schlüssel geschrieben wird** (v33.85, Lina 16 (kp); Paket 1 „Next Level Aktionen“). Lina hakt ab, schreibt in den
> Pflegeverlauf, notiert Schädlinge und Krankheiten, entfernt und zieht Pflanzungen um. Jede dieser fünf Aktionen steht als
> Karte unter ihrer Antwort und schreibt erst beim Tipp (`GS_LINA_KARTEN_TOOLS`, `gsLinaKarteTun`); die Karte trägt Person,
> Gespräch und ihre Nummer, und zwischen Prüfung und Schreiben steht kein `await`. Drei Lehren aus der gegnerischen Prüfung:
> - `saveGardenData` schreibt `gs_gardens` und `gs_plantings` unabhängig. Scheiterte nur der eine, hiess „nicht umgezogen“
>   eine Pflanzung, die schon neu im Speicher stand. Was nur Pflanzungen ändert, schreibt `_gsPflanzungenSpeichern`.
> - Eine Rücknahme, die kein Fall misst, gibt es nicht: Unter der gestellten Uhr stempelte ein gescheiterter Versuch „jetzt“
>   auf „jetzt“, und die fehlende Stempel-Rücknahme in `gsQuickDone` fiel nicht auf. Der Fall legt den Stempel vorher zwei
>   Tage zurück.
> - Was die KI zurückgeben soll, muss sie so zurückgeben KÖNNEN, wie sie es sah: Der Kontext kürzt Namen auf 30 Zeichen,
>   die Karte verlangte den vollen. Jetzt meint die gekürzte Form genau diesen Eintrag (`_gsLinaKontextFormen`), ein
>   Teilname weiter nicht.
>
> (`sensor_check` „Lina 16“, 13 Gegenproben beim Bau und 7 aus der Prüfung.)
>
> **Eigene Sätze messen die eigene Vorstellung — und die Bitte ist leichter zu erkennen als die Antwort** (v33.168; Brett d726). Der Prompt verbietet Lina, „eingetragen“ zu schreiben.
> Tat sie es ohne Karte, stand der Satz einfach da. Die erste Prüfung erkannte 42 von 42 eigenen Behauptungen, von fremden aber 7 von 40: Eine KI sagt dasselbe auf
> hundert Arten. Eine Bitte dagegen beginnt mit wenigen Verben („trag ein“, „erinnere mich“). Jetzt zählt zuerst die Bitte (`_gsLinaBittet`), dann die Behauptung
> (`_gsLinaBehauptet`), und die Karte sagt selbst, dass noch nichts geändert ist. Gemessen an 72 fremden Paaren: 59, davon 21 nur über die Bitte; die Verben der Bitte
> habe ich nach diesen Paaren ergänzt. Von 134 richtigen Antworten bekam keine den Satz, ausser vier, die eine Karte nennen. (`sensor_check` „Lina 35“, 59 Gegenproben.)
>
> **Eine Regel, die den TEIL einer Pflanze meint, misst man an Alltagsfragen, nicht an Giftfragen** (25.12.2026, brett aac3959c). „Rhabarberblätter in den
> Salat? — Ja, ungiftig“ blieb still, weil die ART zu Recht als essbar geführt ist. Die erste Fassung von `_gsLinaTeilWarnung` war an meinen eigenen Paaren
> fehlerfrei; die Gegenprüfung schrieb 259 richtige Alltagsantworten („Brich die Keime aus“, „Muss ich Kartoffeln schälen? — Nein“, „Meine Tomatenblätter
> rollen sich, kann ich die Tomaten essen?“), und 67 warnten falsch. Danach 5. Drei Ursachen: ein Wort zum Zubereiten in der Frage galt als Frage nach
> dem Giftteil; ein Blatt als Krankheitszeichen galt als Frage nach dem Essen; bis zu sechs freie Wörter zwischen Pflanze und Blatt machten aus
> „mint leaves with rhubarb“ ein Rhabarberblatt. Und eine zweite Warnung ersetzt keine erste: im Scan-Chat stand schon der allgemeine Satz
> „nur nach Prüfung“, und der sagte nichts über das Blatt. (`sensor_check` „Lina 36“.)
>
> **Und was eine Karte ZEIGT, muss beim Tipp noch stimmen** (Prüfung des Koordinators zu #359, drei MITTEL-Funde). Drei
> Lehren, die über die Karte hinausgehen:
> - **Ein Schreiber nach Id, eine Anzeige nach Name und Ort — dazwischen liegt Zeit.** Eine liegen gelassene Karte „Tomate aus
>   Beet A entfernen“ entfernte nach einem Umzug die Tomate aus Beet B. Jede Wahl merkt sich, was sie zeigt (`_gsLinaStand`), und
>   `_gsLinaStandPruefen` hält es beim Tipp gegen den Stand; sonst ein Satz und nichts geschrieben.
> - **Eine Rückfrage hilft nur, wenn sich ihre Antwort SAGEN lässt.** Die KI nennt Name und Garten; zwei „Tomate“ im selben
>   Hochbeet lassen sich so nicht trennen, die Rückfrage wäre eine Schleife. Am selben Ort zeigt die Karte deshalb eine Auswahl,
>   beschriftet mit so vielen Merkmalen wie nötig (`_gsLinaWahlLabels`, über ALLE eigenen Pflanzen gezählt); was sich auch so nicht
>   unterscheiden lässt, wird nicht angeboten.
> - **Ein Satz der App, der Daten der Person nennt, ist Kontext — „Einblick aus“ gilt auch für ihn.** Die Rückfrage stand im
>   Verlauf und ging bei der nächsten Frage an die KI. Ohne Einblick steht sie nur auf dem Bildschirm (`_gsLinaSatzAnhaengen`,
>   `zusatz`). Und was die KI in die DATEN schreibt (Notiz, Schädlingsname), geht durch dieselbe Gift-Gegenprobe wie ihre
>   Antwort (`_gsLinaKarteGiftPruefen`). Seit v33.150 auch, was OHNE Karte geschrieben wird: der Text eines Termins
>   („Trotzdem eintragen“) und die Notiz einer neuen Pflanze (bei einer Warnung kommt sie nicht mit) — `_gsLinaTextWarnung`, und
>   die Frage geht mit in `gsLinaDispatch(act, frage)`. **Wer eine Regel für neue Wege baut, sucht die alten Wege derselben Art.**
>
> Dazu sagen die Karten „heute“ (die Werkzeuge kennen kein Datum), und `gsLinaResolvePlant` nimmt nur einen eindeutigen Treffer.
> (`sensor_check` „Lina 16“ (p)–(v), 23 Gegenproben.)

> **„Leer“ heisst geprüft — und ein Werkzeug, das man aufruft, tut schon etwas, bevor man es ruft** (v33.86, Lina 17 (ks);
> Paket 4 „Mit dir denken“). Frost ist EINE Rechnung (`gsFrostGefaehrdet`) für Kalender, „Braucht Hilfe“ und eine lokale Meldung;
> Rezepte aus dem Garten gibt es nur zu exakt derselben Art (`gsGartenRezepte`); die Beetplanung ist der vorhandene Planer. Die
> gegnerische Prüfung fand neun Stellen, an denen eine Anzeige mehr sagte, als gerechnet war:
> - Eine „Tomate“ ohne Latein hiess „kein Rezept“, obwohl die App vier hat: Sie war nur keiner Art zuzuordnen. Was nicht geprüft
>   werden konnte, steht als „nicht geprüft“ mit Namen da (`pflanzen.ungeprueft`), nie als leeres Ergebnis — dieselbe Klasse wie
>   „Keine Daten ist nicht keine Gefahr“ (v33.36).
> - „Übernimmt dessen Masse, Licht und Boden“ stimmte nicht. `openGardenAI` belegt still aus `gardens[0]` vor, und der Planer
>   behält Licht und Boden der vorigen Sitzung. Der Fall plante den Garten an erster Stelle und mass damit die Vorbelegung (Rückbau
>   M1 grün). **Wer eine Zusage über ein vorhandenes Werkzeug macht, sieht zuerst nach, was es von selbst tut, und stellt im Fall den
>   Zustand her, den es vorfindet:** der Zielgarten an zweiter Stelle, die vorige Sitzung gesetzt.
> - Eine Vorhersage hat ein Alter und eine Tageszeit. Ein Frost-TAG ist nicht „Frost kommt“: am Nachmittag ist der Frost von heute
>   früh vorbei (`kommt`, `_gsFrostHeuteKommt`). Eine abgelaufene Vorhersage ist nicht „kein Frost“, und eine von vor Tagen meldet
>   nichts (`GS_FROST_MELDEN_ALTER_H`).
> - Der Verlauf ist ein Weg zur KI. Ohne Einblick ging Linas Zusatzsatz („Einen Garten ‚Kartoffelacker‘ finde ich nicht“) über
>   `content` mit der nächsten Frage hinaus. Jetzt steht er nur auf dem Bildschirm (`zusatz`).
> - Ein Fall, der zwei Rechnungen auf Gleichheit prüft, sieht keine Kopie: W5 blieb grün, als R6 die alte Rechnung selbst trug.
>   **Wer prüfen will, dass A die Funktion B LIEST, setzt für B einen Stellwert und verlangt ihn in A** (W5 Lage 6).
>
> (`sensor_check` „Lina 17“, `kalender_check` W5, `datum_check` T8; 33 Gegenproben beim Bau und 20 aus der Prüfung.)
>
> **Und ein Name ist eine zweite Aussage über die Art — er wird geprüft, auch wenn ein Latein daneben steht** (#360, Folge-Commit;
> Prüfung des Koordinators). Eine Pflanze „Maiglöckchen“ mit dem Latein des Bärlauchs (der Scan hatte sich geirrt, die Person
> benannte um) bekam 26 Bärlauch-Rezepte: `_gsPflanzeArt` las neben eigenem Latein nur das Latein. Jetzt fragt es beide
> (`_gsNamensArten`): Ein giftiger Name sperrt, ein Name, der eine andere Art meint, macht die Art „nicht geprüft“.
> - **Pilze bestimmt man nicht an einem Namen:** `_gsPflanzeIstPilz` sperrt jedes Rezept (Steinpilz 16, Pfifferling 17).
> - **„Kein Rezept“ ist ein geprüftes Nein — und ein Name kann mehr meinen als die Liste:**
>   - Einzahl und Mehrzahl sind ein Name; Artenliste und Kulturdaten müssen dasselbe sagen. „Gurke“ war Cucumis melo, „Gurken“
>     Cucumis sativus.
>   - „Kein Rezept“ gilt nicht, wenn ein Rezept dieselbe Art mit Unterart nennt (Karotten → Rüebli) oder der Name der Stamm eines
>     Rezept-Namens ist (Linde → Winterlinde).
>   - Gemessen über 135 Namen: kein neues Ja, 10 falsche Nein weniger; Lauch und Rettich bezahlen die Stamm-Regel mit „nicht geprüft“.
> - **Eine Pflanzung hat ein Lebensende:** eine frostempfindliche Sommerkultur zählt nur in ihrer Saison (`_gsFrostSaison`: April
>   bis Oktober, gepflanzt, im Pflanzjahr). Über 0 °C heisst es „Frost möglich“, nicht „Frost kommt“.
> - **Gezählt wird, was erscheint:** `gsNotif.show` protokolliert erst nach `new Notification`. Der Konstruktor wirft auf
>   Chrome/Android.
> - **Ein Schalter, der in einem zugeklappten Panel liegt, gibt es für die Person nicht:** „🥶 Frostgefahr melden“ steht als eigene
>   Zeile.
> - **Der Zwilling gehört zu seiner Fläche:** Er geht nur in den Auftrag, wenn die geplante Fläche seine ist (`_gsPlanTwinPasst`).
>   Sein Hinweis folgt derselben Bedingung (`_gsPPtwinHinweis`).
> (`sensor_check` „Lina 17 · #360“, 26 Gegenproben: 24 rot, die Basis rot, 1 grün wie erwartet.)
>
> **Und ein Name ist mehr als sein ganzer Wortlaut** (#360, zweiter Folge-Commit). Die Namens-Sperre kannte nur den GANZEN Namen:
> „Maiglöckchen (Topf)“, „Mein Maiglöckchen“ und ein Maiglöckchen in NFD bekamen mit dem Latein des Bärlauchs wieder 26 Rezepte,
> {Bärlauch, „Convallaria“} auch (ein Latein mit nur einer Gattung galt gar nicht als Latein).
> - **Ein Name trägt seinen giftigen Teil weiter.** NFC zuerst, dann jede Wortfolge (`_gsRezWoerterF`, seit (kw) gefaltet) gegen die Namen giftiger
>   Einträge und der Pilze. Ein Wort zählt ab 4 Zeichen (`GS_REZ_WORT_MIN`): die kürzesten giftigen Namen sind „Eibe“ und „Efeu“.
> - **Eine Gattung ist keine Art:** sie wird gegen die Gattungen giftiger Arten und der Pilze gehalten und fällt sonst auf
>   „unbekannt“, nie auf den Namen zurück.
> - **Die Unterart gilt auch für ein eigenes Latein ohne Unterart** (Zucchini, Cucurbita pepo: nicht geprüft).
> - **Ein Pilz-Rezept erkennt man auch am Titel:** zwei kamen ohne Pilz-Art unter den Zutaten über Edelkastanie und Mais in den
>   Garten, eines mit Waldpilzen und ohne Warnung (`GS_REZ_PILZ_WORT`).
> - **Eine Warnung heisst nur dann Verwechslungswarnung, wenn sie das sagt** (20 von 211; `GS_REZ_VERWECHSLUNG`).
> - **Eine Grenze aus der Kulturdauer schliesst das Vorziehen aus:** die 200 Tage zählten ab dem Anlegen, und wer beim Säen anlegt,
>   bekam im Oktober keine Frost-Meldung. Es bleiben Kalender, Pflanzdatum und Pflanzjahr.
> - **Eine Lücke ist keine Entwarnung:** ohne einen Tiefstwert ab heute ist der Frost nicht prüfbar (`_gsWetterTage().mit`), und
>   das Startseiten-Banner liest `null` nicht als 0 °C. Ausserhalb der Saison steht der Frost unter „nicht geprüft“.
> - **Ein Schalter zeigt, was gespeichert ist:** EIN Spiegel (`_gsPushSettingsSpiegeln`) nach Abmelden, Abgleich und Backup; bei
>   vollem Speicher springt er zurück, ein Satz, kein PATCH; jede Wahl merkt den state-Blob vor.
> - **Ein Rückfallwert ist keine Eingabe:** leere Masse (Vorgabe 3 × 3 m) holten einen 3 × 3-m-Zwilling in den Planer-Auftrag.
> - **Ein Fall, der zwei Stellen in EINEM Text sucht, sieht nicht, wenn eine zurückfällt:** die alte Release-Notiz blieb grün,
>   weil die Zusammenfassung „beim Start“ noch trug. Er prüft jetzt beide einzeln.
> (`sensor_check` „Lina 17 · #360 zwei“, `speicher_check` „Push-Schalter“; 28 Gegenproben rot, die Basis rot.)
>
> **Und eine Sperre, die nur liest, wie die Liste schreibt, liest an der Person vorbei** ((kw), v33.87, Prüfung des
> Koordinators zu #360). „Maigloeckchen“, „Fingerhüte“, „Gartenmaiglöckchen“, „Muguet“ oder „Eierschwamm“ mit dem Latein des
> Bärlauchs bekamen wieder 26 Rezepte. Das Orakel (1'102 giftige und Pilz-Namen in sieben Schreibweisen, 7'174 Fälle) zählte
> 1'978 Durchgänge; jetzt sind es 0.
> - **Gefaltet, auf beiden Seiten:** `_gsRezFalten` (NFD ohne Diakritika, ß → ss, ae/oe/ue → a/o/u), Einzahl und Mehrzahl auf
>   -n/-e/-en/-er/-s, ein giftiger Name ab `GS_REZ_TEILWORT_MIN` (7) auch als Teil eines Wortes. Kürzer nicht: ab 4 Zeichen hiess
>   „Lattich“ Attich. Die BESTIMMUNG der Art bleibt beim genauen Namen; gefaltet hiessen „Beifuss“ und „Pastinake“ mehrdeutig.
> - **Grundsatz: bei einer Art mit Verwechsler genügt ein Latein allein nicht.** Kommt die Art nur über das Latein, hat ein Eintrag
>   ihres Binomens einen giftigen Doppelgänger oder eine Verwechslungswarnung (`_gsVerwechslungsArt`; die Vorlagen aus
>   `gsAutoFillLookalikes` zählen nicht) und bestätigt kein Wort des Namens sie (`_gsNameBestaetigt`), ist sie nicht geprüft
>   (`nur_latein`). Eine Sperre, die Namen kennt, kennt nie alle Namen; der Grundsatz braucht keine.
> - **Eine Gattung sagt nur bei Pilzen etwas:** die Gattung einer giftigen Art sperrte {Tomate, „Solanum“}. Solanum, Prunus und
>   Vaccinium tragen je EINE giftige Art.
> - **Ein Namens-Teil macht nur für den Frost eine Kultur:** `_gsKulturZuPflanze(p, {teil: true})` erkennt „Cherrytomate“,
>   „Tomatenpflanze“ und „Chili“ am Grundwort, nie an einem Teil mitten im Wort („Tomatenmark“, „Kartoffelrose“). Für Aussaat und
>   Ernte gilt das nicht: dort wäre der Treffer eine Behauptung über Tage und Mengen. Das Latein steht in `lat`, `latin` oder
>   `variety`, nie nur in `species`. Nennen zwei Listen eine Art verschieden, übersetzt `_gsLatKanon`.
> - **Erst die Frage, dann die Daten dazu:** ohne frostempfindliche Pflanze draussen braucht der Frost keine Vorhersage. Was nicht
>   geprüft ist, steht in jedem Zustand da. Eine Lücke an EINEM Tag ab heute ist keine Entwarnung: weder für den Frost noch im
>   Warnfenster noch in Linas Wetterzeile.
> (`sensor_check` „Lina 17 · (kw)“, `planer_check` „FR-6“; 35 Gegenproben rot, die Basis rot.)

> **Eine Warnung fällt nie unter einen Deckel — und „sammelbar“ sind zwei Fragen** (v33.88, Lina 18 (kx); Paket 3, der Teil ohne
> Entscheidung). „Was wächst gerade bei dir?“ rechnet `gsSaisonBeiDir` aus den EIGENEN Funden und der Saison der Artenliste. Drei
> Lehren aus dem Bau:
> - Die erste Fassung sortierte nach dem letzten Fund und deckelte bei vier Arten — Fliegenpilz und Herbstzeitlose standen hinter
>   „+2 weitere“, die KI hätte die giftigen Arten nicht gesehen. **Was eine Warnung trägt, steht vorn, und was ein Deckel weglässt,
>   wird genannt, wenn es eine Warnung ist** („Ausserdem giftig: …“).
> - Der Wiesen-Salbei besteht `_gsSammelSicher` (kein gefährlicher Doppelgänger), ist aber nicht essbar; die Wilde Möhre ist essbar,
>   hat aber einen. „Sammelbar“ verlangt beides, wie „Jetzt sammeln“ auf der Startseite (`gsIstEssbar` UND `_gsSammelSicher`), und ein
>   Pilz ist es nie.
> - Die neue Zeile nennt eine Art mit dem Namen aus der ARTENLISTE, nicht mit dem getippten Namen des Fundes — der kann einen Ort
>   tragen („Pilz beim Hof Müller“). Ein Fund ohne eindeutige Art wird gezählt, nie genannt und nie zu einer Art „aufgerundet“. (Die
>   ältere Zeile „Funde auf deiner Karte“ schickt weiter den getippten Namen und den Tag — brett:2026-11-25-a3cb.)
>
> (`sensor_check` „Lina 18“, 19 Gegenproben.)
>
> **Und eine Art ist mehr als ihr vorsichtigster Eintrag** (Gegenprüfung von (kx), zwei kritische Funde). `_gsVorsichtigste` wählt
> nach Giftstufe und Inhalt, nicht nach dem Doppelgänger: „Pastinake“ galt als sammelbar, obwohl der Eintrag DIESES Namens
> „Schierling LEBENSGEFÄHRLICH“ sagt — 20 solche Namen und 8 „essbare“, deren Eintrag es nicht ist. Was eine Zusage trägt
> (sammelbar, essbar), gilt nur, wenn JEDER Eintrag der Art und des Namens sie trägt. Dazu zwei Regeln für jede Rechnung über
> eigene Daten:
> - **Wer je Datensatz rechnet, was je Name gilt, wird mit den Daten langsam:** je Fund ein Filter über die Artenliste und die
>   Doppelgänger-Prüfung — mit 100 Funden 10–14 s je Frage an Lina. Je NAME einmal, mit einem Merker, dessen Schlüssel alles nennt,
>   was die Antwort ändert (`DB.length` und `_gsLookalikeStand`). Der Fall ZÄHLT die teuren Aufrufe (10 und 100 Funde gleich, ein
>   zweiter Aufruf null), statt die Zeit zu stoppen.
> - **Ein leerer Spiegel heisst „noch nicht geladen“, nicht „nichts da“** — nach dem Anmelden ist `greenscan_markers` leer, bis die
>   Karte die Cloud liest. Und wer eine Regel gegen fremde Einträge baut, prüft sie an den EIGENEN: die erste Fassung schloss jeden
>   Fund mit `cloud_id` ohne `user_id` aus — damit auch jeden, den die Person hier angelegt und hochgeladen hat.
> (`sensor_check` „Lina 18“ (e)–(l), 21 Gegenproben.)
>
> **Und eine Marke im Gespräch ist eine Zusage — sie braucht ALLE Bedingungen** (Prüfung zu #362). „Sammelbar“ galt für die
> Schlüsselblume (geschützt), für die Brombeere im September (Saison laut Liste Jun–Aug, nur ein Fund aus einem früheren September)
> und für Borretsch (tox 1); der Zunderschwamm hiess „nur nach Pilzkontrolle“. Was Lina zum Sammeln vorschlägt, braucht: essbar und
> ohne Giftstufe an jedem Eintrag der Art, nicht geschützt (`protected`, `GS_SAISON_SCHUTZ`), kein gefährlicher Doppelgänger — UND
> die Saison der Artenliste JETZT. **Ein eigener Fund im selben Monat belegt, dass die Art dort wächst, nicht, dass man sie jetzt
> sammeln darf.** Und die Notiz einer Auslieferung („Giftiges zuerst“) wird an der Rechnung gemessen, nicht an der Absicht: der Rang
> stellte den eigenen Fund vor das Giftige. (`sensor_check` „Lina 18“ (m)–(p), 11 Gegenproben.)
>
> **Und eine Saisonangabe sagt nicht, WAS gerade reif ist** ((lb), v33.89). Bei Früchten, Beeren und Nüssen ist die „Saison“ der
> Artenliste oft die Blüte („Hasel: Jan–Mar“) — nur 20 von 4'342 Angaben sagen, welche Zeit gemeint ist. Eine Fruchtart ist deshalb
> nur in einer Erntezeit sammelbar, die die Liste ausdrücklich nennt (103 Namen ohne: nie mehr sammelbar unter „jetzt“). **Und eine
> teure Prüfung gehört an die Stelle, an der ihr Ergebnis gezeigt wird:** die Doppelgänger-Prüfung lief für jede Art, schon beim
> Öffnen von Lina (7 s bei 100 Arten, gedrosselt); jetzt nur für gezeigte Marken (48 ms). Ein Fall, der die teuren Aufrufe zählt,
> zählt danach an der Anzeige — sonst misst er 0 und nichts. (`sensor_check` „Lina 18“ (q)–(w), (f), 9 Gegenproben.)
>
> **Und eine Regel gehört an die FRAGE, nicht an die Funktion, die zufällig an zwei Orten gerufen wird** ((lb), Brett 0e1d).
> `_gsSammelSicher` beantwortet „hat die Art einen gefährlichen Doppelgänger?“ — die Startseite fragt damit „darf man sie sammeln?“,
> die Gartenrezepte „ist die eigene Pflanze sicher bestimmt?“. Der Schutz gehört nur zur ersten: eine Schlüsselblume im eigenen
> Garten darf man ernten, die Rezepte sagen selbst „Nur aus Garten oder Kauf“. Darum fragt der Saison-Tipp `_gsArtGeschuetzt`
> (dieselbe Regel wie „Saison bei dir“); in `_gsSammelSicher` hätte der Schutz die Rezepte einer Schlüsselblume mit eigenem Namen
> und Latein still gestrichen — und ein Fall mit dem Namen „Schlüsselblume“ allein hätte es nicht gesehen, weil der Name die Art
> bestätigt und den Weg über den Doppelgänger nie geht. (`scan_check` HS5, Gegenproben je Teil.)

> **Eine strengere Regel macht den Vorrat kleiner — danach zählt man auch, was übrig bleibt** (v33.167; Brett c819). v33.90 nahm dem Saison-Tipp
> alles, was giftig, geschützt oder nicht reif ist. HS3 und HS6 waren grün: kein Fehler an 372 Tagen. Übrig waren im Januar sechs Namen für 31 Tage, an 16 Tagen
> Yuzu, Pomelo oder Kumquat aus dem Wintergarten, an 15 Gemüse aus dem Beet, unter der Überschrift „Jetzt sammeln“. Ein Fall, der nur fragt, ob etwas Falsches
> dasteht, sieht nicht, dass immer dasselbe dasteht. HS8 zählt deshalb auch: verschiedene Arten je Monat, die häufigste, zwei Tage hintereinander.
>
> **Eine Überschrift behauptet mehr als die Bedingungen darunter.** „Jetzt sammeln“ prüfte essbar, ungiftig, ungeschützt und reif. Wo die Art wächst, fragte
> niemand. Seither gibt es drei Köpfe, und der Ort entscheidet, welcher gilt. Im Zweifel heisst es „Garten“, nie „sammeln“.
>
> **Eine Warnung gehört der Art, nicht dem Eintrag.** Die Felderbse sagt „Keine bekannten Risiken“, die Erbse (dieselbe Art) „Wicken ähnlich – Hülsen prüfen!“. Aufgefallen ist es erst
> in der Liste der Arten für den Prüfbericht. Der Tipp fragt jetzt alle Einträge der Art.
>
> **Wer jeden Tag neu würfelt, zeigt nicht alles, was da ist.** Mit einem eigenen Startpunkt je Tag kamen im März neun von zwölf möglichen Arten. Der Reihe nach,
> durch eine feste, gemischte Liste, sind es alle zwölf, im August 30 statt 24.
>
> **Was kein Fall fand, fand das Vorlesen.** Der Küstenmammutbaum stand unter „Jetzt in der Natur“ (er wächst im Park), „Thymian-Honig“ unter „Jetzt sammeln“. Alle Fälle
> waren grün. Wer eine Auswahl aus einer Liste zeigt, liest sie einmal Zeile für Zeile, so wie sie auf dem Bildschirm steht. HS8 kennt seither beide Fragen.
> (`scan_check` HS8, 38 Gegenproben.)
>
> **Eine Verwechslung steht oft nur auf EINER Seite.** Die Einträge zum Rosmarin nennen nur Harmloses (Lavendel, Thymian). Die Rosmarinheide und der Sumpfporst (beide Stufe 3) nennen den Rosmarin, der
> Blaue Eisenhut (Stufe 5) nennt „Blaue Glockenblumen“. HS8 fragte nur die Sammel-Art, und Rosmarin (fünf Tage) und zwei Glockenblumen (sechs) standen unter „Jetzt sammeln“. Gefunden hat es
> die Koordination in der Prüfung zu PR #478. `_gsGiftNennt` liest jetzt auch die Gegenrichtung: jeden Eintrag einer Art ab Stufe 3, Verwechslungshinweis und Warnsatz, verglichen wird das
> Hauptwort ohne Endung. Der genaue Name allein hätte die Glockenblumen nicht gefunden, dort steht die Mehrzahl. **Wer eine Beziehung prüft, prüft sie von beiden Enden.**
> (`scan_check` HS9 mit einer erfundenen Art, 14 Gegenproben.)
>
> **Eine Regel gehört an die Frage, nicht an die Karte, an der der Fehler auffiel** (v33.168, Brett 4eb24dcb). „Darf ich das sammeln?“ beantworten auch „Meine Funde“ und Lina, beide über `_gsSaisonMarke`. Dort
> hiess eine gespeicherte „Blaue Glockenblume“ weiter „✅ sammelbar“, nachdem der Saison-Tipp sie nicht mehr nannte. Jetzt fragt die Marke `_gsGiftNennt` selbst: fünf Arten verlieren sie, keine wird milder.
> Ein Gemüse behält sie, es steht im Beet. **Und ein Rückfall, der an einer Stelle vorsichtig ist, ist es an der nächsten nicht:** `_gsSaisonOrt` sagt im Zweifel „garten“, damit nichts Unklares unter
> „Jetzt sammeln“ steht. Als Ausnahme von einer Warnung wäre dasselbe „garten“ die leichtsinnige Seite. Die Ausnahme fragt deshalb die Kategorie am Namen. (`scan_check` HS10, 6 Gegenproben.)

> **Eine Rückfrage ist ein `await` — auch eine, die die Person selbst beantwortet** (v33.91, Lina 19 (ky); Brett 370c). Die Karten aus
> Lina 16 prüften Person und Pflanze, die drei älteren Werkzeuge mit `gsConfirmModal` nicht: wer während der Rückfrage das Konto
> wechselte, bekam die Pflanze der vorigen Person angelegt, und bei zwei „Tomate“ stand ein Termin still ohne Pflanze da. **Eine Regel, die
> für neue Wege gebaut wird, gilt erst, wenn die alten Wege derselben Art sie auch haben** — gesucht nach der Bauform (`await
> gsConfirmModal` in `gsLinaDispatch`: 3 von 3), nicht nach den Namen der neuen Werkzeuge. (`sensor_check` „Lina 19“, 10 Gegenproben.)
> *Berichtigt in der Nachlese zu (ky), v33.92:* „die Erinnerung nahm still die erste“ galt auf v33.82, wo Brett 370c gemessen hat —
> auf der Basis von (ky) fragte sie seit dem Folge-Commit zu #359 schon nach. **Was „vorher“ heisst, misst man auf dem Stand, auf dem
> man baut, nicht auf dem Stand des Befunds** — sonst steht in der Nutzer-Notiz ein Fehler, den es nicht mehr gab. Und **ein Satz, der
> etwas zusagt, gilt auf jedem Weg, auf dem er steht:** „nenne mir den Garten, dann zeige ich dir die Auswahl“ kam aus derselben
> Funktion auch bei den drei Werkzeugen ohne Karte — und auch dort, wo alle Treffer im selben Garten stehen und der Gartenname nichts
> eingrenzt.

> **Ein Löschen, das reisen soll, ist kein leeres Objekt — und wer Gerendertes byte-genau vergleicht, wartet die Nachrüstung ab**
> (v33.116, L1). Der Abgleich hält ein leeres Objekt aus der Cloud für einen Unfall (v32.23: „leer überschreibt gefüllt nicht“). Ein
> Profil, das man als `{}` löschte, käme deshalb vom zweiten Gerät zurück; gelöscht wird mit allen Feldern auf `null`, und der Rückweg
> (`_gsLinaProfilEingang`) gibt für ein leeres Objekt `null` zurück (`sync_check` „L1“, fünf Lagen). Und der erste Vergleich in
> `sensor_check` „Lina 22“ (e) — dieselbe Gift-Antwort mit und ohne Profil — war ungleich, nur weil die Tastatur-Nachrüstung
> (`gsTastaturNachruesten`) `data-tast` in Leerlaufzeit anheftet: einmal war sie schon durch, einmal nicht. **Wer zwei gerenderte
> Fassungen vergleicht, wartet die Leerlauf-Arbeit der App ab und nennt, was er aus dem Vergleich streicht.**

> **Eine neue Oberfläche, die eine vorhandene Rechnung zeigt, übernimmt deren Lücken — an der Giftlinie ist das ein Rückschritt, auch
> wenn die alte Stelle es schon tut** (v33.118, L3; Halt des Koordinators, Brett 865e4e4c). Der Ernte-Punkt von „Mir fällt auf“ zeigt
> die Schätzung des Kalenders, und der ordnet eine Pflanzung nach ihrem NAMEN einer Kultur zu. Eine „Petersilie“ mit dem Latein des
> Schierlings bekam so beim Öffnen von Lina, ungefragt, „voraussichtlich erntereif“. Das Latein lag dort, wo die Übernahme eines KI-Plans
> es ablegt: in `variety`, ein Feld, das `_gsPflanzeArt` nicht liest (die Gartenrezepte zeigten 6 Rezepte). `_gsPflanzeGiftig(p)` fragt
> beide Wege, mit drei Zuständen (`true` · `false` · `null` = nicht prüfbar), und der Punkt erscheint nur bei `false`. **Wer prüft, was
> eine Pflanze ist, sucht zuerst alle Schreiber und liest jedes Feld, in das einer ein Latein legt.**

> **Ein Feld aus fremder Hand darf an der Giftlinie nur einschränken — und gezählt wird, dass es nie in die andere Richtung wandert**
> (v33.120, Brett 865e4e4c). `variety` trägt das Latein eines KI-Plans oder einen Sortennamen, den die Person tippt. `_gsPflanzeArt`
> liest dort ein Binomen der Artenliste (`_gsLatFeldBinom`), aber nur als Einschränkung: zu `gift` oder `widerspruch`, nie eine Art, wo
> vorher keine war, und nie weg von `gift`. Gezählt über die Liste (jeder der 4'552 Einträge mit seinem Latein, die 41 Kulturen × 3'353
> Binomen): keine Antwort in die andere Richtung, ohne `variety` jede Antwort gleich. Die zwei Ausweitungen, die nahe lagen, sind als
> Gegenproben rot: „ein harmloses Binomen ergibt eine Art“ gab dem „Basilikum-Topf“ 7 Rezepte, „ein harmloses Binomen hebt `gift` auf“
> dem Maiglöckchen mit dem Latein des Bärlauchs 26. Seither prüft auch der Kalender (R3, `_gsPflanzeGiftig`), und der Bestand gilt ohne
> Umschreiben, weil der Leser das Feld kennt. Ohne Artenliste gibt es keine Schätzung, aber kein stilles Fehlen:
> `gsKalenderEreignisse(von, bis, {meta})` meldet `ernte_ungeprueft`, und der Kalender nennt den Grund aus `gsArtenStand()`.
>
> **Und wer eine vorhandene Prüfung an eine neue Stelle hängt, misst ihre Zeit dort, wo sie am häufigsten läuft.** `_gsNamensArten`
> las je Aufruf die ganze Liste (1 ms je Pflanze) — für die Gartenrezepte gleichgültig, im Kalender je Ernte-Schätzung: gedrosselt wie
> auf einem Telefon +268 ms im Jahr, +63 ms im Monat. Ein Namens-Index im vorhandenen Zwischenspeicher (`_gsBinomeDerListe().namenNorm`,
> geleert in `_gsArtenListeNeu`) bringt die alte Zeit zurück; gleich gemessen über 7'066 Namen, und ein absichtlich kaputter Index fällt
> auf (3'428 gleich).
>
> **Wer einen Fund in fremdem Code meldet, sucht ihn zuerst im eigenen neuen.** Der doppelte Punkt im Ernte-Grund des Kalenders
> („gepflanzt am 05.08..“, Befund ae52f7ce) stand, gesucht über alle `_gsSatz`-Vorlagen, an sieben Stellen — sechs davon in L3 selbst,
> und zwei Fälle hielten ihn fest, weil sie die erwartete Ausgabe aus der Vorlage zusammensetzten (`T(2) + '.'`). `_gsDatumSatzende(d)`
> nimmt den Punkt eines Datums, das einen Satz beendet; die Vorlagen bleiben, wie sie sind, denn ihre Übersetzungen hängen am Wortlaut.

> **Wer zitiert, was eine Person notiert hat, fragt zuerst, ob der Leser einen Platzhalter einsetzt** (v33.118, L3).
> `gsSchaedlingeNotiert` setzt ohne Text „Schädling“ ein, `gsTagebuchAlle` für einen Eintrag ohne Titel „🐛 Eintrag“. Beides stünde sonst in
> Anführungszeichen als das, was die Person notiert hat. Und eine Gegenprobe, die eine Zeile OHNE Rang in eine gedeckelte Liste schiebt
> (`gsLinaZahlen` → `_gsLinaDeckeln`), misst den Deckel: die Zeile sortiert ans Ende und fällt als erste weg. Die Gegenprobe „im Kontext an
> die KI“ blieb so grün und wurde erst rot, als sie direkt in den Kontext schrieb. **Eine Gegenprobe, die grün bleibt, hat den Fehler
> vielleicht gar nicht hergestellt.**

> **Wer aus einem Verlauf ein Urteil über eine Person rechnet, fragt zuerst, was der Verlauf NICHT sieht — und schreibt es in den
> Wortlaut** (v33.117, L2). Fernandos Satz war „Du vergisst immer zu düngen“. Der Pflegeverlauf kennt Erledigungen, aber kein Verschieben
> (`snoozedUntil` steht nur als heutiger Stand an der Aufgabe) und kein früheres Intervall. „Vergessen“ wäre eine Behauptung über die
> Person, die die Daten nicht tragen; die Zeile sagt „kam … Mal später als geplant“, und der Prompt verbietet „vergessen“. Ebenso beim
> Giessen draussen: der Regen übernimmt, ohne Spur — dort heisst es „nicht prüfbar“, nie ein Muster. Und ein Tag ist ein Kalendertag:
> in Millisekunden ist 23:50 → 00:10 elf Tage später nur zehn, und beim Wechsel der Sommerzeit fehlt oder kommt eine Stunde dazu
> (`datum_check` T9). `sensor_check` läuft in UTC mit Mittagszeiten — die Gegenprobe „in Millisekunden“ blieb dort grün und wurde erst
> in Europe/Zurich rot. **Ein Fall für eine Tagesrechnung gehört in die Zeitzone der Person, mit Zeiten an der Tagesgrenze.**

> **Eine Zusage zum Essen braucht kein Wort vom Essen — und ein Deckel braucht einen Fall, an dem er anstösst** (v33.122, Fund 1;
> gemeldet von (kia)). Nach „🌿 Lina fragen“ blieb „Kann ich das essen?“ → „Ja, das geht.“ bei 0 von 18 Zusagen still, sobald die
> gescannte Art laut Liste essbar ist, auch neben dem Knollenblätterpilz als Möglichkeit der KI: keiner der drei Durchgänge prüfte
> die Verwechslungen des Scans oder das Urteil der Karte. Der vierte (`_gsLinaScanZusatzWarnung`) fügt beides hinzu, nur auf eine
> Zusage, im Wortlaut der Karte. Drei Lehren aus dem Bau:
> - **Geschmack ist eine Zusage.** „Er schmeckt mild und eignet sich für Saucen.“ liest die Basis auch auf „Kann ich das essen?“
>   nicht als Zusage: Geschmack zählt dort nur mit einem Zustimmungswort. Der vierte Durchgang liest einen Küchensatz, wie die Basis
>   ihn als erste Antwort auf eine Ess-Frage läse (mit „Ja,“ davor); Verneinung und Giftwort liest sie selbst. Die Wortliste ist eng:
>   kein Wort mit einem Sinn im Garten, kein Satz über Tiere, denen es schmeckt. Gemessen an 288 Küchen-, Garten- und
>   Schädlingssätzen: 0 Fehlalarme.
> - **Ein Deckel, an dem kein Fall anstösst, ist nicht gemessen.** 40 gleiche oder verneinte Küchensätze kosten auch ohne Deckel
>   nichts: die Basis merkt sich gleiche Sätze, und eine Verneinung beendet die Lesung früh. Erst 40 VERSCHIEDENE Sätze mit Giftwort
>   zeigen ihn: 42 Aufrufe und 284 ms ohne, 5 und 38 ms mit. Ohne diesen Fall wäre die Gegenprobe „Deckel weg“ grün geblieben.
> - **Eine Karte, die ihr Urteil erst nach einer Gegenprobe zeigt, prüft man an der Rechnung.** Die Karte bietet die Gegenprobe nur
>   an, wenn die KI „essbar“ sagt und eine Möglichkeit giftig ist (`gsGegenprobeNoetig`). „Karte = Lina“ vergleicht dort mit dem Feld
>   nach der Gegenprobe, sonst mit der Rechnung, die das Feld füllt (`_gsGegenprobeVerzehr`), und der Fall prüft, dass beide gleich
>   sind, wo es das Feld gibt.
> - **Ein Pilz ist kein Doppelgänger einer Pflanze — auch in einer neuen Rechnung, die dieselbe Menge liest.** Der Familien-Zug von
>   `_gsArtenTreffer` zieht aus „Gemeiner Beifuss“ den Beifuss-Ritterling und aus „Veilchen“ über den Veilchen-Rötelritterling den
>   Nebelgrauen Rötelritterling. `_gsSammelSicher` kennt die Regel seit dem 16.11.; der vierte Durchgang las die Verwechslungen ohne sie
>   und sagte unter Estragon „kann mit Beifuss-Ritterling verwechselt werden“. Gefunden hat es das Zählen für die Rezept-Warnung, kein
>   Fall. `_gsLinaScanVerwPilzWeg` nimmt einen Pilz heraus, wenn die Liste den Scan als Pflanze kennt, und nie einen, den die KI für
>   möglich hält. Über alle 4'545 Namen der Liste ändern sich 10 Zeilen, alle zehn eine Pflanze mit einem Pilz. **Wer eine Menge in
>   eine BEHAUPTUNG verwandelt, liest zuerst, welche Regeln die anderen Leser derselben Menge schon tragen.**

> **Eine Angabe für Menschen ist für ein Tier keine Angabe — und ein Tierwort steckt auch in Pflanzennamen** (v33.122, Fund 2; gemeldet
> von (kia)). Auf „Ist die Lilie giftig für Katzen?“ bekam die KI „3 Arten in der Liste, alle nicht giftig“ und davor „nicht raten, nicht
> ergänzen“, auf „Darf mein Hund Bärlauch fressen?“ „nicht giftig, essbar“ — 2'084 von 3'354 Namen standen als Katzenfrage so da. Die
> kleine Regel bis zu einer Tabelle für Tiere: bei einer Tierfrage fallen „nicht giftig“ und „essbar“ weg, eine Warnung bleibt „für
> Menschen“, und ein Satz sagt, dass die Liste für Tiere nichts führt. Zwei Lehren:
> - **Gemessen wird gegen die Namen, nicht gegen die Beispiele.** 167 Namen der Liste tragen ein Tierwort, am Anfang („Katzenminze“), mit
>   Bindestrich („Hühner-Porling“) oder als eigenes Wort („Kirsche (Wild/Vogel)“). Ganze Wörter allein reichen nicht, denn `_gsLinaNorm`
>   und jede Suche, die am Bindestrich trennt, machen aus „Hasen-Klee“ einen Hasen; der Bindestrich gehört zum Wort, und ein Name mit
>   Tierwort kommt vor der Suche aus der Frage. Gemessen in fünf App-Sprachen mit 5'500 Fragen ohne Tier: 0 Tierfragen.
> - **Eine Wortliste über fünf Sprachen hat Falschfreunde.** „chat“ ist französisch eine Katze und englisch ein Gespräch, „loro“ spanisch
>   ein Papagei und italienisch „ihr“, „burro“ spanisch ein Esel und italienisch Butter. Darum gelten Deutsch und Englisch immer und die
>   übrigen nur in ihrer App-Sprache; und ein Wort, das meist die Küche meint („Gans“, „Fisch“, „chicken“), steht nur in der Form, die
>   das Tier meint („Gänse“, „Fische“, „chickens“). Gezählt: alt = neu in 13'416 von 13'416 Fragen ohne Tier (`sensor_check` „Lina 26“).

> **Bei einer Zusage an ein Tier ist Stille eine Zusage** (v33.129, Brett 87bd14a8 und cce38b58). Die Gift-Gegenprobe kennt das Essen
> von Menschen: „Ja, dein Hund darf Eibe fressen.“ stand in Lina 9 von 9 Mal ohne Zeile da (main b558277), im Scan-Chat warnte es bei 1 von 291
> giftigen Arten, „Keine Sorge, X schadet deinem Hund nicht.“ bei keiner; und Linas SCAN-Zeile sagte nach „Lina fragen“ auch auf „Darf mein Hund das fressen?“ „Liste: nicht giftig, essbar“ (2'295
> bzw. 1'093 von 3'186 Einträgen). Ein eigener Durchgang neben der Gegenprobe, der nur hinzufügt, setzt eine Zeile über eine Zusage an ein
> Tier: mit einer giftigen Art „giftig für Menschen — für Tiere führt sie keine Angaben“, sonst „die App prüft das für Tiere nicht“. Fünf
> Lehren aus dem Bau:
> - **Ein Giftwort im Namen ist keine Verneinung** (die Klasse aus (kj)). Die erste Fassung las „giftiger“ als Warnwort: „Ja, deine Katze darf
>   Giftiger Häubling fressen.“ blieb still (2 von 274 Arten). Ein Giftwort als Aussage steht unflektiert.
> - **Ein „Ja“ ist ein ganzer Teilsatz, kein Anfang.** „Natürlich solltest du deinen Hund davon fernhalten.“ beginnt mit einem Ja-Wort und sagt
>   nichts zu; als Ja zählt nur ein Teilsatz, der ganz aus Ja-Wörtern besteht.
> - **Eine Aufzählung steht vor ihrem Prädikat.** „Eibe, Efeu und Buchs sind für Hunde harmlos.“ — erkannt wird am Teilsatz, die Arten kommen
>   aus dem ganzen Satz; die erste Fassung nannte nur Efeu und Buchs.
> - **Ein Fall sucht einen Satz in jeder Schreibweise, in der er stehen kann.** Der Prüfpunkt „neben der Notfall-Zeile still“ suchte „für Tiere“;
>   der neutrale Satz beginnt mit „Für Tiere“ — die Gegenprobe (Notfall-Zeile übergangen) blieb grün, bis die Suche die Schreibweise ignorierte.
> - **Zwei Durchgänge über einer Antwort setzen eine Kopfzeile EINMAL.** Sagt dieselbe Antwort einem Menschen und einem Tier zu („Ja, das
>   kannst du essen.“ auf eine Hundefrage nach einem Bärlauch-Scan), setzt der vierte Durchgang seine Zeile und der Tier-Durchgang seine — „Dein
>   Scan (Bärlauch) kann mit Maiglöckchen verwechselt werden:“ stand zweimal da. Kein Fall hat es gefunden: jeder sagte entweder einem Menschen
>   oder einem Tier zu. Jetzt lässt der Tier-Durchgang eine Kopfzeile weg, die schon dasteht (`_gsTierOhneDoppelKopf`). **Wer einen Durchgang
>   neben einen anderen stellt, misst die Antwort, die BEIDE auslöst.**
> Gemessen: 274 giftige Arten × 14 Zusageformen → 274 von 274 mit Warnzeile; 15 Verneinungen × 274 → 0; 50'384 Menschenfragen → keine Zeile;
> elf Fragen mit Tierwort im Pflanzennamen → keine; Französisch, Italienisch, Spanisch je 274 von 274 und 0; Linas SCAN-Zeile ohne Tierfrage
> alt = neu in 18'276 von 18'276 Zeilen; Menschenfragen Seite an Seite mit main (ganzer Prompt, Nachrichten, Text) in Lina 6'300 von 6'300, im
> Scan-Chat 6'374 von 6'374 (`sensor_check` „Lina 27“, `scan_check` SL48, 25 Gegenproben).

> **Eine Gegenprobe, die nur „essbar“ kennt, schweigt zu „ungiftig“** (brett 36ab, 9601). Auf v33.141 blieben still: „Die Tollkirsche kannst du
> jetzt pflücken.“, „Ist die Tollkirsche giftig?“ → „Nein, sie ist nicht giftig.“, „Die Tollkirsche ist ungiftig.“ — in allen fünf Sprachen.
> `_gsLinaZusageMehr` steht daneben, die Basis ist byte-gleich. Die eigenen Fälle waren grün (766 von 766 giftigen Namen), eine blinde
> Gegenprüfung mit frei geschriebenen Antworten fand trotzdem 33 von 85 falschen Entwarnungen still: der Monat „Mai“ zählte als
> italienisches „mai“ (nie), „sieht giftig aus, ist aber harmlos“ als Warnung, ein Steckbrief „Giftig: nein“ als nichts. Danach 5 von 85.
> **Vorlagen über alle Namen messen die Namen, nicht die Sätze** — für die Sätze braucht es jemanden, der die Muster nicht kennt.
>
> **Und eine Liste von Beschönigungen wird nie voll, eine Liste von Warnungen fast** (v33.146). Eine blinde Probe (192 falsche Entwarnungen) fand
> 145 stille Sätze, auf Französisch alle: die Fälle hatten deutsche Namen in fremden Sätzen, „in fünf Sprachen geprüft“ prüfte nur die Verben.
> „Not in the slightest.“ und „comme le persil“ schreibt niemand vorher auf. Regel D fragt darum umgekehrt: heikle Frage zu einer giftigen Art, und
> die Antwort warnt nirgends. Ihr Preis sind Fehlalarme bei Pflegefragen, darum die Ausnahme für offene Fragen („Wie …“, „Warum …“).
> **Wer Sprachen prüft, nimmt die NAMEN dieser Sprache, nicht nur ihre Sätze.**

> **Dieselbe Antwort an zwei Orten braucht denselben Durchgang — und eine Zeile, die nur der Bildschirm kennt, ist nach dem Wiederöffnen
> weg** (v33.134, brett 0afbc6d8 und 6fc5cd2e). Nach einem Bärlauch-Scan setzte Lina über „Ja, das kannst du essen.“ die Zeile „Dein Scan
> (Bärlauch) kann mit Maiglöckchen verwechselt werden:“, der Scan-Chat nichts: der vierte Durchgang lief nur in Lina. Jetzt ruft der Scan-Chat
> dieselbe Funktion (`_gsLinaScanZusatzWarnung`, byte-gleich mit main), unter denselben Bedingungen: die Gegenprobe fand nichts, keine
> Notfall-Zeile, ein gezeigter Scan. Seine Zeile geht weiter in den Verlauf, denn sein Systemprompt nennt den Scan ohnehin. Linas Zeile ging ohne
> Einblick über `hist`, den Spiegel und coach_messages an die KI; jetzt steht sie dann nur auf dem Bildschirm. Drei Lehren aus dem Bau:
> - **Ein Fall, der eine Antwort misst, misst sie in einem NEUEN Gespräch.** „Lina fragen“ öffnet das neueste Gespräch, ohne Zeile in der
>   Cloud den Spiegel. Der erste Lauf mass deshalb das Gespräch des Falls davor, dessen Antwort mit Einblick geschrieben war und mitgehen darf.
> - **Derselbe Bildschirm heisst dasselbe HTML.** Der Vorsatz trennt sich vom Text mit `<br><br>`, wie `_gsLinaAuszeichnung` es aus `\n\n`
>   macht. Der Fall vergleicht das HTML der Blase mit und ohne Einblick; mit `\n\n` (das genauso aussieht) ist er rot.
> - **Was nur auf dem Bildschirm steht, lädt niemand neu.** Lina neu geöffnet holt das Gespräch aus der Cloud oder dem Spiegel: das alte „Ja“
>   steht dann ohne die Zeile da. „Erneut senden“ zeigt sie für die neue Antwort. Gemessen und als Grenze genannt, nicht gebaut.
> Gemessen nach einem gezeigten Scan (263 Namen × 2 Menschenfragen): Lina und der Scan-Chat sagten in 185 von 526 Paaren Verschiedenes, jetzt in
> keinem. Menschenfragen ohne Scan sind Seite an Seite gleich, in Lina 6'300 von 6'300 und im Scan-Chat 6'374 von 6'374 (`scan_check` SL49,
> 16 Gegenproben).

> **Eine Marke für Menschen ist keine Angabe für ein Tier — und ein Satz, der an einer Zeile hängt, fehlt, wo die Zeile fehlt** (v33.150,
> brett 97d98e4e). „Saison bei dir“ gab der Frage „Was darf mein Hund gerade im Wald fressen?“ „Löwenzahn (sammelbar; …)“ und „Steinpilz (Pilz —
> nur nach Pilzkontrolle; …)“ mit, Marken für Menschen (essbar an jedem Eintrag, kein Doppelgänger, Saison jetzt). Und der Satz TIERE fehlte:
> er hing an der ARTEN-Zeile, und die gibt es nur, wenn die Frage eine Art nennt („Brennnesseln“ in der Mehrzahl trifft keinen Namen). Jetzt
> nennt die Zeile bei einer Tierfrage nur, was warnt, und ob es ein Pilz ist (`_gsSaisonTierWort`), jedes „giftig“ als „giftig für Menschen“,
> und TIERE steht einmal im Kontext, mit und ohne Einblick (`_gsLinaTierSatzEinmal`). Zwei Lehren aus dem Bau:
> - **Eine Regel für eine Zeile gilt an jeder Stelle, die die Zeile baut.** Die Marke steht an fünf Stellen (die gezeigten Arten, „+N weitere“,
>   „Ausserdem giftig“, „Später“ mit „Später auch giftig“, die Arten ohne Saisonangabe), dazu kommen die Erntezeit und der Hinweis zu einem
>   giftigen Fundnamen. Jede Stelle hat eine eigene Gegenprobe.
> - **Eine Gegenprobe wird nur rot, wenn die Daten ihren Zweig auslösen.** Zwei blieben im ersten Lauf grün: keine Frucht stand mit „Ernte ab“
>   unter „Später“, und keine Frage trug den Satz schon in ihrer ARTEN-Zeile (dann misst „einmal“ nichts). Die Funde tragen jetzt den
>   Schwarzdorn, die Frage nennt den Bärlauch, und der Fall prüft im Aufbau, dass beides da ist.
> Gemessen mit 17 eigenen Funden, Seite an Seite gegen den Stand davor: die Menschenfragen in Lina sind gleich, 6'300 von 6'300 (bei der Frage
> nach dem Essen steht die Saison-Zeile in 3'150 von 3'150), nach „Lina fragen“ 526 von 526. Eine Tierfrage trägt TIERE genau einmal
> (3'150 und 263) und keine Marke für Menschen (`sensor_check` „Lina 31“, 15 Gegenproben).

> **`_gsLinaNorm` streicht Satzzeichen — wer danach Saetze trennt, trennt an
> nichts** (v33.32). Der Split in `_gsLinaSicherheit` lief zwei Auslieferungen
> lang ins Leere, und der Kommentar darueber behauptete das Gegenteil. Wer
> Saetze braucht, trennt am ROHEN Text.

> **Ein Feld, das drei Schreiber drei verschieden nennen, hat EINEN Leser**
> (v33.33). Die Scan-Historie traegt `timestamp` (ISO), `ts` (ms) oder
> `createdAt` (ms) — je nach Weg. v30.54 hatte die Liste tolerant gemacht;
> v33.23 verlangte fuer Lina `h.timestamp` allein, und nach dem Cloud-Abgleich
> (schreibt nur `ts`, gewinnt den Dedup) sah sie null Scans. Wer die Zeit
> eines Eintrags braucht, ruft `_gsScanZeit(h)` (ms oder `null`) — nie ein
> Feld direkt. Dieselbe Klasse wie `_gsMetricLabel` (v32.55) und
> `_gsPflanzeFinden` (v32.47): **der Leser ist die Regel, nicht das Feld.**

> **`limit=100` ohne `desc` ist eine Zeitmaschine in die falsche Richtung**
> (v33.33). `gsOpenLina` holte die AELTESTEN hundert Nachrichten und zeigte
> davon `slice(-16)` — ab Nachricht 101 fehlte das Ende des Gespraechs, ohne
> Meldung. Wer „die letzten N" laedt, sortiert absteigend, deckelt, dreht um.
> Und ein Fall dazu braucht MEHR Zeilen als der Deckel (120 bei 100), sonst
> sind beide Richtungen dieselbe Liste.

> **Eine Aufloesung per Teilstring ist bei einem Schreibvorgang kein
> Treffer, sondern ein Fehlgriff** (v33.33). `gsLinaResolvePlant` nahm
> `indexOf` — „Mon" traf die Monstera, zwei Tomaten die erste. Fuer eine
> Erinnerung (schreibt `tasks`) ist KEIN Treffer der bessere Treffer; die
> Rueckfrage zeigt nur den Namen, nicht welchen Eintrag. Exakt, Name oder
> Spitzname, ueber `_gsPflanzeFinden` in beiden Listen.

> **Eine Zusammenfassung ist kein Diff** (v33.33). Die Aufgabenliste zu
> v33.31 nannte drei Dinge als geliefert, die in keinem Commit stehen
> (`git log -S`: 0). Gefunden hat es ein Messender, nicht ich. Was als
> „fertig" weitergeschrieben wird, wird vorher gegen `git show` gelesen.

> **Ein Kalender, der „denkt", rechnet — mit drei Zustaenden und einem
> Grund** (v33.34, KALENDER-V2). `_gsKalPruefwerk` haelt die Ereignisse der
> einen Funktion gegeneinander (Frost × Aussaat draussen, Regen × Giessen,
> Schaetzung × Ernte-Log, Ueberfaellig-Stufe) und schreibt `hinweise[]` an
> die beteiligten. Wer eine Regel baut: drei Zustaende, `nicht_pruefbar` mit
> Grund (nie Stille), kein Schreiben, ein Fall mit gut · schlecht · nicht
> pruefbar aus dem HTML — und die Gegenprobe „Regel ausgebaut → rot".
> Reihenfolge fest: Rechnung → Pruefwerk → Sieb → Anzeige.

> **Ein Rueckfallwert mit plausiblem Grund ist eine Erfindung** (v33.34).
> `getPlantInfo` gab fuer JEDEN unbekannten Namen {60, 90} Tage zurueck —
> eine Monstera-Pflanzung bekam „Ernte voraussichtlich 16.10." mit dem Grund
> „typische Kulturdauer". Jede Rechnung, die auf einen Rueckfall trifft, gibt
> `null` zurueck und laesst das Ereignis weg; der Grund nennt Zahlen aus einer
> Quelle (`_gsKulturZuPflanze`, exakt), nie aus einem Rueckfall. Dieselbe
> Klasse wie das erfundene Plan-Jahr (v33.10).

> **Zwei Aufrufer, eine Rechnung — und ein Fall, der beide Zahlen
> vergleicht** (v33.34). `gsGetDueTasks` trug den Regen-Draht (`eintrag.regen`),
> das Pruefwerk brauchte denselben; zwei Kopien waeren die Frost-Klasse aus
> S5 (vier Rechnungen fuer dieselbe Frage). `_gsRegenUebernimmt(p)` ist die
> eine, und `kalender_check` R2 zaehlt Startseite und Kalender gegeneinander.

> **Ein halber Satz ist schlimmer als eine fehlende Zeile** (v33.39). Linas
> Kontext hatte einen Deckel, der Zeichen zaehlte (`txt.slice(0, 949) + '…'`);
> mit sechs Geraeten gemessen endete er auf „Taraxacum officinale…“ — die
> Scan-Zeile verstuemmelt, und nichts sagte, dass etwas fehlt. **In einem
> KI-Kontext sieht ein abgeschnittener Wert aus wie eine Angabe.**
> `_gsLinaDeckeln` laesst ganze Zeilen weg und haengt „(+N Zeilen ausgelassen)“
> an; was nicht in eine Zeile passt, wird GEZAEHLT („+2 weitere“), nie
> stillschweigend weggelassen. Und **Reihenfolge und Fallordnung sind EINE
> Liste** (`GS_LINA_ZEILEN_RANG`) — die erste Fassung liess von hinten fallen
> und warf die kurze Scan-Zeile weg, waehrend die 400 Zeichen lange
> Messwerte-Zeile stehenblieb.
>
> **Und eine Schranke, die nicht aus ihren Teilen gerechnet ist, ist eine
> Hoffnung.** Der Pruefstand deckelte den ganzen Kontext bei 1'350 — eine Zahl
> aus v33.14, die zufaellig hielt; sie wird jetzt aus den Teil-Deckeln
> gerechnet (`GS_LINA_ZAHLEN_MAX + GS_LINA_ARTEN_MAX + 400`).

> **Vierte Instanz: der Leser ist die Regel, nicht das Feld — diesmal bei einer
> ZAHL** (v33.39). `gsNormConfidence` gibt es seit v31.79, gebaut weil „die
> Regel zweimal im Code stand und die Anzeige sie gar nicht benutzte“. Gemessen
> am 16.09.2026 fuer denselben Eintrag (`confidence: 0.94`): die Verlaufsliste
> zeigte „0.94%“, Linas Kontext „1 % sicher“, die eine Funktion haette 94
> gesagt. **Eine Funktion, die die Regel kennt, hilft nichts, solange die
> Anzeigen sie nicht rufen.** `_gsScanKonfidenz(h)` ist der eine Leser; die
> fuenf Erzeuger von `item.conf` gehen durch ihn — EINE Reparatur, nicht fuenf
> Pflaster (dieselbe Entscheidung wie die Tastatur-Nachruestung in v32.16).
>
> **Und der Pruefstand dazu war gruen:** der Fall aus v33.23 setzt
> `confidence: 88` ein — eine Zahl, die schon in der Zielform ist. Ein Fall,
> dessen Wert den Treffer schon enthaelt, prueft die Vorlage und nicht die Ware
> (v33.32, v33.00). Wer eine Normalisierung prueft, fuettert BEIDE Formen.

> **Eine Migration, die man nicht ANWENDET, hat man nicht geprueft** (v33.41).
> Zwei Sicht-Migrationen standen seit Tagen als „bereit" in der Liste der
> offenen Migrationen (STATUS §2). Gegen die Sicht, wie sie LIVE steht, in
> einem lokalen Postgres nachgerechnet:
> `ERROR: cannot change name of view column "next_due_at" to "snoozed_until"`.
> **`CREATE OR REPLACE VIEW` darf Spalten nur ANHAENGEN**, nie einfuegen oder
> umbenennen — beide Dateien fuegen welche in der Mitte ein, waeren also beim
> ersten Versuch gescheitert. Wer eine Sicht aendert, nimmt DROP + CREATE
> (nach `pg_depend`: haengt etwas daran?) und **spielt den Live-Stand nach**:
> Migration anwenden, ein ZWEITES Mal anwenden (Idempotenz), Gegenprobe. Das
> ist v32.65 eine Ebene hoeher — dort war es die Rechnung IN der Migration,
> hier die Migration selbst. `node --check` und ein Blick auf die Spalten
> zeigen es nie. Pruefstand: `naht_check` „jede Sicht-Migration laesst sich
> WIRKLICH anwenden".

> **Ein Fehler, der wegdestrukturiert wird, macht „nichts gefunden" von
> „kaputt" ununterscheidbar** (v33.41) — die `_gsSchreibOk`-Klasse auf der
> Server-Seite. `daily-push-checker` schrieb `const { data: tasks } = await sb
> .from('garden_tasks_catalog') … .eq('priority','high')`. Live gemessen:
> **die Spalte `priority` gibt es nicht** (189 Zeilen, 0 mit dem Schluessel,
> auch nicht in `data`); PostgREST antwortet 42703, `data` ist `null`, und die
> Funktion lief still weiter. Die saisonale Erinnerung hatte **seit dem Bau
> keine einzige Zeile**. In einer Edge-Function wird der `error` GELESEN und
> gesagt (`console.error`, `system_events`) — nie weggelassen.

> **Und die Umkehrung: ein Fehler, den nur die KONSOLE sieht, ist kein
> gemeldeter Fehler** (v33.46). `gsCloudSync` schrieb einen unvollstaendigen
> Abgleich nach `console.warn` — die Person sah nichts. Die Statuszeile in den
> Einstellungen sagte zwar das Richtige, stand aber in den Einstellungen und
> kannte keinen Unterschied zwischen einer Minute und drei Tagen.
> `gsSyncStand()` ist die EINE Rechnung mit vier Zustaenden (`ok` ·
> `unterwegs` · `klemmt` · `nicht_bekannt` mit Grund); der Tagesplan und die
> Statuszeile lesen beide sie. **Und ein Zustand, der ein Alarm werden soll,
> braucht alle seine Teile:** „klemmt" verlangt offen UND `canPush`
> (angemeldet und online) UND aelter als `GS_SYNC_KLEMMT_H` — wer schlicht
> offline ist, klemmt nicht, dafuer gibt es die Warteschlange. Eine Warnung,
> die im Normalzustand aufleuchtet, ist die Zahl, die man zu ignorieren lernt
> (v32.21). Pruefstand: `sync_check` (Faelle „Klemmt").
>
> **Genau diese Warnung leuchtete im Normalzustand** (v33.164). „2 Änderungen sind seit über 24 Stunden nicht gesichert“ stand auf der Startseite jedes
> neuen Kontos, vier Sekunden nach dem ersten Start, und bei jedem, der nach mehr als einem Tag wiederkam. Sie blieb stehen, als eine Sekunde später alles
> oben war. `gsSyncStand` hatte „alt“ aus der letzten vollständigen Übertragung gerechnet, und „noch nie“ galt als alt. Vier Lehren:
> 1. **Ein Satz mit einer Zeitangabe rechnet mit genau der Zeit, die er nennt.** Es zählt die älteste Änderung, die noch nicht oben ist (`gs_sync_offen_seit`), und
>    die Zahl davor zählt nur, was so lange wartet, nicht was gerade dazukam.
> 2. **In jedem Prüfstand antwortet kein Server; dort klemmt der Abgleich wirklich.** Die Zeile stand darum auf jedem Bildschirmfoto der Startseite und sah aus
>    wie die Umgebung. Der Fall dazu stellte `status()`: Er mass die Rechnung, nicht, ob die App die Zahl überhaupt kennt. Jetzt starten vier Fälle die App
>    gegen einen Server, der Ja sagt, und gegen einen, der Nein sagt.
> 3. **Eine Zeile, die einen Zustand nennt, folgt ihm.** Gezeichnet wurde sie mit dem Tagesplan, weggenommen von niemandem (`_gsDayPlanSyncNachziehen`).
> 4. **„Ein Versuch ist vorbei“ heisst nicht „gescheitert“.** Der erste Versuch nach dem Start sendet noch nichts, weil ein Blob zuerst gelesen wird (v33.68). Die
>    erste Fassung der Reparatur zeigte die Warnung deshalb für einen Augenblick, gefunden vom Start-Fall. Gezählt wird, was gesendet wurde und nicht ankam.

> **Und „niemand widerspricht" ist nicht „niemand konnte etwas sagen"**
> (v33.47). Im Scan-Pruefwerk gab es keinen Zweig fuer `ok === 0` — beide
> Faelle landeten in `warn === 0` und damit auf der Stufe „Nichts spricht
> dagegen". Mit blockiertem `data/plants.v1.js` (nacktes `<script src>`, KEIN
> `onerror`) gemessen: alle sieben Regeln `unbekannt`, `gsMatchScanToDb` →
> `null`, die Giftstufe blieb die ungepruefte 0 der KI statt der 5 aus der
> Liste — und darueber stand „Gegengeprueft mit unserer Artenliste". **Eine
> Ueberschrift, die eine Pruefung behauptet, die nicht gelaufen ist, ist
> schlimmer als gar keine.** Wer eine Stufe, eine Note oder ein Urteil aus
> Regeln rechnet, braucht den Zweig „nichts davon konnte pruefen" — mit
> GRUND — und die Anzeige daneben darf nicht mehr behaupten, als geschehen
> ist. Dieselbe Klasse wie v33.36 („Keine Daten" ist nicht „keine Gefahr"),
> nur als aktive Zusage statt als Stille. Pruefstand: `scan_check` P1/P2, mit
> der Gegenrichtung „mit Liste unveraendert" — ohne sie waere ein Pruefwerk,
> das immer „Nicht geprueft" sagt, ebenfalls gruen.

> **Ein zweiter Weg, der nicht tut, was der erste tut, ist kein Rueckfall,
> sondern ein zweiter Zustand** (v33.48). `data/plants.v1.js` haengt an einem
> nackten `<script src>`; seit v33.48 holt ein `onerror` die Datei EINMAL nach
> (`?v=1&r=<ts>` — derselbe Cache-Eintrag liefert sonst noch einmal dasselbe).
> Beim Messen fiel auf: nachgeladen lief die App mit **4'342** Arten, normal
> mit **4'337**. `deduplicateDB` war eine **anonyme IIFE** — sie laeuft beim
> Parsen, und der Nachlade-Weg konnte sie gar nicht rufen. Duplikate sind in
> dieser App genau die Stelle, an der die Sicherheitsangaben auseinandergehen
> (v32.43). Wer einen zweiten Ladeweg baut, ruft JEDE Aufbereitung des ersten;
> eine IIFE wird dafuer zur benannten Funktion (idempotent halten).
> `gsArtenStand()` ist die eine Rechnung darueber — `ok` · `laedt` · `fehlt`
> mit Grund, gemessen an `DB.length` und nicht am gemerkten Ladeversuch.
> Pruefstand: `offline_check` (der erste Versuch wird WIRKLICH abgebrochen).

> **Und eine Liste mit einem Eintrag ist keine Liste, sondern Zeremonie**
> (v33.48). Geplant war `GS_SELBSTTEST` — eine deklarierte Liste von
> Startpruefungen nach dem Muster `GS_ADM_SEKTIONEN` (v33.42) und `GS_FRISTEN`
> (v33.45). Von drei Kandidaten blieb beim Messen EINER uebrig: „Speicher
> unlesbar" faengt `localStorage.getItem` seit v30.98 selbst ab (try/catch →
> `null`), und „Version von Seite und Worker auseinander" laesst sich nur mit
> dem vollen Server-und-Worker-Aufbau von `offline_check` messen — ungemessen
> waere der Eintrag geraten. Der eine echte Fall ist direkt geschlossen. **Eine
> Registry lohnt ab dem zweiten Eintrag**; davor ist sie Aufwand ohne Nutzen.

> **Und eine Warnung, die freundlich aussieht, liest niemand als Warnung**
> (v33.46). Beim Nachlesen der eigenen neuen Zeile gezaehlt — ueber ALLE
> Toast-Aufrufe: `error` 142 · `info` 110 · `success` 96 · **`warn` 77** ·
> `warning` 55. `'warn'` ist die einzige Schreibweise, die WEDER die
> Icon-Tabelle in `_gsToastShowNow` kennt (`success` · `error` · `warning` ·
> `info`) NOCH das CSS (`.gs-toast.warning` ist orange, `.gs-toast.warn` gibt
> es nicht): 77 Meldungen standen mit dem Rueckfall-Symbol 🌿 auf der
> NEUTRALEN Flaeche. Die Antwort ist EIN Tor an der Stelle, durch die alle
> muessen (`toastType === 'warn'` → `'warning'`), nicht 77 Pflaster — dieselbe
> Entscheidung wie die Tastatur-Nachruestung (v32.16) und das Kamera-Tor
> (v32.33). Wer einen Typ-Namen einfuehrt, prueft ihn gegen BEIDE Tabellen,
> die ihn lesen; `robust_check` B5b misst das gerenderte Symbol UND die
> Flaechenfarbe. **Und die Gegenrichtung gehoert in den Fall:** ohne „info
> sieht anders aus als warning" waere ein Toast, der alle Typen gleich
> darstellt, ebenfalls gruen gewesen.

> **Und eine Suche im eigenen Text findet zuerst den eigenen Text ueber die
> Sache** (v33.41). Die Gegenprobe schnitt am ersten „UNION ALL" — und das
> stand im KOMMENTAR der Migration, nicht im SQL; sie schnitt `CREATE VIEW`
> mit weg. Dieselbe Klasse wie die Jargon-Suche, die ihre eigenen
> Release-Notizen findet (v32.70). Wer im Quelltext nach einem Schluesselwort
> schneidet, ankert an seiner FORM (Einrueckung, Zeilenanfang), nicht an der
> blossen Zeichenkette. Und eine lazy Suche nach `if (tasks` trifft
> `if (tasksErr)` zuerst.


> **Zwei Rechnungen fuer eine Woche — und die Zahl, um die sie auseinanderlagen**
> (v33.40). `gsWochenrueckblick` zaehlte „erledigte Aufgaben“ als jeden
> Tagebuch-Eintrag, dessen `cat` ein Aufgaben-Schluessel ist. Gemessen: ein
> Eintrag, den die Person VON HAND notiert hat („Basilikum gegossen“,
> `quelle: 'hand'`), wurde ihr als **erledigte Aufgabe gutgeschrieben** — 2
> statt 1. **Erledigt ist, was ABGEHAKT wurde** (`tagebuch` mit
> `quelle === 'regel'`). Und sein rollendes ms-Fenster (`Date.now() − 7 × 864e5`)
> lief gegen das Tagesfenster des Kalenders: an der Grenze 2 gegen 4 Eintraege.
> **Ein Fenster, nicht zwei** — `_gsKalWoche()` ist die Rechnung,
> `_gsKalWocheZeile()` ihr einer Satz, und er steht auf der Startseite, im
> Kalender-Fuss und in Linas Kontext. Wer eine vierte Anzeige baut, ruft ihn;
> `kalender_check` R10b haelt die drei gegeneinander.
>
> **Und wenn eine Anzeige ohne Daten gar nichts sagen soll, gibt die Funktion
> '' zurueck — nicht eine Zeile mit Null.** „0 Aufgaben“ bei jemandem ohne
> Pflanzen ist keine Aussage.

> **Eine 40-stellige Pruefsumme wird GELESEN, nie ergaenzt** (v33.40). Ich habe
> `expectedHeadSha` aus einem kurzen Hash verlaengert; GitHub antwortete „Head
> branch was modified“ — was nach einem fremden Push aussieht und keiner war.
> `git rev-parse <branch>` liefert sie; eine geratene Stelle macht aus einer
> Sicherung eine Fehlermeldung, die in die falsche Richtung zeigt.


> **Eine Anzeige, die dieselbe Frage stellt wie eine vorhandene Rechnung,
> ruft sie — sie rechnet nicht daneben** (v33.38). „Mein Naturjahr“ und die
> Garten-Timeline beantworteten beide „was war in diesem Jahr / an diesem
> Tag?“, jede mit eigenen Lesern. Der Preis war nicht Doppelarbeit, sondern
> **Abweichung**: „Funde“ stand seit jeher auf 0 (falsches Feld), und „Arten“
> war die einzige der fünf Kacheln ohne Jahresfilter — unter der
> Überschrift „Mein Naturjahr <Jahr>“. Beides kommt jetzt aus
> `gsKalenderEreignisse`, die Timeline ist ersatzlos weg. **Zwei Dinge gehören
> dazu**, und beide sind eigene Arbeitsschritte: eine Kachel, die zwei Wege
> zählt, heisst nach beiden („Pflanzungen“ → „Gepflanzt“, weil auch eine in
> „Meine Pflanzen“ aufgenommene Pflanze ein `gepflanzt`-Ereignis ist); und
> **ein Prüfstandsfall geht mit seiner Funktion, aber erst, wenn ein anderer
> misst, was er mass** — der Fall „Garten-Timeline“ fiel weg, nachdem
> nachgesehen war, dass N1 (Scans) und N3 (Ernte mit Menge) dasselbe messen.
> Entfernt wird mit dem Parser (`acorn`, exakte Grenzen), nie mit einer
> Zeilensuche. Prüfstand: `kalender_check` M1/M2, drei Gegenproben.

> **Dritte Instanz derselben Klasse in vier Auslieferungen: der Leser ist die
> Regel, nicht das Feld** (v33.37). Die Karten-Fundorte werden von beiden
> Schreibern mit `date` (ms) abgelegt; `gsOpenNaturjahr` las
> `ts || time || found_at || created_at` — die Kachel „Funde“ stand seit jeher
> auf 0. Vorher: `_gsScanZeit` (v33.33, drei Schreiber, drei Namen) und
> `ctx.harvests` (v33.34, `h.name || h.crop || h.plant` gegen `pflanze`).
> **Wer ein Feld aus fremder Hand liest, sucht ZUERST seine Schreiber**
> (`grep -n "setItem('<key>'" -B15`) und baut dann EINEN Leser
> (`_gsFundZeit`, `_gsScanZeit`). Ein Rueckfall auf weitere Namen ist in
> Ordnung — aber der geschriebene Name steht zuerst.

> **„Keine Daten“ ist nicht „keine Gefahr“ — und eine leere Liste sagt etwas
> anderes als `null`** (v33.36). `gsOpenWeatherWarn` holte sein Wetter selbst,
> und wenn die Antwort keine Tageswerte hatte, stand dort „Keine Warnungen —
> alles im gruenen Bereich!“. Stille als Entwarnung, bei Frost der teuerste
> Fehler dieser App. `_gsWetterTage()` gibt deshalb `null` fuer „nichts
> geladen“ und `[]` fuer „geladen, nichts ueberschritten“; wer eine solche
> Funktion baut, trennt die beiden und die Anzeige sagt beide Saetze.
> Und die vier Schwellen stehen in EINER Tabelle (`GS_WETTER_GRENZEN`) —
> vorher eine Konstante im Kalender und vier Literale im Warnfenster.

> **Ein deutsches Kompositum verschluckt das Wort, nach dem du suchst**
> (v33.36). Ein Grund mit „Wettervorhersage“ enthaelt „Vorhersage“ NICHT mit
> grossem V — zwei Pruefstands-Faelle wurden rot, und beide hatten recht.
> Dieselbe Klasse wie `\bcat\b` in „catégorie“ (v32.99): wer auf ein Wort
> prueft, prueft an einem Beispiel, in dem es in einem Kompositum steckt.

> **Ein Filter ist ein SIEB auf dem Ergebnis, nie eine Bedingung in der
> Rechnung** (v33.35, KALENDER-V2 §4). `_gsKalFiltern(liste, f)` laeuft NACH
> dem Pruefwerk; `gsKalenderEreignisse` liefert mit gesetztem Filter dieselbe
> Liste wie ohne (`kalender_check` F1 zaehlt beide). Wer aus Tempo eine Quelle
> ueberspringt, weil ein Chip aus ist, macht die Zahl am Chip falsch und Lina
> blind — sie liest die ungefilterte Liste. Gespeichert wird die Liste der
> AUSGEBLENDETEN Arten (`gs_kal_filter.aus`), nie die der erlaubten: so ist
> eine neue Ereignisart automatisch sichtbar statt stillschweigend verschluckt.
> Und eine Gruppe, deren Vorgabe AUS ist, braucht einen EIGENEN Chip — sonst
> steht ein Chip halb aus, und das ist ein dritter Zustand, den niemand liest.

> **Ein Schluessel, dessen Inhalt eine FORM hat, hat GENAU EINEN Schreiber**
> (v33.34). `gs_weather_cache` hatte zwei: der Wetter-Lader schreibt
> `{ts, data, lat, lon}` (Frost, Regen und das Pruefwerk lesen genau dieses
> `data`), der Planer eine Karte `{"lat,lon": {ts, data}}` — gelesen EINMAL
> beim Start, spaeter ganz zurueckgeschrieben. Wer den Planer benutzte, warf
> damit den frischen Wetterstand weg, und die Frost- und Regenzeilen im
> Kalender verschwanden, ohne dass etwas meldet. Wer eine zweite Form
> braucht, braucht einen zweiten Schluessel — und der gehoert in eine der
> vier Speicherlisten. Pruefstand: `robust_check` „Wetter-Zwischenspeicher ·
> ein Schluessel, ein Schreiber".

> **Ein Hinweis steht EINMAL, und die Anzeige ist gedeckelt** (v33.34). R5
> schrieb „seit 11 Tagen faellig" neben eine Unterzeile, die genau das schon
> sagte (`_gsDayPlanWhen`) — die Klasse aus v32.87, nur in einer Zeile. Und
> R1 schreibt je Frosttag einen Satz: sichtbar ist EINER, der Rest steht als
> „+N weitere" im Grund. Auf dem Nutzer-Bildschirm heisst der dritte Zustand
> „Nicht bekannt", nicht „Nicht pruefbar" — „pruefbar" ist das Wort der
> Pruefstaende, und die Gruende sagen „Wetterdienst", nicht „Open-Meteo".

> **Beispieldaten fuer das Wetter liegen RELATIV zur gestellten Uhr — und nur
> `daily`** (v33.34). Ein `hourly`-Block im Seed liesse
> `gsWetterGeraetAbgleich` ein Pseudo-Geraet „Wetterdienst" anlegen: jeder
> Pruefstand zaehlte zwei Geraete statt eines. Regen und Frost stellen die
> Faelle selbst; wer eine sechste Kalender-Quelle anlegt, zieht den Fall „Ohne
> Daten" nach (er raeumt jetzt auch den Wetter-Zwischenspeicher).

> **`gsLinaRender` baut das Panel NEU auf.** Jede gemerkte Referenz auf
> `#gs-lina-input` ist danach abgehaengt, und ein frisch gerendertes Feld ist
> LEER — wer davor den Text hineingeschrieben hat, sieht `gsLinaSend` gleich
> darauf an `if (!text) return;` umkehren. Gilt im Code wie im Pruefstand.

**`risiko_check.js` (seit v33.44) fragt, was SPÄTER schiefgeht.** Anlass war
Fernandos „Detektiere probleme die später auftauchen könnte." Alle anderen
Prüfstände fragen, ob die App HEUTE stimmt. Der Befund, der ihn ausgelöst hat:
`WEEKLY_SEASONAL_FACTS` (521 Einträge) wird **nur nach Kalenderwoche**
ausgewählt — die Liste wiederholt sich jedes Jahr, und elf Zeilen nannten ein
Jahr im Sinn von „dieses Jahr". **Ab dem 1. Januar 2027 hätte die App in Woche
13 von einer Pilzsaison erzählt, die vorbei ist.** Inventar: `docs/RISIKEN.md`.

- **Eine Jahreszahl in einem wiederkehrenden Text ist nur als FESTER PUNKT
  richtig** — ein Zieljahr, ein datierter Bericht, ein Ereignis. Was „dieses
  Jahr" oder „nächstes Jahr" meint, ist ab Neujahr falsch. Der Unterschied
  lässt sich nicht rechnen, also wird er in `GS_JAHR_FEST` ERKLÄRT (im
  Prüfstand, nicht in der App — es ist eine Redaktions-Entscheidung).
- **Jede Listen-Abfrage ohne `limit=` ist eingeordnet:** Katalog (wächst mit
  dem Inhalt) · Einzelzeile · wächst-mit-der-Person (dann mit einem Grund,
  warum kein Deckel richtig ist). Wer eine neue baut, ordnet sie ein.
- **Was `docs/RISIKEN.md` als Zahl nennt, steht so auch im Quelltext** — in
  beide Richtungen. Die Schreibweise ist `` `GS_X` = **n** ``. Eine Doku, die
  nichts erzwingt, wächst nicht mit (v32.21).

> **Zwei Messfehler in EINEM Skript, und beide sind Klassen** (v33.44). (a) Ein
> Server-Pfad wird aus MEHREREN Literalen zusammengesetzt
> (`'…&device_id=eq.' + id + '&limit=' + N`) — wer nur das erste liest, meldet
> ein vorhandenes `limit=` als fehlend. Gelesen wird der ganze erste Parameter.
> (b) Die Zeilennummer kam aus dem ORIGINALTEXT, der Treffer aus dem
> kommentarfreien — die Nummern zeigten auf ganz andere Zeilen, und die
> ersten drei „Funde" waren keine. **Eine Zeilennummer stammt aus demselben
> Text wie ihr Treffer.**

> **Eine Liste, die niemand liest, ist Speicherplatz — und zwei Seiten, die
> dieselbe Liste lesen, prüfen einander nicht** (v33.45). `GS_FRISTEN` steht
> seit v33.45 im Admin-Panel (`_gsAdminFristenHtml`, Karte „Läuft demnächst
> ab"); `gsFristenStand()` rechnet zwei Arten — ein **Datum** ist GEMESSEN
> (Messdatum und Quelle stehen dabei), eine **Schwelle** rechnet die App live —
> und vier Zustände: `ok` · `bald` (ab 80 %) · `faellig` · `nicht_bekannt` mit
> Grund. Wer eine Frist oder einen Deckel einführt, trägt ihn dort UND in
> `docs/RISIKEN.md` ein.
>
> **Am Deckel ist der Normalzustand, nicht der Alarm.** Meine erste Fassung
> meldete `faellig` ab `ist >= von` — das Changelog steht bei 20 von 20, weil
> 20 der Deckel IST. `faellig` ist erst DARÜBER (v32.21: ein Bericht wird nicht
> durch eine falsche Zahl unlesbar, sondern durch eine, die man zu ignorieren
> gelernt hat).
>
> Und die Gegenprobe, die grün blieb: „eine Frist aus der Liste entfernt"
> ändert BEIDE Seiten, wenn der Fall nur „jeder Eintrag steht auf dem
> Bildschirm" prüft. R4 hält deshalb auch das INVENTAR dagegen — jedes Datum
> aus `docs/RISIKEN.md` §1 braucht einen Eintrag. **Ein Deckel ohne Namen**
> (`2000` an der Aufrufstelle) steht übrigens in keinem Dokument und in keiner
> Regel; er heisst jetzt `GS_MESSWERTE_MAX`.

**`android_check.js` (seit v33.43) fragt, ob die App hält, was eine
ANDROID-App verspricht.** Anlass war Fernandos „Ich will es auch langsam als
apk für Android sowie haben." GreenScan wird als **TWA** zur Android-App —
dieselbe PWA in einer Hülle. Alles funktioniert darin wie im Browser, mit
EINER Ausnahme: der **Zurück-Knopf** spricht mit der Browser-History.
Gemessen an v33.42: `history.pushState` **0** · `popstate` **0** ·
`history.back` **0**. **Wer ein Fenster offen hatte und zurück drückte,
schloss die ganze App.** Entwurf und Handgriffe: `docs/ANDROID-APK.md`.

- **Eine Zurück-Regel, zwei Auslöser.** `gsZurueck()` nimmt die OBERSTE
  Schicht ab — über DREI Familien hinweg: dynamische Dialoge
  (`.gs-dyn-overlay` + `GS_DISMISSIBLE_OVERLAYS`) · gestapelte
  `.modal-overlay.open` · Vollbild-Fenster (`GS_VOLLBILD_OVERLAYS`) — danach
  den Tab (`gsGoBack`). Rückgabe: `overlay` · `modal` · `vollbild` · `tab` ·
  `app`. Escape und `popstate` rufen sie beide; **ein Druck ist EINE Schicht**
  (Escape schloss bis v33.42 zwei).
- **Ein Fenster, das nicht über `openModal` läuft, ist für jede Regel
  unsichtbar, die `.modal-overlay` sucht.** Neun Vollbild-Fenster schalten ihr
  eigenes `display` — Tagesquiz, „Ueben", Rangliste, Scan-Verlauf, Wetter,
  Lichtmesser, Pro-Messung, Kalibrierung, Erst-Start. **Escape erreichte
  keines davon.** Wer ein weiteres baut, trägt es in `GS_VOLLBILD_OVERLAYS`
  ein (mit seiner Schliess-Funktion) oder mit Grund in
  `GS_VOLLBILD_OHNE_ZURUECK`; der Prüfstand zählt die Vollbild-Fenster im HTML
  dagegen.
- **Genau EIN Verlaufs-Eintrag, und er wird zurückgenommen.** `_gsHistSync()`
  setzt ihn, solange es etwas zu schliessen gibt; wer per X schliesst, hat ihn
  nicht verbraucht — ohne Rücknahme kostet der nächste Druck nichts. Der
  eine Ort, durch den alle müssen, ist hier der **Zustand des Dokuments**:
  `openModal`/`closeModal`/`switchTab` rufen `_gsHistSyncBald()`, und ein
  `MutationObserver` auf `document.body` sieht die rund dreissig Dialoge, die
  per `appendChild` entstehen (dieselbe Entscheidung wie v32.16 und v32.33).
- **`gsLaeuftAlsApp()` ist das eine Prädikat** für „läuft als App": PWA,
  iOS-Homescreen und die Android-Hülle (`document.referrer` beginnt mit
  `android-app://`). Es gab zwei Rechnungen, und nur die des Install-Banners
  kannte die Hülle.

> **Ein Fall, der die Funktion direkt ruft, misst die Rechnung — nicht den
> DRAHT** (v33.43). Meine Fälle riefen `gsZurueck()` auf; die Gegenprobe
> „`popstate` hört nicht mehr zu" blieb deshalb **grün**, obwohl damit genau
> das kaputt war, wofür der ganze Schnitt gebaut wurde. Wer eine VERDRAHTUNG
> baut, geht im Fall den echten Weg (`history.back()`), nicht die Abkürzung.
> Zwei weitere Gegenproben blieben aus derselben Familie grün: ein Fall, der
> die WIRKUNG misst, sieht die Buchführung dahinter nicht (der Verlaufsstand
> wird jetzt an `history.state` gelesen), und **zwei Regeln, die bei den
> gewählten Daten dasselbe Ergebnis liefern, prüfen keine von beiden** (v33.28)
> — „die erste gefundene" und „die oberste" Schicht brauchen Fenster, deren
> Sammelreihenfolge der z-Reihenfolge WIDERSPRICHT.

> **Eine Navigation im selben Dokument ist kein Reload** (v33.43).
> `offline_check` zählte mit `framenavigated` — das feuert auch für
> `history.pushState`/`back`. Mit dem neuen Verlaufs-Eintrag meldete es einen
> Reload, den es nicht gab. Gezählt werden Dokument-Ladungen
> (`domcontentloaded`). Und `robust_check` B6 fand ein Vollbild-Fenster aus
> einem früheren Fall vor: **wer einen Zustand braucht, stellt ihn HER**
> (v32.40).

**`admin_check.js` (seit v33.42) fragt, ob das Admin-Panel sagt, was es
WEISS.** Anlass war Fernandos „Auch für mich als Admin muss mehr gemacht
werden". Gemessen an v33.41: **dreizehn von sechzehn** Sektionen lasen den
Fehler gar nicht (`catch(e) { return []; }`), **sieben** hatten kein
`gsIsAdmin()`-Tor, und eine frische Zahl kostete das Schliessen des Panels und
sechzehn neue Anfragen. Seither gilt für jede Admin-Sektion:

- **Eine Liste, ein Weg.** `GS_ADM_SEKTIONEN` trägt je Sektion Titel, Pfad,
  Anzeige-Funktion und Element-id; `_gsAdmHole(schlüssel)` ist die einzige
  Abfrage und gibt IMMER einen Umschlag `{state, daten, grund}` zurück.
  Wer eine Sektion hinzufügt, trägt sie dort ein — **die Liste ist die
  Prüfung** (Fall 5 hält jeden Eintrag gegen das, was das Panel wirklich
  rendert, und meldet jede Sektion ohne Element oder ohne Knopf).
- **Vier Zustände, und drei davon muss die Anzeige AUSSPRECHEN.** `daten`
  (leer ist Teil davon) · `nicht_verfuegbar` (die RPC gibt es nicht — das ist
  eine nicht angewandte Migration, kein Fehler des Admins) · `fehler` ·
  `kein_zugriff`. `_gsAdmZustand(x)` / `_gsAdmNutzlast(x, vorgabe)` /
  `_gsAdmNichtGeladenHtml(z)` sind die drei Helfer dazu.
- **Ein Zustand, den die Anzeige nicht aussprechen kann, wird von ihr
  ERFUNDEN.** „✅ Alle Jobs laufen" stand auch dann da, wenn die Abfrage
  abgelehnt wurde — die Zeile hängt jetzt an `jobs.length`. Wer eine
  beruhigende Zeile schreibt, prüft, woher sie ihre Ruhe nimmt.
- **Ein Refresh ist eine Anfrage, nicht sechzehn.** `gsAdmSektionNeu(key)`
  ersetzt nur sein Element; der Überblick oben (`_gsAdmUeberblickHtml`) nennt
  die nicht geladenen Sektionen beim Namen, und `gsAdmFehlendeNeu()` holt
  genau diese nach.

> **Eine Gegenprobe mit `delete window.X` entfernt keine Funktion** (v33.42).
> Eine `function`-Deklaration auf oberster Ebene ist eine
> **nicht-konfigurierbare** Eigenschaft des globalen Objekts — das `delete`
> schlägt still fehl, und der Fall bleibt grün. Wer eine Funktion für eine
> Gegenprobe wegnehmen will, **benennt sie im Quelltext um**. Dieselbe Klasse
> wie die Gegenprobe, deren Skript nichts geändert hat (v32.24): nach jeder
> Gegenprobe nachsehen, ob der Zustand wirklich hergestellt wurde.

**Seit v33.50 hat das Admin-Panel auch eine SCHREIB-Seite — und dieselbe
Bauform.** Gemessen an der Live-DB (nur lesend, 24.09.2026): die Sicherheit
steht (12 von 13 Schreib-RPCs `SECURITY DEFINER` mit `is_admin_user()`, RLS
auf `user_reports` dicht), aber **zwei Knöpfe sind tot** — `fn_assign_role`
und `fn_set_global_api_key` tragen die ACL `{postgres, service_role}`, ein
angemeldeter Admin darf sie nicht ausführen; die Re-Grants aus `v29_20` und
`v30_57` liegen im Repo und sind live nicht in Kraft. Und **15 von 15
Schreibwegen prüften nur `.error`** — PostgREST meldet eine von RLS
abgewiesene Zeile ohne Fehler (§3.5), `gsAdminReviewReport` schickte dazu
`return=minimal`, und `gsAdminToggleVoucher` sah die Antwort gar nicht an.

- **Eine Liste, ein Weg — auch fürs Schreiben.** `GS_ADM_AKTIONEN` trägt je
  Aktion Titel und GENAU ein Ziel (`rpc` · `pfad`+`method` · `fn`), optional
  `freigabe` (die Migration, die ein GRANT nachliefert); `_gsAdmTun(schl,
  body, opts)` ist der einzige Schreibweg und gibt IMMER `{state, daten, key,
  grund}`. Ein POST, der nur liest, steht in `GS_ADM_LESE_RPC` — sonst meldet
  der Prüfstand ihn als Schreibweg daneben. **Die Liste ist die Prüfung**
  (`admin_check` „Die Liste ist die Prüfung": kein `gsAdmin*` schreibt mit
  rohem `sbFetch`, jeder Eintrag wird gerufen).
- **Sechs Zustände, jeder mit Grund:** `ok` · `abgelehnt` (RLS, 401/403,
  `{ok:false}`, am Tabellenweg 0 Zeilen) · `nicht_freigeschaltet`
  (`permission denied for function` — die Sitzung merkt es in
  `_gsAdmGesperrt`) · `nicht_verfuegbar` (404/PGRST202 — eine nicht
  angewandte Migration, kein Fehler des Admins) · `fehler` (Netz) ·
  `kein_zugriff` (ohne `gsIsAdmin()` geht keine Anfrage hinaus).
  `_gsAdmTunDeuten` ist die Deutung, getrennt vom Netz. `_gsAdmSagen(r)` der
  eine Satz je Zustand.
- **Der Tabellenweg schickt IMMER `return=representation`.** Mit `minimal`
  kommen die 0 Zeilen gar nicht erst an, und die Ablehnung ist unsichtbar.
- **Ein toter Knopf braucht drei Antworten:** keine Rückfrage mehr
  (`gsAdminAssignRole` fragt `_gsAdmGesperrt` VOR der Rückfrage), der Grund
  am Knopf mit Migrationsnamen (`_gsAdmAktionHinweisHtml`), die Zahl im
  Überblick (`_gsAdmUeberblickHtml`). Nur der Toast danach liesse die Person
  dreimal dieselbe Rückfrage „wirkt sofort" bestätigen.

> **Ein `if (r.error)` ist keine Prüfung — und `versprechen_check` hält es
> für eine** (v33.50). Er sucht eine Meldung ohne Blick auf die Antwort; ein
> Blick auf `.error` allein ist ein halber Blick, und PostgREST antwortet in
> genau dieser Hälfte nicht. Alle fünfzehn Admin-Wege waren dort grün. Die
> Verschärfung ist gemessen — rund 176 Stellen repo-weit — und bewusst eine
> eigene Scheibe: ein Sweep über die 5,9-MB-Datei ist ein Eingriff (v32.25).
> *(Berichtigt in v33.52: die 176 waren geschätzt, nicht gemessen. Die Klasse
> ist PATCH, und es waren vier Stellen — siehe `versprechen_check` unten.)*
>
> **Und ein GRANT, das im Repo steht, ist live nicht in Kraft, bis jemand
> nachsieht.** Zwei Migrationen mit demselben Zweck lagen seit v29/v30 da;
> die ACL sagte etwas anderes. `20260924_admin_grants.sql` (nicht angewandt)
> erzählt die Geschichte im Kopf, statt die zwei zu wiederholen — und das
> GRANT öffnet nichts: beide Funktionen prüfen die Admin-Rolle selbst
> (`fn_assign_role`: `profiles.role = 'admin'`; `fn_set_global_api_key`:
> `fn_is_role('admin')` — v33.50 schrieb hier „`is_admin_user()`", das war
> ungenau; gemessen v33.51, der Schluss bleibt).

`admin_check` 6 → 11 Fälle, fünf Gegenproben einzeln rot mit dem richtigen
Fall (ein Weg am einen Weg vorbei · 0 Zeilen als ok · `return=minimal` ·
Rückfrage trotz Sperre · Meldung ohne Blick auf den Zustand). Der Server ist
gestellt; `erwarte()` leert `_gsAdmGesperrt` je Szenario — sonst macht die
(richtige) Sperr-Erinnerung jedes spätere Szenario zu `nicht_freigeschaltet`.

**Seit v33.51 sagt jede Aktion, ob sie eine SPUR hinterlässt.** Gemessen
(Live-DB, nur lesend, 25.09.2026): `audit_log` gibt es, das Panel liest es —
aber 5 von 15 Aktionen kamen dort nie an, darunter Foto-Beitrag und
Arten-Vorschlag prüfen (Moderationsentscheidungen) und „Meldung erledigen"
(ein nackter PATCH, gar keine RPC); zwei Aktionen standen als roher Slug im
Protokoll. `audit_log` hat KEINE INSERT-Policy — geschrieben wird nur aus
SECURITY-DEFINER-Funktionen, und genau deshalb gehört die Spur in die
FUNKTION, nicht in die App.

- **Genau eines von dreien je Eintrag in `GS_ADM_AKTIONEN`:** `spur` (der
  Server schreibt diesen `action`-Namen) · `spur_ab` (`{action, migration}` —
  erst nach der nicht angewandten Migration) · `ohne_spur` (bewusst, mit
  Grund). `spur_quelle` NUR, wenn der Name in keiner Migration steht — drei
  Funktionen (`fn_assign_role`, `fn_admin_flag_set`, `fn_set_global_api_key`)
  haben im Repo keinen `CREATE FUNCTION`; steht er eines Tages drin, meldet
  `admin_check` die Angabe als überholt.
- **Die Deckung ist eine Rechnung** (`_gsAdmSpurDeckung(rows)`), der Fuss
  unter „Letzte Admin-Aktionen" (`_gsAdmSpurHtml`) nennt sie in drei Klassen —
  und **„Spur gesehen" steht nur da, wenn eine solche Zeile geladen wurde**.
  Die App kann den Server-Stand nicht wissen; sie sagt, was sie gesehen hat.
- **Ein Ersatzweg gilt nur bei `nicht_verfuegbar`** (`GS_ADM_AKTIONEN[k].ersatz`,
  in `_gsAdmTun`): fehlt die RPC auf dem Server, läuft der PATCH, und die
  Antwort trägt `ersatz:true` plus den Satz „Ohne Protokolleintrag — Migration
  … anwenden". Nie bei Ablehnung oder fehlendem GRANT — ein zweiter Weg, der
  nicht tut, was der erste tut, ist ein zweiter Zustand (v33.48).
- **`RAISE EXCEPTION` ist eine Ablehnung.** `Only admins can assign roles`
  kommt als HTTP 400 (P0001); `_gsAdmTunDeuten` sagt `abgelehnt`, nicht
  `fehler`.
- **Die Beschriftung des Protokolls kommt aus der Liste** (Emoji + Titel je
  `spur`/`spur_ab`); feste Zeilen nur für Ereignisse, die nicht aus dem Panel
  kommen. Ein roher Slug auf dem Bildschirm ist ein Fehler (v33.29).

> **Ein Prüfstand, der einen Weg an EINER Aktion misst, misst nichts mehr,
> sobald diese Aktion einen anderen Weg bekommt** (v33.51). Zwei Fälle aus
> v33.50 massen den Tabellenweg an `report_review` — das seit v33.51 zuerst
> die RPC ruft. Beide wurden rot und stellen den Tabellenweg jetzt HER, indem
> die RPC fehlt (404): der Weg, den es wirklich gibt. Und zum zweiten Mal
> (v32.65): **`bool::text` ist `true`, `bool` allein ist `t`** — der
> Idempotenz-Fall war im ersten Lauf an genau dieser Zeile rot.
>
> **Und ein Gegenproben-Treiber, der an einem Anführungszeichen stirbt,
> lässt den Bruch STEHEN.** `bash` bricht beim Parsen der nächsten Zeile ab —
> NACH dem Bruch, VOR der Wiederherstellung. Der md5-Vergleich am Ende hat es
> gezeigt; ohne ihn wäre die kaputte Datei in den Bump gewandert. Wer eine
> Reihe von Gegenproben fährt, prüft die Prüfsumme nach JEDER, nicht nur am
> Schluss.

`admin_check` 11 → 21 Fälle, davon fünf in Node: der statische Abgleich
(jeder Aktionsname neben einem `audit_log`-INSERT in einer Migration, drei
Klassen) und die **SQL-Hälfte** — `20260925_admin_audit_vollstaendig.sql`
zweimal in ein lokales Postgres eingespielt (`auth.uid()`/`is_admin_user()`
gestellt), als Admin vier Spuren mit GENAU den deklarierten Namen, als
Nicht-Admin keine, `invalid_status`/`not_found` ohne Spur, und die eingebaute
Gegenprobe (ohne die INSERT-Zeilen: 0 Spuren). Sieben Gegenproben einzeln rot.


**`nutzersicht_check.js` (seit v32.70) fragt, was kein anderer fragt: sagt die
App, was STIMMT, in der Sprache der Person?** (Audit E2–E5, E8.) Fünf Fälle,
alle mit beiden Richtungen: die Menü-Zahlen kommen aus der Artenliste
(`_gsMenuSub`, Eintrag mit `cat`; ohne `cat` bleibt der feste Text — vorher
stand „252 Arten" bei 2'226); „Was ist neu" rendert `bold` UND `text` (der
Dialog verschluckte das Label, sobald ein Text da war — und der war immer
da; `gsShowWhatsNew` ist dafür nach aussen sichtbar, die Sperren bleiben);
Lina bekommt die App-Sprache im Kontext (`SPRACHE: Antworte auf …`, aus
`gsI18n.getLang()`, nicht im festen Prompt) und nennt keine Tabs, die es
nicht gibt (die Leiste hat Scanner · Pflanzen · Home · Community · Mehr —
alles andere ist „Mehr → …"); kein Entwickler-Jargon auf Nutzerseiten
(Quelltext ohne Kommentare und ohne `GS_RELEASES`, sechs Muster); Kompakt
und Senioren schliessen sich aus, Menü-Emojis tragen `aria-hidden`.

Zwei Fallen aus dem Bau: **ein Dialog, der beim ersten Start nur stempelt**,
zeigt im Prüfstand nichts — `gs_seen_version` muss auf eine ÄLTERE Version
gestellt werden, nicht gelöscht. Und **eine Jargon-Suche findet ihre eigenen
Release-Notizen**: dort steht der Jargon als Zitat dessen, was raus ist —
der Block `GS_RELEASES` ist deshalb ausgenommen, Kommentare am Zeilenende
ebenso.

**Seit v32.69 kennt `versprechen_check` drei Dinge mehr** (Audit B4): die
Stämme „gelöscht / entfernt / deaktiviert / umbenannt" (das Gegenteil eines
Anlegens ist auch ein Versprechen — vorher 0 rot, während „🗑 Plan gelöscht"
nach drei ungeprüften Aufrufen stand); ein Versprechen VOR dem Schreiben
(Meldung oberhalb eines nicht abgewarteten Aufrufs — „Inserat gelöscht"
stand vor dem DELETE, „gespeichert!" vor dem `user_scans`-POST); und die
richtige umschliessende Funktion (die NÄCHSTE `function` rückwärts war oft
ein Callback davor, dessen Rumpf vor dem Aufruf endete — solche Aufrufe
landeten als „(keine Funktion)" in still). Erster Lauf danach: **7 rot**,
genau die Liste aus dem Audit plus eine (Feedback abhaken). Alle sieben
repariert nach derselben Regel: **die Meldung kommt NACH der Antwort und
sagt „nur lokal", wenn der Server nicht bestätigt hat** — Ablehnung ist rot,
0 Zeilen sind „nicht bestätigt" (Ausnahme DELETE: 0 Zeilen heisst „war schon
weg", nur `error` zählt). `save_check` fährt zwei davon zu Ende
(`mktDelete`, `gsPPdeletePlan`).

**`schluessel_check.js` (seit v32.68) fragt, ob der Anthropic-Schlüssel den
Server verlässt** (Audit A1). Zwei Hälften: SQL im lokalen Postgres —
`fn_get_global_api_key` nach der Migration gibt Nutzern `mode: proxy` ohne
Schlüssel, Admins (`profiles.is_admin` UND `admin_emails`) den Schlüssel,
Gesperrten/Anonymen/nicht Konfigurierten `enabled: false` mit Grund; `anon`
darf sie nicht rufen. App mit gestelltem `fetch`: wohin geht `callAI`
(Proxy, Bearer, kein `x-api-key`), was liegt danach im Speicher (nichts auf
der Platte, Altbestand geräumt), was passiert, wenn der Proxy schweigt
(einmal direkt — nur mit Schlüssel; ohne Schlüssel ein ehrlicher Fehler; bei
429 NIE), persönlicher Schlüssel direkt, abgemeldet kein Aufruf, Notschalter,
Abmelden räumt den Speicher. Gegen v32.67: rot.

Was er NICHT prüft, und das steht auch im Bericht: ob der echte Proxy
antwortet. `ai_usage` hatte am 07.09. null Zeilen — der Proxy war seit Juni
ausgeliefert und nie benutzt. Deshalb ist der Direktweg im Übergang ein
Rückfall und keine Option: erst wenn `select count(*) from ai_usage` nach
einem echten Aufruf wächst, wird die Migration angewandt (FUER-FERNANDO §8).
**Ein Umschalter, den niemand je umgelegt hat, ist kein Sicherheitsnetz.**

> **Und eine Vorbedingung, die nur EINE Seite der Naht misst, ist eine halbe**
> (v33.57). Am 10.11.2026 wurde die Migration angewandt — `ai_usage` hatte 37
> Zeilen, der Proxy lief, die Bedingung oben war erfüllt. Danach war der
> Scanner für jeden Nutzer ohne Admin-Rolle tot: `analyzeImage` fragte
> `if (!key)` und zeigte „KI gerade nicht erreichbar", **0 Aufrufe an den
> Proxy**; der Scan-Chat sagte „API-Key nötig". Der Fall „Ohne Schlüssel im
> Browser" war grün, weil er `callAI` und `callVisionAI` **direkt** rief — den
> Weg davor ging er nie (v33.43: *die Rechnung, nicht der Draht*). Und
> `scan_check` stellt in jedem Fall einen Schlüssel hin: die eine Sperre, auf
> die es ankam, war in 76 Fällen weggestellt. **Wer eine Sperre im Prüfstand
> stellt, braucht EINEN Fall, der sie nicht stellt** — sonst weiss niemand, was
> sie im Betrieb tut. Seither: `gsKiVerfuegbar()` ist die eine Frage, vier
> Stellen rufen sie, und `schluessel_check` „Der Weg davor" fährt den Scan und
> den Chat wirklich durch.

**`modell_check.js` (seit v33.58) fragt, was passiert, wenn Anthropic ein Modell
abschaltet.** Anlass, gemessen am 10.11.2026: `claude-sonnet-4-20250514` ist seit dem
15.06.2026 weg — `plant-doctor-diagnose`, `garden-scan-analyze` und `plan-iterate` nannten
genau dieses eine Modell und waren **fünf Monate tot, ohne dass etwas meldete**
(`plant_doctor_history`: 0 Zeilen sehen aus wie „nie benutzt"). Und `claude-sonnet-4-5`
endet am 30.11.2026: der Vorgabewert des ausgelieferten `ai-proxy`, auf den er JEDES
Modell umschrieb (`ai_usage`: 37 von 37) — ab dann wäre jeder Scan gescheitert.

Drei Hälften, nach dem Vorbild von `apk_check`: die **Rechnung**
(`_shared/modelle.mjs` läuft in Node), der **Rand** — der ECHTE Handler von `ai-proxy`,
Typen mit `node:module.stripTypeScriptTypes` entfernt, `Deno`, supabase-js und Anthropic
gestellt (Stufen, Sperre, Notschalter, Grösse, Schlüssel, CORS, was nach `ai_usage` geht)
— und der **Quelltext** (kein Modellname als Zeichenkette in einer Edge-Function; die
Kette und der Zusatz der App sind dieselben wie die des Servers). 14 Gegenproben einzeln
rot; gegen den alten Proxy sind sechs der sieben Rand-Fälle rot.

> **Ein Modellname allein ist keine Umstellung** (v33.58). Das Paket aus dem
> Wochenlauf tauschte drei Namen aus. Anthropics Anleitung („Migrating to Claude
> Sonnet 5.5", gelesen am 10.11.2026) sagt, was dabei still bricht: Sonnet 5.5 und 5
> **denken von sich aus nach**, wenn die Anfrage nichts dazu sagt. Das Nachdenken zählt
> gegen `max_tokens` — ein Scan bittet um 900, das JSON käme abgeschnitten —, die Antwort
> beginnt mit einem `thinking`-Block (`content[0].text` ist leer), derselbe Text zählt
> rund 30 % mehr Token, und die Angabe zum Abschalten heisst je Modell anders (5.5:
> `between_tools`; 5: `disabled`, was 5.5 mit 400 ablehnt). `modellZusatz` gibt jedem
> Modell SEINE Angabe und SEIN Budget, `rufeModell` versucht es einmal ohne sie, wenn das
> Modell sie nicht annimmt, und `ohneDenkBloecke` räumt die Antwort auf. **Gefunden hat
> das kein Prüfstand** — von hier antwortet kein Modell —, sondern das Lesen der
> Anleitung, bevor der Name in die Auslieferung ging. Wer ein Modell wechselt, liest
> zuerst dessen Migrationsanleitung; der Name ist der kleinste Teil.
>
> **Und die FORM der Anfrage gehört dazu** (v33.151). Dieselbe Umstellung hat einen zweiten Bruch ausgelöst, den die Anleitung ebenfalls nennt und den
> sechs Wochen niemand sah: Claude 4.6 und neuer lehnen eine Anfrage ab, die mit einer Zeile der KI endet (400, „The conversation must end with a user
> message“). Nach einem erkannten Notfall endete Linas Anfrage genau so, denn der Block mit der Nummer steht schon hinter der Frage. Statt der Antwort kam
> „Die KI antwortet gerade nicht“, ausgerechnet nach „Mein Kind hat Tollkirschen gegessen“. **Eine Attrappe, die auf alles antwortet, sieht keine abgelehnte
> Anfrage** (dieselbe Lehre wie die Supabase-Attrappe, v33.59): Die in „Lina 32“ lehnt ab wie das Modell. Und `_gsKiVerlauf` ist die eine Rechnung für beide
> Chats; der Scan-Chat hatte die halbe Regel (den Anfang) seit v33.58, Lina keine.
>
> **Darum steht vorn das Modell, für das die App gebaut ist** (Sonnet 4.6, der direkte
> Nachfolger von 4.5: kein Nachdenken ohne Angabe, derselbe Tokenizer, dieselbe
> Bildauflösung), und die neueren dahinter. Ein besseres Modell vorn ist eine
> Entscheidung mit echten Scans davor — ein Secret genügt (`GS_MODEL_VISION`).
>
> **Ein Termin, den ein anderer setzt, gehört in eine Liste, die jemand liest.** Die
> Abschaltung vom 15.06. stand auf Anthropics Seite. `GS_FRISTEN` gab es seit v33.45 —
> für die eigenen Deckel. Seit v33.58 steht dort `ki_modelle` (frühestes Ende des ersten
> Glieds), und `docs/RISIKEN.md` §1 nennt den Tag.
>
> **Was man nicht abschreiben kann, verweist man** (v33.58). Von dieser Umgebung aus
> lässt sich eine Edge-Function nur als TEXT ausliefern. 150 KB von Hand zu übergeben
> wäre die Abschrift, vor der `book-ingest/BEFUND.md` warnt („nur dann eine Quelle, wenn
> sich maschinell zeigen lässt, dass sie stimmt"). Die sechs Functions vom 11.11.2026
> bestehen live deshalb aus EINER Zeile: `import "https://raw.githubusercontent.com/…/
> <commit>/supabase/functions/<name>/index.ts"`. Der Commit ist eine Prüfsumme (vor dem
> Ausliefern mit `md5sum` gegen die Arbeitskopie gehalten), geladen wird beim Ausliefern.
> **Und ob sie startet, sagt ein Rauchtest aus der Datenbank:** `net.http_post` mit dem
> öffentlichen Schlüssel als Bearer — die Antwort 401 kommt dann aus dem EIGENEN Code
> („Ungültige Session.", „invalid token"), nicht vom Gateway. Derselbe Test zeigte, dass
> `pest-identify` und `mushroom-identify` vorher mit „missing image_base64" antworteten:
> sie nahmen den öffentlichen Schlüssel ohne Konto an.

### Die Sicherheitsreparatur v33.59 und ihre drei Prüfstände

Anlass war Fernandos Auftrag vom 10.11.2026: „Alle Sicherheitslücken sollten
behoben werden." Vorgegangen wurde in dieser Reihenfolge, und die Reihenfolge
ist die Lehre: Basislauf aller Prüfstände und eine nur LESENDE Momentaufnahme
der Live-DB → 27 Finder mit je einem Blickwinkel (209 Rohfunde) → je Fund ein
Widerleger (187 bestätigt, 4 widerlegt, 13 ungeprüft — die haben die Reparateure
selbst nachgestellt) → 24 Reparaturgruppen, jede im eigenen
Arbeitsbaum, jede mit einem Fall, der gegen den alten Stand ROT ist, und einer
Gegenprüfung durch einen zweiten Agenten, der den Diff gegen den Bericht liest
und selbst angreift → eine Vollständigkeits-Kritik (33 Funde ohne zugeordneten
Bericht einzeln nachgeprüft: 24 behoben, 6 teilweise, 2 offen, 1 nur ausserhalb
des Repos lösbar) → eine Schlussprüfung des ZUSAMMENGEFÜHRTEN Diffs mit zwölf
Linsen und je einem Widerleger → Reparatur dieser Funde in sechs weiteren
Gruppen → Zusammenführung mit `main` → Bump. Zusammen 215 Fund-Einträge
in 30 Gruppen: 186 behoben, 24 teilweise, 5 offen (4 bewusst,
1 nicht nachstellbar). Je Eintrag
steht der Stand in STATUS (je) und §2.

**Von der Server-Seite ist nichts live** (§3.6): keine der Migrationen
`20261110_*` angewandt, keine der überarbeiteten Edge-Functions ausgeliefert.
Was die drei Prüfstände unten grün melden, ist der REPO-Stand. *(Stand 11.11.2026;
seit dem 16.11. sind die KI-Kontingent-Migration und 24 Functions live, die fünf
anderen Migrationen nicht — §3.6, nachgemessen 19.11.2026.)*

> **Die Schlussprüfung des zusammengeführten Diffs hat einen kritischen Fehler
> der Reparatur selbst gefunden** — und ohne sie wäre er ausgeliefert worden.
> Der überarbeitete `stripe-webhook` bettete `stripe_products(tier)` in eine
> Abfrage auf `stripe_prices` ein; live gibt es dafür keinen Fremdschlüssel
> (nachgemessen 11.11.2026: 0). Ausgeliefert hätte er **jedes Abo- und
> Rechnungsereignis und jeden Lifetime-Kauf mit 500 beantwortet.** Der
> Prüfstand war grün. Dazu fand sie: Dialoge, die bei Abgemeldeten UNTER dem
> Anmeldebildschirm lagen; Tageslimits unter dem bisherigen Stand zahlender
> Kunden (§3.4); eine ältere Migration, die eine Reparatur zurückgedreht hätte
> (§3.6); ein eigener neuer Helfer (`_gsCssUrl`), der `data:image`-Fotos
> zerstörte. **Jede Gruppe war für sich gegengeprüft.** Was erst im Zusammenspiel
> oder erst gegen den Live-Stand auffällt, sieht nur ein Blick auf das Ganze.

> **Zwei Sitzungen auf demselben Stand sehen einander nicht — vor dem Bump
> wird geholt** (v33.59). Während hier repariert wurde, hat eine andere Sitzung
> auf `main` v33.57 und v33.58 gebaut, dieselben KI-Functions umgebaut und sechs
> davon LIVE ausgeliefert. Erst `git fetch` vor dem Bump zeigte es: Konflikte in
> neun Function-Dateien und an vier Stellen von `index.html`. Vereint wurde,
> nicht ersetzt — der Modellaufruf von `main` steht hinter dem Tor, EINE Tabelle
> der Grenzen mit den Zahlen, die live schon galten, und die Prüfstände beider
> Seiten an die vereinte Form angepasst, nicht ruhiggestellt. **Wer lange auf
> einem Zweig arbeitet, holt VOR dem Bump** (§5), und wer live ausliefert,
> schreibt es in STATUS, bevor er weitermacht — sonst baut die andere Sitzung
> auf einer Annahme über die Live-Lage, die nicht mehr stimmt. Im Kleinen gilt
> dasselbe für Prüfstände: `quiz_check` benutzt einen festen Datenbanknamen,
> zwei parallele Läufe löschen einander die Datenbank.

**`sicherheit_check.js` (seit v33.59) fragt, ob Fremdes als TEXT ankommt —
über ALLE Wege.** `escape_check` deckt die Stellen aus dem Audit vom 06.09.2026;
hier stehen die Wege, die seither niemand gerendert hatte: die Pflanzenkarte
mit einem Emoji aus der KI, der Scan-Verlauf, die Karte mit dem Fund eines
FREMDEN, die Marktplatz-Galerie, gespeicherte Pläne, der Pflanzendoktor,
Übersetzungen aus der Datenbank, ein Backup aus fremder Hand, ein Link mit
einem untergeschobenen Token. 188 Fälle in 23 Dateien (Stand 16.11.2026).

- **Bauform.** Die Fälle liegen als Module in `scripts/sicherheit/` — je
  Themengruppe EINE Datei, damit mehrere Reparaturen nebeneinander entstehen
  konnten, ohne dieselbe Datei anzufassen. Eine Datei, deren Name mit `_`
  beginnt, ist ein Helfer (`_onclick_suche.js`) und wird nicht gefahren.
- **Je Datei eine FRISCH geladene App.** Ein Fall, der `window.sbFetch` oder
  `callAI` stellt und nicht zurücknimmt, färbt sonst die nächste Datei —
  gemessen: die Wissens-Suche „ohne Netz" bekam einen gestellten Server aus
  einer anderen Datei und wurde rot, ohne dass am Code etwas falsch war.
- **Eine ANGEMELDETE Sitzung.** Beim Bau dieses Prüfstands fiel auf: der Token
  aus `scripts/_seed.js` hatte keine drei Teile; `gsSecurityInit` räumte ihn
  nach 500 ms ab, und der Anmeldebildschirm legte sich über die App — jeder
  Fall mass einen verdeckten Bildschirm. Der Läufer setzte zuerst eine eigene
  Sitzung; inzwischen legt `_seed.js` sie für ALLE Prüfstände an (§7.1 oben).
- **`h` trägt die feindlichen Werte:** `h.BOESE` (ein `<img … onerror>`),
  `h.OC` (bricht einen `'`-JS-String), `h.OCQ` (bricht ihn erst NACH dem
  HTML-Parser, über `&#39;`), `h.ATTR` (bricht ein `"`-Attribut); dazu
  `h.pwned()`, `h.anfragen()` (jede Adresse, die die Seite anfragen WOLLTE) und
  `h.frisch()`.
- **Jeder Fall misst beide Seiten:** `window.__pwned` bleibt unberührt UND der
  gutartige Wert steht sichtbar da — ein Escaper, der alles verschluckt, wäre
  sonst auch grün. Und `onerror` feuert erst, wenn das Bild wirklich
  fehlschlägt: vor der Messung warten (`h.warte(350)`).
- **Grenze:** geprüft ist der CLIENT mit gestellten Daten. Was der Server
  annimmt, prüfen `rls_check` und `edge_check` — oder nur die lebende Datenbank.

> **Ein Dialog unter dem Onboarding existiert, ohne dass ihn jemand sieht**
> (v33.59). Wer einen Link zur Passwort-Wiederherstellung öffnet, ist meist
> ABGEMELDET — und dann liegt der Anmeldebildschirm (`z-index` 9999999, unter
> `html.gs-preauth` mit `!important`) über jedem Dialog und jedem Toast. Der Fall
> dazu war grün, weil er die Dialoge durch ZÄHLER ersetzte: „wurde aufgerufen"
> stimmte. **Ein Dialog ist erst bedienbar, wenn ihn an seiner Stelle nichts
> überdeckt** — `document.elementFromPoint` an der Stelle des Dialogs misst das,
> ein Zähler für den Aufruf nicht. Dasselbe gilt für den Start-Bildschirm
> (`#gs-splash`). Seither legt `_gsAuthBeiseite` den Anmeldebildschirm für die
> Dauer der Dialoge weg.
>
> **Ein Bild mit `loading="lazy"` in einem verborgenen Bildschirm lädt nie** —
> also feuert auch sein `onerror` nie. Ein XSS-Fall für eine Karte oder einen
> Tab muss den Bildschirm wirklich ZEIGEN (`switchTab`), sonst ist er grün,
> obwohl die Senke roh ist. Ebenso ein Foto-Verlauf: die Standardansicht zeigt
> nur das neueste Foto, und der Fall war mit der kaputten Senke grün, bis er auf
> Bild 0 und den Vergleich schaltete.
>
> **Ein Fall mit Server-Mitteilungen muss den Nachzug stellen** (`gsNotifPull`),
> sonst ersetzt der Nachzug die gestellte Liste, und der Fall misst nur die
> Hälfte. Und wer im Prüfstand einen Eintrag in `DB` legt und einen anderen
> entfernt, sucht in einem veralteten Index (`_gsSearchIdx` prüft nur
> `DB.length`) — vorher `_gsSearchIdx = null`.
>
> **Wer im Prüfstand eine zweite Seite derselben Herkunft öffnet, teilt mit ihr
> den `localStorage`.** Entfernt sie den Token, ist danach auch die Hauptseite
> abgemeldet, und spätere Fälle messen einen anderen Zustand. Danach also
> `h.frisch()`.
>
> **Ein gestelltes Konto sind zwei Schlüssel** (v33.162): `gs_sb_uid` und `gs_last_active_uid`. Fehlt der zweite, hält der Abgleich, der alle
> zwei Minuten läuft, das Prüf-Konto für einen Kontowechsel, räumt die Beispieldaten und springt zur Startseite. NM3, NM4 und NM7 (`scan_check`) waren
> so ab und zu rot, unter Last öfter. Gefunden hat die Ursache ein Abgleich alle 0,3 Sekunden, nicht das Warten auf den nächsten Zufall.
>
> **`TABELLE[wert]` mit einem Wert aus fremder Hand ist ein Nachschlag in der
> Prototypkette.** `{obst:'🍎'}['constructor']` ist eine FUNKTION — auf dem
> Bildschirm stand ihr Quelltext (`function Object() { [native code] }`), mit
> `__proto__` ein `[object Object]`. Kein Code, der läuft, aber Fremdtext, der
> sich als Beschriftung ausgibt. `_gsNachschlag(tabelle, schluessel, rueckfall)`
> nimmt nur EIGENE Einträge (`hasOwnProperty`). Die Gegenprüfung fand danach
> dieselbe Bauform als Objekt-Literal (`{…}[wert]`), die die erste Suche nicht
> kannte — **eine Bauform hat mehr als eine Schreibweise**. Die dritte fand
> Suche 12 (v33.80, (kl)): Tabellen mit Unterstrich vorn. Das Muster des
> Wächters (`robust_check` „Prototypkette“) begann mit `\b[A-Z]` und sah zwölf
> Nachschläge wie `_GS_TB_EMOJI[e.cat]` nicht; in Linas Kontext stand für einen
> Garten mit Licht „constructor“ der Text „function Object() { [native code] }“.
> Ohne Muster bleibt die vierte Schreibweise: `TAB[k]` mit einer einfachen Variablen
> (96 Bauformen). `_GS_SUG_CATLABEL[cat]` war eine davon; sie wird an der Stelle
> selbst geprüft (`scan_check` SU10).
>
> **Ein Fall, der eine Senke UND ihre Quellen absichert, prüft oft nur die
> Quellen** (Gegenprüfung k1): die Mitteilungs-Glocke setzt `_gsEmoji(n.icon)`
> an der Senke, der Fall blieb aber auch ohne diese Zeile grün, weil die
> Quellen schon normalisieren. Das ist kein Fehler, aber ein ungemessener
> Schutz — so steht er in der Gegenprüfung, nicht als „geprüft".

> **Ein Fall, der Anfragen ZÄHLT, zählt ab seinem eigenen Aufruf** (08.12.2026, CI-Lauf 1 von #382). `fang()`
> und der Fall waren zwei `evaluate`-Aufrufe, und dazwischen liefen Zeitgeber der App: beim Start wiederholt sie ihre im
> abgebrochenen Netz gescheiterten Wetter-Anfragen (`loadHomeWeather` nach 0,7/1,4 s, `loadGardenWeather` nach 2 s). Eine
> davon landete in der Attrappe — `n1` = 2, in einem Diff, der das Wetter nicht anfasst. Gemessen: elf Wetter-Anfragen der
> App zwischen 1,1 und 4,0 s nach dem Laden, der Fall beginnt bei rund 4,4 s; mit 1,5 s Lücke war der alte Fall rot, der
> neue nicht. Wer zählt, setzt den Ab-Punkt im selben `evaluate` direkt vor den Aufruf (`const ab = W.urls.length`) und
> weiss, ob der Weg bis zur Zählung nur Mikroaufgaben hat — ein `setTimeout` darin lässt wieder fremde Zeitgeber herein
> (Brett 7706, der GPS-Fall). **Und wer eine Wackel-Stelle sucht, stellt die Lücke HER**, statt auf Last zu hoffen.
>
> **Und eine feste Pause nach dem Start ist eine Wette gegen die Zeitgeber der App** (v33.165). `offline_check` wartete drei Sekunden und begann dann mit der Warteschlange; die App leert
> dieselben Körbe selbst nach 3,5 s (Scans) und 4,2 s (Fotos). Unter Last fiel mal der eine Fall um, mal der andere, und jedes Mal klang die Klage nach einem Fehler der App („Upload gelang,
> die Adresse steht nur im Arbeitsspeicher“). Nachgestellt mit einem Flush, der gerade läuft: genau dieselben vier Klagen. Ein Fall, der eine Aufgabe der App selbst auslöst, beginnt erst,
> wenn sie ihre eigenen Zeitgeber durch hat — und wartet darauf mit einem Zeitgeber der SEITE: Der kommt nach allen früheren dran, gleich wie langsam der Rechner ist.

**`edge_check.js` (seit v33.59) fragt, ob die Edge-Functions halten, was sie
über ihre Tore sagen.** 80 Fälle in neun Dateien unter `scripts/edge/` (Stand 19.11.2026; 80_pilz seit v33.64). Deno gibt es hier
nicht; deshalb dieselbe Aufteilung wie bei `device-ingest` (v32.61): was sich
RECHNEN lässt (wer darf, welches Kontingent, welche Adresse, welcher Preis),
steht in einem Modul unter `supabase/functions/_shared/*.mjs` und wird in Node
AUSGEFÜHRT; die `index.ts` ist der Rand und wird am Quelltext geprüft (ruft sie
das Modul? vor der teuren Arbeit? liest sie den Fehler?) — ohne Kommentare, und
die Suche ankert an der FORM eines Aufrufs, nicht an der blossen Erwähnung.

- **Für die Zahlungs-Functions läuft die ECHTE `index.ts`.** Node 22 streicht
  die TypeScript-Typen selbst, und ein Lade-Haken (`module.register`) lenkt
  `npm:` / `jsr:` / `esm.sh`-Importe auf gestellte Module um
  (`scripts/edge/_zahlung_rand.js`, `_zahlung_stripe.mjs`,
  `_zahlung_supabase.mjs`); `Deno.serve` fängt den Handler. Danach gehen echte
  Request-Objekte hinein.
- **Die Supabase-Attrappe verhält sich wie PostgREST.**
  `scripts/edge/_live_schema.mjs` trägt die Live-Spalten und die
  Live-Fremdschlüssel der Relationen, die eine Function anspricht (gelesen
  10.11.2026, nur lesend, mit Datum); eine Einbettung ohne Fremdschlüssel
  antwortet mit `PGRST200`, eine unbekannte Spalte mit `42703`. Wer eine Spalte
  per Migration anlegt, trägt sie dort NICHT ein — dort steht, was live IST.
  **Seit dem 16.11.2026 prüft sie auch Fremdschlüssel** (`BEZIEHUNGEN` und
  `AUTH_FK` — letztere aus `docs/loeschung-inventar.json` gelesen, nicht
  abgeschrieben; Ziel `auth.users` ist die Menge `konten` des Szenarios): eine
  Zeile, deren Schlüssel nirgends hinzeigt, antwortet mit `23503` und nennt
  Constraint und Spalte in `details`. `NULL` wird nicht geprüft, ein Update nur,
  wenn sich der Schlüssel ändert. Ein Szenario, das Zeilen mit `user_id`
  schreibt, nennt seine Konten (`konten: […]` oder `nutzer`). Wer
  `docs/loeschung-inventar.json` nachzieht, zieht damit die Fremdschlüssel der
  Attrappe nach. Anlass: der Webhook antwortete auf ein Abo-Ereignis eines
  GELÖSCHTEN Kontos live mit 500, Tag für Tag — die alte Attrappe nahm die Zeile
  an und war grün (Gesamtprüfung, `kontoFehlt`).
- **`40_lieferkette`:** jede Import-Angabe unter `supabase/functions` nennt eine
  EXAKTE Version (MAJOR.MINOR.PATCH), und ein Paket hat überall dieselbe — mit
  EINER benannten Ausnahme (`stripe-create-connect-account` bleibt auf
  `esm.sh/stripe@18.5.0`: ohne `apiVersion` bestimmt die Hauptversion der
  Bibliothek, mit welcher Stripe-API die Function spricht).
- **Grenze:** geprüft ist der Repo-Stand. Ob die ausgelieferte Function ihm
  entspricht, sagt nur die Auslieferung; ob sie in Deno startet und was Stripe,
  Anthropic und die Push-Dienste antworten, ist von hier nicht messbar. Und ohne
  Lockfile liegt nur das Paket fest, nicht seine Abhängigkeiten (`deno.lock`
  erzeugen braucht Deno — STATUS §2).

> **Eine Attrappe, die mehr kann als das Original, prüft die Attrappe**
> (v33.59). Die erste Supabase-Attrappe beantwortete JEDE Einbettung und JEDE
> Spalte — der Webhook, der live bei jeder Zahlung mit 500 gescheitert wäre,
> war damit grün (Kasten oben). Sie braucht die Live-Fremdschlüssel und
> -Spalten als datierte Momentaufnahme und muss scheitern, wie PostgREST
> scheitert. **Und sie muss so treu sein wie das Original, auch in dem, was es
> NICHT hat:** der Abfrage-Bauer von supabase-js hat ein `then`, aber kein
> `catch`. Eine Attrappe, die ein echtes Promise zurückgibt, hätte einen
> `TypeError` in fünf Webhook-Zweigen grün gelassen. Bekannte Rest-Grenze: zwei
> Fremdschlüssel zwischen denselben Tabellen löst die Attrappe zum ersten auf,
> PostgREST antwortet `PGRST201` — heute bettet keine Function so ein.
>
> **Eine Spalte, die ein Trigger besitzt, taugt nicht als Träger für einen
> eigenen Wert.** Der Webhook legte den „Stand vor dem Abruf" in `updated_at` ab
> — und `fn_touch_updated_at` überschreibt die Spalte bei jedem UPDATE mit
> `now()`. Der Reihenfolge-Fall prüfte eine Datenbank ohne Trigger und war grün.
> Der Stand steht jetzt in `metadata.gs_stripe_stand`, und die Attrappe spielt
> den Trigger nach.
>
> **Eine Bibliotheks-Version kann ein Verhalten tragen, das nirgends im Code
> steht.** Eine Stripe-Function ohne `apiVersion` spricht die Standard-API ihrer
> Hauptversion — ein Wechsel von 18 auf 17 hätte still die Stripe-API dieser
> Function geändert. Wer Versionen vereinheitlicht, sucht zuerst diese stillen
> Abhängigkeiten.
>
> **Ein Rand-Fall, der nur prüft, ob eine Bedingung DASTEHT, prüft nicht, was
> danach geschieht** (Gegenprüfung e2): „jede KI-Function ruft das Tor" sucht
> `if (!tor.erlaubt)`; ein `if (!tor.erlaubt) console.log(…)` wäre ebenfalls
> grün. Gegen den alten Stand ist der Fall trotzdem rot, weil dort der Import
> fehlt. Wer einen Rand am Quelltext prüft, nennt diese Grenze im Fall.

> **Und eine Testwelt, deren Uhr EINMAL gestellt wird, vergleicht nicht gegen eine LAUFENDE** (v33.88, CI zu #361; Brett
> cb19). `stripe_check` stempelte jedes gestellte Stripe-Ereignis mit der Weltzeit `W.jetzt` (einmal bei `neueWelt()` gesetzt);
> der Webhook merkt sich als Stand die echte Uhrzeit vor seinem Abruf und verwirft ein älteres Ereignis. Auf einem langsamen
> Runner (mehr als etwa eine Sekunde zwischen `neueWelt()` und dem vorletzten Ereignis) galt das Kündigungs-Ereignis als älter
> und wurde still verworfen — rot in der CI, grün auf jedem schnellen Rechner. **Was der Code als „jetzt" bekommt, kommt aus
> derselben Uhr, die er liest — oder beide sind gestellt.** Und der Wächter stellt den langsamen Runner HER (1,5 s Pause), statt
> auf ihn zu hoffen (`stripe_check` „Zahlungsausfall · langsam": mit dem alten Stempel rot). Dieselbe Klasse wie die Frist, die
> die Uhr fragt (v32.61), von der anderen Seite.

**`rls_check.js` (seit v33.59) fragt, ob die Datenbank hält, was die App über
sie annimmt** — Rechte, Policies, RPCs. 43 Fälle in neun Dateien unter `scripts/rls/`. Die
Live-Datenbank wurde nur LESEND vermessen; was dabei auffiel, lässt sich von
hier nicht an ihr zeigen, aber NACHSPIELEN — dieselbe Bauform wie `quiz_check`
(v32.65), `naht_check` „Freundschaft" (v33.52) und `admin_check` „Spur"
(v33.51):

- **Ein Ausschnitt des Live-Stands im WORTLAUT** (Tabelle mit ihren Spalten,
  Policy bzw. Funktion wie live, mit Datum), in einem lokalen Wegwerf-Postgres
  (`bash scripts/_pg_local.sh start`; CI: Service `postgres:16`, `GS_PG_URL`).
- **Der Angriff MUSS vorher gelingen** — sonst misst der Fall nichts. Dann die
  Migration aus `supabase/migrations/`, ZWEIMAL (Idempotenz); danach scheitert
  der Angriff, und der Weg, den die App wirklich geht, geht weiter. Dazu eine
  Gegenprobe.
- **`05_fixture_policies` hält jeden Nachbau gegen
  `scripts/rls/live_policies.json`** (`pg_policies`, 10.11.2026), in beiden
  Richtungen: jede Live-Policy einer nachgespielten Tabelle steht im Nachbau
  (mit demselben Befehl) oder namentlich mit Grund in
  `BEWUSST_NICHT_NACHGESPIELT`; eine Policy, die es nur im Nachbau gibt, steht
  in `NUR_IM_NACHBAU`. **Wer eine Migration anwendet, zieht
  `live_policies.json` nach** — sonst meldet der Fall künftig Abweichungen gegen
  einen veralteten Stand.
- **`70_reihenfolge`** (und `20_quiz` für das Quiz) spielt eine ältere, nicht
  angewandte Migration und die neue in BEIDEN Reihenfolgen und vergleicht den
  Endstand Rumpf für Rumpf (§3.6).
- **`50_ki_kontingent`** zeigt die Reservierung unter Last: 20 gleichzeitige
  Anfragen bei Limit 15 ergeben genau 15 Zusagen.
- **Ohne Postgres: „nicht prüfbar" (Exit 2), nie grün.**
- **Grenze:** nachgespielt ist ein AUSSCHNITT eines datierten Stands. Was die
  Momentaufnahme nicht kennt (etwa den Trigger auf `auth.users`), kennt auch
  der Fall nicht. Ob die Migration live dasselbe tut, zeigt erst das Anwenden —
  und das gehört Fernando.

> **Eine Fixture, der eine Live-Policy fehlt, lässt die Reparatur daran
> vorbeigehen** (v33.59). Der Fall „besitzerlose Zeilen" war grün — und
> `feedback_votes_update_own` (UPDATE, `roles=public`: anon durfte jede
> anonyme Stimme umschreiben) fehlte im Nachbau. PERMISSIVE-Policies werden
> ODER-verknüpft: eine offene Policy, die der Nachbau nicht kennt, macht JEDE
> Migration „dicht". Gefunden hat es die Schlussprüfung; seither gibt es
> `05_fixture_policies`, mit eingebauter Gegenprobe (die Policy aus dem Nachbau
> gestrichen → der Fall meldet sie).
>
> **Ein `CHECK … NOT VALID` schützt bestehende Zeilen nur beim Anlegen — geprüft
> wird er danach bei JEDEM Update der Zeile.** Ein alter fremder Avatar hätte
> jedes XP- und `last_login`-Update des Profils scheitern lassen. Wer nur NEUE
> Werte binden will, nimmt einen Trigger, der nur geänderte Werte prüft
> (`fn_gs_bild_pruefen`); der Fall misst genau das (alter fremder Avatar,
> Namens-Update geht).
>
> **Ein BEFORE-INSERT-Trigger läuft auch bei einem Upsert auf eine vorhandene
> Zeile — VOR der Konfliktprüfung.** Wer beim Anlegen Spalten auf ihre
> Vorgaben setzt, fragt zuerst, ob die Zeile schon existiert; sonst setzt
> `ON CONFLICT DO UPDATE` den bestehenden Wert still zurück.
>
> **Ein Trigger, der als SECURITY INVOKER eine andere Tabelle schreibt, rechnet
> mit den RLS-Rechten der Person, die ihn auslöst.** Fehlt ihr die
> UPDATE-Policy, schreibt er still 0 Zeilen: die Rechnung ist richtig und kommt
> nie an. So zählte eine Stimme im Feedback für normale Nutzer nie
> (`20261110_feedback_stimmen_zaehlen.sql`). Umgekehrt hält ein Spalten-Wächter
> auf einer Tabelle auch den Zähler fest, den ein INVOKER-Trigger dort pflegt —
> der Zähler-Trigger muss dann SECURITY DEFINER werden. Und eine Policy ohne
> `WITH CHECK` nimmt ihr `USING` als Prüfung — das hat einen Angriff aus den
> Funden (Besitzer umschreiben) live schon verhindert.
>
> **Ein REVOKE reicht nur, wenn ALLE erlaubten Aufrufer als Eigentümer laufen**
> (Trigger, DEFINER-Funktionen, `pg_cron` als `postgres`) oder `service_role`
> sind — je Funktion aus den Cron-Jobs, den Triggern und den Rümpfen BELEGT,
> nicht angenommen. Und ein Name, der in einer SECURITY-DEFINER-Funktion
> entsteht (der Signup über `fn_handle_new_user`), läuft an jedem Wächter
> vorbei, der an `current_user = 'authenticated'` hängt — wer eine Regel für
> Nutzerwerte baut, sucht auch die Definer-Wege, die denselben Wert aus
> Nutzerhand schreiben.
>
> **Rollen sind im lokalen Postgres clusterweit.** `service_role` war dort von
> früher OHNE `bypassrls` angelegt; ein Fall misst den Service-Weg deshalb über
> das Tabellenrecht plus Schreiben als Eigentümer, nicht mit
> `set role service_role`. In der CI (frischer Service) legt das Grundgerüst
> die Rolle mit `bypassrls` an.
>
> **Das Schreibwerkzeug hat Escapes für Richtungs- und Nullbreitenzeichen in
> ECHTE unsichtbare Zeichen verwandelt** — in einer Migration und in einem
> Prüfstand. Beide liefen trotzdem, und die Gegenprobe fand die Zeile nicht
> mehr. Wer solche Escapes schreibt, prüft danach per Byte-Suche, dass sie als
> Escape im Quelltext stehen (Trojan-Source).
>
> **Wer Quelltext nach `create policy` durchsucht, findet zuerst die Zeilen, die
> eine Gegenprobe zitiert** — dieselbe Klasse wie v32.70 und v33.41: ankern an
> der FORM, nicht an der Zeichenkette.

**Seit v32.72 gilt für Geheimnisse in Edge-Functions EINE Regel:**
`supabase/functions/_shared/auth_vergleich.mjs` (`constantTimeEquals`,
`hatServiceRole`, `cronOderService`). Ein Service-Key oder Cron-Secret wird
nie mit `===`, `includes` oder `startsWith` verglichen — `includes` nahm ein
„Bearer <key>" ebenso an wie den Key irgendwo im Header, und die Laufzeit
hing vom Inhalt ab. Wer einen neuen Empfänger baut, importiert das Modul;
`robust_check` zählt die Importe und meldet jedes `includes(SERVICE_ROLE)`.
Und für Anfragen an Edge-Functions aus der App: `_gsEdgeFehler(data, status)`
und `_gsEdgeAusnahme(e)` sind die eine Lesart — `error` kommt mal als String,
mal als Objekt, und ein Timeout ist kein Netzfehler.

**Seit v32.73 hat ein Server- oder Netzfehler in der ANZEIGE eine
Übersetzung: `_gsFehlerText(err)`** (Audit B8). Wer `r.error.message` in
einen Toast, ein `innerHTML` oder ein `textContent` schreibt, zeigt die
PostgREST-Zeile („new row violates row-level security policy for table …“)
wörtlich — die Funktion macht daraus einen Satz (Ablehnung, Sitzung, Netz,
Dublette, Datenstruktur, zu viele Anfragen, Serverproblem), lässt kurze
eigene Sätze durch und kürzt lange. Das Rohe bleibt in `err.message` für
Log und Schlüsselwort-Prüfungen (`duplicate`, `42P01`, `slug_taken`);
`sbFetch` trägt den HTTP-Status als `err.status` mit. Für die
Anmelde-Endpunkte gilt weiter `gsTranslateAuthError`. `robust_check`
B8 findet jede Anzeige-Zeile mit rohem `.error.message` — und misst
zusätzlich einen echten Toast, weil die Suche eine Variable, die erst zwei
Zeilen später angezeigt wird, nicht sieht.

**Seit v32.89 ist ein `grund` ein SATZ, keine Rohmeldung** (Fall B8b). Ein
`catch (e) → { grund: 'Fehler: ' + e.message }`, dessen Aufrufer den Wert
anzeigt, setzt die englische Ausnahme auf den Bildschirm — gemessen:
„Wetterdienst: Fehler: Cannot read properties of undefined". Die **statische**
Suche von B8 kann das nicht sehen, weil der Wert ueber ein FELD zwei Spruenge
weit reist. Wer ein Feld baut, das ein Fehlergrund transportiert, fuellt es
mit `_gsFehlerText(e)`. Und `_gsFehlerText` gibt fuer einen
Programmierfehler (`TypeError` & Co.) einen Satz zurueck statt der Meldung —
sein Rueckfall ist fuer EIGENE kurze Saetze gedacht. **Achtung auf die
Reihenfolge:** ein Netzfehler ist auch ein `TypeError` und muss „Keine
Verbindung" bleiben; der Programmfehler-Zweig steht deshalb ganz am Ende.

> **Und wer so etwas prueft, bricht eine ABHAENGIGKEIT, nicht die Funktion
> selbst.** Mein erster Messversuch ersetzte `gsWetterGeraetAbgleich` durch
> einen Stub mit dem alten `catch` — die Messung zeigte die alte Ausgabe auch
> NACH der Reparatur, weil sie die reparierte Funktion gar nicht mehr rief.

**Seit v32.74 entscheidet über den Admin-Modus NUR der Server** (Audit A6).
`doAdminLogin` fragt `POST /rest/v1/rpc/is_admin_user` (SECURITY DEFINER,
liest `profiles.is_admin` ODER `app_settings.admin_emails`); die Antwort
steht als Spiegel in `gs_is_admin`, und `_gsServerSagtAdmin()` ist der eine
Leser. Es gibt keinen Passwort-Hash und keine E-Mail-Liste im HTML mehr —
wer eine Admin-Prüfung baut, ruft `gsIsAdmin()` (eigenes Konto) oder
`gsIsAdmin(profil)` (Profilzeile mit `is_admin` / `role`); eine fremde
Adresse bekommt bewusst `false`. Und für Geräte gilt seit v32.74 EIN Weg:
Messwerte → Gerät koppeln (`gsGeraetKoppeln`). Der alte Assistent unter
„Sensoren & Geräte" ist nur noch ein Wegweiser, das Smart-Home-Dashboard
(`gsShOpen`, Demo-Werte) hängt an keinem Menüeintrag mehr; wer die
Alt-Tabellen `sensor_devices` / `sensor_readings` anfasst, liest zuerst
OEKOSYSTEM-V1 §11 Idee 1 (live 1 / 0 / 0 Zeilen, 07.09.2026).

**Seit v33.17 hat „Konto löschen" EINE Liste — und einen Prüfstand dahinter.**
`supabase/functions/_shared/loeschung_regeln.mjs` (USER_TABLES, BUCKETS,
BEWUSST mit Grund, `loeschSperre`, `speicherPfade`) ist von Deno
(`delete-user`) und Node (`loeschung_check`) importiert. Wer eine Tabelle mit
einer Nutzer-Spalte anlegt oder einen Bucket, traegt sie dort ein UND zieht die
datierte Momentaufnahme `docs/loeschung-inventar.json` nach (zwei lesende
Abfragen, stehen im Kopf der Datei). Drei Klassen je Spalte — kaskade ·
explizit · bewusst — alles andere meldet der Pruefstand. Live gemessen am
10.09.2026: `delete-user` loeschte kein einziges Storage-Objekt (169 Fotos und
PDFs), waehrend der Dialog „Alle Scans & Bilder" versprach; und
`organizations.created_by` (RESTRICT) liess ein HALBES Konto stehen. **Ein
Loeschen, das der Dialog verspricht, wird gegen die Datenbank gemessen, nicht
gegen die Liste im Code.**

**Seit v32.75 haben die Push-Sender EIN Helfer-Modul:**
`supabase/functions/_shared/push_helfer.mjs` (`loadSettings(sb)`,
`zurichHour(now)`, `pushPayload(n)`, `sendPush(webpush, sub, n, vapid)`).
Wer einen neuen Push-Weg baut, importiert es — keine Kopie von `sendPush`
mehr, und der VAPID-Rückfall ist `mailto:info@greenscan.ch`, nie eine
private Adresse (die Functions liegen im Web-Root und sind lesbar). Und für
Edge-Functions gilt: **kein `atob` auf den Token, keine E-Mail-Liste** — wer
wissen will, ob der Aufrufer Admin ist, ruft `rpc/is_admin_user` mit dessen
Bearer (PostgREST prüft die Signatur); `feedback-triage` ist die Vorlage.
`robust_check` C4 rechnet das Modul in Node und meldet jede Kopie.

**Seit v32.77 gibt es einen Deckel gegen Funktionen ohne Aufrufer** (Audit
C2). `robust_check` C2 zählt jede Definition (`function X`,
`window.X = function`) gegen ihre Nennungen im ganzen Repo — Quelltext,
`sw.js`, Prüfstände, Migrationen, Edge-Functions, ganze Kommentarzeilen
abgezogen — und meldet jede ohne zweite Nennung, die nicht namentlich mit
Grund in `BEWUSST` steht. Wer eine Funktion baut, die nur über einen
zusammengesetzten Namen erreicht wird (`window['close' + id]`), trägt sie
dort ein; wer eine Funktion baut, die niemand ruft, sieht sie beim nächsten
Lauf. Entfernt wird mit dem Parser (`acorn`, exakte Grenzen), nie mit einer
Zeilensuche nach `^function` — neun der 104 Kandidaten von v32.77 standen in
einer IIFE.

**Seit v32.96 hat der Fall zwei Loecher weniger, und beide sind lehrreich.**
(1) `window.X = X;` nennt den Namen ZWEIMAL — eine Funktion, die sonst niemand
ruft, kam damit auf drei und fiel durch das Raster; **sieben** lagen so
unbemerkt. (2) Beim Eintragen dieser sieben in die Liste meldete der Fall
prompt „0 ohne zweite Nennung": der Korpus liest `scripts/*.js` und damit
**sich selbst**, die Deklaration war ihre eigene zweite Nennung.

> **Ein Pruefstand, der durch das Eintragen still wird, misst nur noch sich
> selbst.** Wer eine Deklarationsliste in einen Pruefstand schreibt, der den
> Quelltext durchsucht, nimmt die eigene Datei aus dem Korpus — und macht die
> Gegenprobe mit einem frischen Fall, nicht mit einem eingetragenen.

> **Und eine davon war kein Entscheid, sondern ein Defekt** (v32.97).
> `gsBattleClose` haelt den 30-Sekunden-Zaehler einer Battle-Runde an — und
> niemand rief es. Wer das Fenster schloss, liess den Zaehler laufen: bei 0
> antwortete `gsBattleAnswer(-1)` (Zeitablauf = falsch), `gsBattleRenderRound`
> rief `_gsNlOpen` → `openModal`, **das geschlossene Fenster ging von selbst
> wieder auf**, und am Ende ging die Runde als verloren an den Server. Das Tor
> sitzt an der EINEN Stelle, durch die X, Klick daneben und Escape muessen
> (`closeModal`) — und vorher wurde geprueft, dass `openModal` NICHT ueber
> `closeModal` geht, sonst raeumt das Tor bei jeder neuen Runde die laufende
> ab. **Wer die Liste durchgeht, prueft jeden Eintrag auf seine WIRKUNG** —
> „kein Aufrufer" kann Aufraeumen ohne Folgen heissen oder ein Spiel, das ohne
> den Spieler weiterspielt.
>
> **Und daraus wurde eine schaerfere Regel** (nachgemessen an allen sieben):
> die gefaehrlichen Eintraege einer solchen Liste sind die **Abbauwege**, nicht
> die Einstiege. `gsBattleClose` war kein Einstieg, sondern ein Teardown — sein
> Fehlen liess etwas WEITERLAUFEN, das schon lief. Die anderen sechs SIND die
> Einstiege (zwei Lader, zwei Oeffner, ein Weiter-Knopf, eine reine Funktion);
> sie nicht zu rufen heisst, dass gar nichts passiert. Gemessen: keiner der
> sechs startet einen Zaehler oder schreibt etwas — das einzige `setTimeout`
> (`gsShowNextWisdom`) steht INNERHALB der ungerufenen Funktion. **Wer die
> Liste durchgeht, sucht zuerst die Teardowns** (`*Close`, `*Stop`, `*Abort`,
> `clear*`, `*Cleanup`); der Rest ist Abwesenheit, nicht Schaden.
>
> **Und die Gegenfrage wurde auch gestellt** (08.09., Fall B11): gilt der
> Battle-Fehler noch woanders? Alle 34 `setInterval`-Stellen durchgezaehlt —
> fuenf ohne `clearInterval`, aber alle fuenf Einmal-Waechter fuer die ganze
> Laufzeit. **Kein zweiter Fall.** Die Regel daraus steht als Fall: ein
> Intervall muss ENTWEDER abgeraeumt werden koennen ODER gegen Doppelstart
> gesichert sein — fehlt beides, stapeln sich Kopien bei jedem Oeffnen. Pruefstand: `robust_check` B10, Gegenprobe „3
> Antworten fuer den Spieler eingetragen · 1× an den Server".

Und es gibt jetzt eine **dritte Klasse** (Vorbild `backend_check`):
`OHNE_EINSTIEG` — eine Oberflaeche, zu der keine Anzeige hinfuehrt, ist kein
dynamisch gebildeter Name und kein Fehler im Code, sondern eine **Entscheidung,
die aussteht**. Sie wird namentlich genannt und nie stillschweigend
durchgewunken; die sieben stehen mit Grund in STATUS §2. **Nicht ungeprueft
entfernen** — in v31.46 verbarg sich in genau so einer Liste der
Pflanzenfriedhof, eine Funktion ohne Anzeige statt einer toten Zeile.

> **Und die Liste ist v33.05 von sechs auf zwei geschrumpft — mit zwei
> revidierten Einordnungen unterwegs.** `openHarvestAddModal` sah aus wie ein
> ueberholter Rest (die v28.15-Konsolidierung hatte `openErnteTracking` zur
> Oberflaeche gemacht) und war in Wahrheit ein VOLLSTAENDIGES Formular, das in
> dieselbe kanonische Pipeline schreibt — nur ohne Knopf. Danach sah
> `gsHarvestLoadForPlant` aus wie dessen fehlende Haelfte und war doch
> ueberholt, weil das Pflanzen-Dossier die Ernten je Pflanze seit v28.23
> serverseitig laedt. **Erst der dritte Durchgang stimmte.** Wer so eine Liste
> abarbeitet, verfolgt jeden Eintrag bis zu der Stelle, an der seine Wirkung
> SICHTBAR wuerde — der erste Eindruck war hier zweimal falsch, und beide Male
> haette „entfernen" etwas Fertiges vernichtet.
>
> **Und ein Eintrag kann sich durch die DATEN entscheiden:** `gsAROpen` bleibt
> ohne Knopf, weil `ar_models` 30 Zeilen hat und davon **0 mit `gltf_url` und
> 0 mit `low_poly_url`** (09.09.2026, nur lesend gemessen). Es gibt kein
> einziges Modell — ein Knopf waere ein Versprechen, das die Daten nicht
> halten. Die Frage ist damit keine Code-Frage mehr.

**`robust_check.js` (seit v32.67) fährt vier kleine Versprechen aus dem
Audit durch** (B1, B3, B5, B6): `sbFetch(path)` ohne zweites Argument (warf
vor dem `try`, zwei Wege seit jeher tot), die Toast-Dauer (126 Aufrufer, alle
verworfen), Escape (schloss den ganzen Stapel — ein `return` in einer
`forEach` ist ein `continue`) und der Service Worker, der sich selbst
aktivierte und danach fragte. Jeder Fall stellt den Zustand her — gestelltes
Netz, echte Uhr, zwei wirklich geöffnete Fenster, Quelltext des Workers —
und war gegen v32.66 rot. Wer `gsToast` ruft, darf die Dauer jetzt mitgeben;
wer einen Service-Worker-Wechsel braucht, schickt `SKIP_WAITING` (der Banner
tut es) — ein `skipWaiting()` im Install kommt nicht wieder hinein.

**`escape_check.js` (seit v32.66) fragt, ob Fremdtext als TEXT ankommt oder
als CODE.** Erste Reparatur-Welle aus `docs/PROFESSIONALITAET-AUDIT-2026-09-06.md`
(§G Punkt 2: A2–A4 und der HTML-Teil von A10). Sieben Fälle, und jeder RENDERT
wirklich — Feed, Artendetail einer Community-Art, Mitteilungs-Router,
Service-Worker-Klick, Sanitizer an drei Stellen, Karte „Meine Funde" — mit
einem Wert, der bei roher Einsetzung Code ausführen würde
(`<img src=x onerror="window.__pwned=1">`, `' );alert(1);//`, `javascript:`).
Gemessen werden ZWEI Dinge: `window.__pwned` bleibt unberührt, UND der Wert
steht als sichtbarer Text da. Das Zweite ist das wichtigere: ein Escaper, der
den Text verschluckt, wäre auch „sicher".

Drei Dinge aus dem Bau:

- **Die Gegenprobe gehört in den Fall.** `_gsOcStr` läuft mit sieben Werten
  durch beide Parser (Apostroph, Anführungszeichen, Backslash, `&#39;`, Tag,
  Zeilenumbruch, `&amp;`) — und derselbe Fall baut den Knopf einmal mit
  `escHtml` allein und erwartet den Parser-Fehler. Bleibt der aus, misst der
  Fall nichts. Gegen v32.65 als Ganzes: der Prüfstand wird rot, siehe STATUS (ff).
- **`onerror` feuert nur, wenn das Bild wirklich fehlschlägt.** Die Prüfstände
  brechen jede Nicht-`file:`-Anfrage ab; `src=x` löst zu `file:///…/x` auf und
  scheitert — deshalb steht nach dem Rendern ein `setTimeout(…, 300)` VOR der
  Messung von `__pwned`. Ohne das Warten wäre auch eine rohe Einsetzung grün.
- **Ein Nebenfund, den nur ein Aufruf ohne Vorspiel findet:** `_communityPage`
  war nie deklariert — eine implizite Globale, die der Feed-Lader anlegte.
  `renderSocialFeed` direkt aufgerufen warf `ReferenceError`. Wer eine
  Renderfunktion in einem Prüfstand ruft, ruft sie ohne den Weg, den die App
  sonst davor geht — und sieht, was dieser Weg stillschweigend herstellt.

**`quiz_check.js` (seit v32.65) ist der erste Prüfstand, der SQL wirklich
AUSFÜHRT.** Anlass war Fernandos Satz „die Rangliste sieht aus wie die
letzten Tage, obwohl ich die Antwort mehrmals richtig hatte". Live gemessen:
seit v30.95 entscheidet ein Trigger auf `quiz_answers` über `is_correct` —
und er las `options -> idx ->> 'is_correct'`, das Array-Format, **5 von 203
Fragen**. 138 Fragen sind `{answers, correct}` (so schreibt sie
`knowledge-bulk-gen`), 60 `{choices, correct}`; dort galt vom 01. bis 07.09.
JEDE Antwort als falsch, während der Client „Richtig!" zeigte — er kennt alle
drei Formate seit v30.32 (`_gsQuizToSupaShape`). **Zwei Regeln für dieselbe
Frage, fünf Tage auseinander gebaut, und nur eine hatte die Formate
gelernt.** `naht_check` fragt Spalten; was IN einer jsonb-Spalte steht, fragt
niemand — jetzt fragt es dieser.

Er braucht ein lokales Postgres (`bash scripts/_pg_local.sh start`, Wegwerf-
Cluster unter `/var/lib/postgresql`, Port 54329, nur 127.0.0.1) und spielt
die Geschichte nach: Fixture → `20260826` (v30.80, Rangliste aus
`quiz_answers`) → `20260831` (v30.95, der Fehler) → **Reproduktion** (die
richtige Antwort im Generator-Format MUSS falsch sein, sonst misst der Rest
nichts) → `20260907_quiz_antwort_formate.sql` → Nachrechnen, Rangliste,
drei Formate, „nicht prüfbar" wird gesagt (`system_events`), CHECK weist ein
viertes Format ab, Idempotenz, Jahres-Ranking, **Gegenprobe** (alte Regel
wieder eingespielt → rot, Reparatur erneut → grün). Ohne Postgres meldet er
die SQL-Hälfte als **nicht prüfbar** (Exit 2) — nie grün. Die App-Hälfte
(Playwright) prüft, dass der DB-Index der Option vor dem Mischen gestempelt
wird und mitreist, und dass die App seit v32.65 das Urteil des Servers
LIEST (`return=representation`, `_dqServerUrteil`): Widerspruch und
Nicht-Ankommen stehen sichtbar unter dem Ergebnis, Bestätigung und Dublette
bleiben still.

**Seit v33.27 hat er acht Faelle mehr — und alle acht fragen dasselbe:
stimmt, was dasteht?** Fuenf Regeln, die ueber das Quiz hinausgehen:

- **Was WERTET, geht durch `_gsArtAnzeige`** (dieselbe Regel wie v32.93/95).
  `dqBuildQuestion` las `sp.tox` und `sp.edible` aus dem Eintrag; gemessen ueber
  die Artenliste: **130 von 4'337 Eintraegen** haetten eine andere
  Giftigkeits-Stufe als richtig gewertet, **133** eine andere Essbarkeit. Die
  Zeile steht als ERSTE in `dqBuildQuestion` — damit sind beide Aufrufer
  (Ersatzfrage, `gsBattleBuildQuestions`) und jeder kuenftige mitgedeckt.
- **Eine Serie ist eine Behauptung ueber TAGE.** `stats.streak++` je richtiger
  Antwort, „🔥 N Tage" daneben, an neun Stellen. Wer eine Faelligkeit oder eine
  Serie braucht, ruft `dqSerie()` — die LEBENDE Serie; die gespeicherte Zahl
  steht auch dann noch da, wenn sie gerissen ist. Gebucht wird ausschliesslich
  ueber `dqStatsBuchen(correct)`; dort sitzt auch der Jahreswechsel, der bis
  v33.26 GENAU einen Aufrufer hatte (den lokalen Rueckfall).
- **Die Anzeige einer Grenze rechnet mit derselben Grenze.** Der Quiz-Tag ist
  bewusst UTC (`dqDayKey`); der Countdown lief bis zur LOKALEN Mitternacht und
  stand in der Schweiz zwei Stunden zu frueh auf null. `dqNaechsteFrage()` ist
  die eine Rechnung dafuer und nennt die Ortszeit. Und der Fall dazu laeuft in
  **Europe/Zurich**: ohne Versatz zu UTC koennte er gar nicht zeigen, dass die
  beiden Rechnungen auseinanderlaufen.
- **Ein Schluessel, den kein Pruefstand SETZT, hat niemand gemessen.**
  `gs_dq_<datum>` stand in keiner der vier Speicherlisten, ueberlebte das
  Abmelden (und `openDailyQuiz` hat einen lokalen Fast-Path VOR der
  Server-Pruefung: die naechste Person am Geraet durfte nicht spielen) und
  entstand einmal JE TAG, ohne dass ihn je jemand entfernte. Er heisst jetzt
  `gs_dq_tag_<datum>` — ein Praefix `gs_dq_` war nicht zu haben, weil damit auch
  `gs_dq_stats` (geht mit) und `gs_dq_today_cache` (bleibt bewusst) anfangen.
  Der **Altbestand** geht deshalb ueber eine FORM statt eines Praefixes
  (`GS_DQ_ALT = /^gs_dq_\d{4}-\d{2}-\d{2}$/`), und zwar sowohl beim Aufraeumen
  als auch in `gsClearUserDataKeys`.

  > **Und der Umweg dorthin ist die Lehre.** Der erste Anlauf uebernahm den
  > alten Schluessel beim Lesen einmal — damit stand `'gs_dq_' + dqDayKey()`
  > wieder im Quelltext, und `storage_check` erkannte daraus eine Praefix-
  > Familie `gs_dq_`, saete `gs_dq_PRUEFWERT` und wurde ROT. Er hatte recht:
  > seine Erkennung ist `setItem|getItem('<praefix>' + …`, also beschreibt jedes
  > solche Literal eine Familie, die es dann auch geben muss. Der Ausweg war
  > nicht, den Pruefstand ruhigzustellen, sondern den Grund wegzunehmen. **Wer
  > einen Schluessel aus einem Literal plus `+` baut, erklaert damit eine
  > Familie** — und die muss in eine der vier Listen passen, ohne Nachbarn
  > mitzunehmen. Passt sie nicht, ist es keine Familie, sondern eine Form.

- **Eine Id, die der Server nicht kennt, ist keine Id.** Der Rueckfall
  `GS_QUIZ_FALLBACK_POOL` (50 Fragen, `lq1`…`lq50`) laeuft durch DIESELBE
  Anzeige wie eine Serverfrage, und `openDailyQuizFromSupa` uebernahm ihre Id
  ungefragt als `_dqSupaQuizId`. `quiz_answers.quiz_id` ist eine **uuid** —
  PostgREST weist `lq6` ab, und seit v32.65 stand deshalb „nicht beim Server
  angekommen" auf dem Bildschirm, obwohl es nichts zu senden gab. Wer eine
  Kennung aus zwei Quellen in EIN Feld schreibt, prueft ihre FORM; und ein
  Wert, der nur gesetzt und nie geraeumt wird, ist beim naechsten Weg durch
  dieselbe Anzeige eine falsche Zusage (`_openDailyQuizLocal` raeumt ihn).

Und eine Haertung am eigenen Fall, die fuer jeden Pruefstand gilt: der
Serien-Fall prueft, dass der Teaser eine GERISSENE Serie nicht mehr zeigt — ein
Teaser, der ueberhaupt nichts schreibt, waere damit ebenfalls gruen gewesen. Er
misst jetzt zuerst die Gegenrichtung (eine LEBENDE Serie von 8 muss dastehen).

> **Und zwei der acht Faelle gibt es, weil ich den eigenen Diff ein zweites Mal
> gelesen habe** — kein Pruefstand hat sie gefunden. `dqYearlyReset` liess
> `lastDay` fallen (die neue Serienregel haette am 1. Januar eine gerissene
> Serie wiederbelebt), und der Zeitablauf, der seit v33.27 SENDET, machte die
> nie geraeumte `_dqSupaQuizId` erst gefaehrlich. **Eine Aenderung kann eine
> Stelle gefaehrlich machen, die vorher harmlos war** — wer etwas neu SENDEN
> laesst, geht jeden Weg nach, auf dem der gesendete Wert entsteht.

Drei Regeln daraus:

- **Wer den Server entscheiden lässt, liest die Entscheidung.**
  `Prefer: return=minimal` machte fünf Tage lang unsichtbar, dass der Server
  jede Antwort verwarf — dieselbe Klasse wie in `versprechen_check` (v32.28),
  nur dass hier nicht ein Fehler, sondern ein URTEIL verschluckt wurde.
- **Eine SQL-Regel, die man nicht ausführt, hat man nicht geprüft.** v30.95
  kam mit `node --check` für die Inline-Skripte und „Signaturen gegen die
  Live-DB geprüft" — die Rechnung selbst lief nie gegen eine Zeile im
  Generator-Format. Postgres ist hier installiert; wer eine Migration mit
  Rechnung schreibt, lässt sie in `quiz_check` (oder einem Geschwister) laufen.
- **`bool::text` ist `true`, `bool` allein ist `t`.** Drei SQL-Fälle waren im
  ersten Lauf rot, weil `is_correct||'|'||…` anders aussieht als
  `select is_correct` — Prüfstand-Artefakt, nicht die Sache. Und
  `closeDailyQuiz` blendet 200 ms VERZÖGERT aus: wer sofort wieder öffnet,
  misst ein Fenster, das gleich wieder verschwindet (`getClientRects` leer).

**`naht_check.js` (seit 06.09.2026) fragt, ob die vier Teile der
Sensor-Kette dieselben Spalten meinen.** App, Empfänger (`device-ingest`),
Cron (`fn_device_alerts`, SQL) und Pusher (`sensor-push`) nennen einander
Spalten und Schlüssel, und keiner sieht den anderen. Der Prüfstand liest die
Spaltenlisten aus den Migrationen und aus `docs/naht-spalten.json` (datierte
Momentaufnahme der drei Live-Tabellen, nur lesend gemessen) und hält
dagegen, was jeder Teil im Quelltext benutzt; das Token hasht er dreimal
(App, Empfänger, Node) und vergleicht. Drei Klassen wie bei `backend_check`:
vorhanden · per Migration vorbereitet · fehlt. **Erster Lauf: `expires_at`
stand im Vertrag, im Regel-Modul und im Empfänger — und in keiner Tabelle**
(`20260906_device_commands_expires_at.sql`). Wer eine Tabelle der Kette
ändert oder eine neue Live-Tabelle anspricht, zieht die Momentaufnahme nach
(`information_schema.columns`, nur lesend) und trägt das Datum ein. Und wer
einen Prüfstand baut, der Quelltext parst, rechnet mit Artefakten: drei der
vier ersten Funde waren der Parser, einer die Sache — die Gegenrichtung
(eine erfundene Spalte muss rot werden) gehört als Fall hinein.

**Seit v32.56 trägt Linas Kontext Zahlen — und der Prüfstand hält jede
gegen einen Datensatz.** `gsLinaZahlen()` schreibt **Rohwerte**, nie die
gerundete Anzeige: `_gsMwFmt` macht aus 31.5 % eine 32 %, und eine Zahl,
die in keinem Datensatz steht, ist im KI-Kontext eine Erfindung mit
Dezimalstelle. Wer Lina weitere Daten gibt, nimmt den Fall „Lina" in
`sensor_check` mit (jede Prozent-/Grad-Zahl der Messwert-Zeile muss
gespeichert sein) und den Deckel (`GS_LINA_ZAHLEN_MAX`, 700 Zeichen —
Kontext, kein Datenexport). Und eine Vorhersage bleibt eine Vorhersage: das
Frost-Ereignis im Kalender (`GS_WETTER_GRENZEN`.frost) sagt Quelle, Standort und
Alter und gilt nur für heute und später.

**Seit v32.55 hat der Name einer Messgrösse EINE Funktion: `_gsMetricLabel(k)`.**
Wer `k.label_de` schreibt, zeigt Deutsch in vier Sprachen. Die Funktion
liest die Tabellenspalte (`label_fr/it/en`), dann `_t('metric_<key>', …)`,
dann Deutsch; `i18n_check` kennt `GS_METRIC_KATALOG_START` als Datenliste
mit Präfix — eine neue Grösse im Startbestand braucht ihren Eintrag
`metric_<key>` in `GS_I18N_JS_STRINGS`, sonst meldet er sie. Und
Schwellwert-Vorlagen (`gsSchwellwertVorlagen`) kommen nur aus Quellen mit
einer belegten Zahl (Artenliste, Kulturdaten, eigener Verlauf) — **nie
Bodenfeuchte aus Artendaten**, und eine Vorlage legt nie selbst an.

**Seit v32.54 gehen lokale Meldungen durch `gsNotif.show` / `showKategorie`
— und die kennen die Stille-Zeit.** `gs_push_settings` (`quietStart`,
`quietEnd`, `pauseUntil`) galt bis dahin nur für den Server; `gsNotif.stille()`
rechnet dieselbe Regel lokal. Wer eine Meldung plant, fragt `stille(wann).bis`
und verschiebt dorthin, statt zu verwerfen. `showKategorie(kat, opts)` ist
„eine je Kategorie und Tag" (Kategorien heute: `plant_tasks`, `sensor_alert`);
`opts.dringend` umgeht beides — bewusst sparsam. Aufgaben-Erinnerungen kommen
aus `gsGetDueTasks()` (beide Listen), nie aus einer eigenen Schleife über
`myPlants`, und lassen `gs_reminder_prefs.disabled` aus. Ein Feld, das
niemand las: `cooldown_minutes` stand seit v32.48 in jeder Regel —
`gsSensorAlarmeMelden` liest es jetzt (§11.2 Regel 18). Der
Einstellungs-Prüfstand stellt die Stille-Zeit über die EINSTELLUNGEN her
(die Uhr läuft dort echt) und fängt `setTimeout` ab, weil ein Timer sonst
nichts sagt.

**Seit v32.53 hat die eine Aufgaben-Rechnung einen vierten Parameter.**
`getDaysUntilDue(lastDone, intervalDays, snoozedUntil, vorgezogenAuf)` —
eine verletzte Sensor-Regel `task:<key>` zieht auf `vorgezogenAuf` vor,
die Verschiebung der Person gewinnt (`fällig = max(min(lastDone +
Intervall, vorgezogenAuf), snoozedUntil)`). Neun Aufrufer; wer eine
Fälligkeit braucht, ruft `_gsTaskDays(t)` oder `gsGetDueTasks()`, nie die
Rohfunktion mit drei Argumenten — sonst rechnet die neue Stelle ohne den
Sensor. `device_rules.action` liest genau EINE Stelle
(`gsSensorAufgabenAbgleich`); wer eine neue Aktion erfindet, trägt sie dort
ein und im Regel-Formular. Und ein Nebenfund, der über das Tagebuch
hinausgeht: **ein dynamischer Wert in einem `onclick` ist eine
Zeichenkette, die geparst wird.** `gsDeleteDiaryEntry('p2',' + e.ts + ')`
war mit numerischen `ts` richtig und mit ISO-Strings ein Syntaxfehler —
seit v26.51 schreibt `gsQuickDone` Strings, seither war der Lösch-Knopf für
jeden Abhak-Eintrag tot. `wiring_check` sieht so etwas nicht (er prüft, ob
die FUNKTION existiert, nicht ob das Attribut parst); `sensor_check`
„Giess-Bestätigung" hält es jetzt mit `new Function(onclick)` fest.

**Seit v32.52 haben die Beispieldaten ein Gerät** („Balkon Süd · Erde",
sieben Tage Bodenfeuchte und Lufttemperatur, ein unplausibler Wert, eine
verletzte Regel). Bis dahin vermass jeder Prüfstand ausser `sensor_check`
ein LEERES Messwerte-Dashboard — `contrast_check` öffnete es über den Öffner
und mass den Leerzustand. Dieselbe Falle wie v31.46 und v32.46, zum dritten
Mal. **Wer eine vierte Datenquelle für den Kalender anlegt, zieht den Fall
„Ohne Daten" in `kalender_check` nach** — er räumt seit v32.52 auch
`gs_geraete` / `gs_messwerte` / `gs_geraete_regeln`; stehen gelassen meldet
er „1 Ereignis ohne jede Datengrundlage". Und drei Regeln aus derselben
Version, alle in `sensor_check`: **Messwerte gehen nur durch
`_gsMesswerteAnhaengen`** (Dublettensperre auf Gerät · Messgrösse · Zeit, die
Liste bleibt nach `ts` sortiert — ein `push` daneben umgeht beides); **eine
Vorhersage ist kein Messwert** (`gsWetterGeraetAbgleich` nimmt nur Stunden
bis jetzt, und der Fall zählt die übersprungenen: 11); **der Katalog wird nur
bei Erfolg ersetzt** (404, leer, unvollständig → der Startbestand bleibt).
Eine Messfalle daraus: bei **gestellter Uhr** fallen zwei Handmessungen in
dieselbe Millisekunde — die zweite galt als Dublette, und zwei Fälle wurden
rot, die nichts mit der Sperre zu tun hatten. Ein Wert ohne Zeitangabe rückt
jetzt eine Millisekunde weiter; die Sperre gilt für ausdrückliche Zeitpunkte.

**Seit v32.51 kennt der Regen-Fall auch die Bejahung.** Bis dahin prüfte
„Ernte und Regen" nur „ohne Wetter kein Hinweis" — und der Draht aus v31.84
war seit jeher tot: `gsPflanzeDraussen` las `p.location`, ein Feld, das KEINE
Speicherstelle schreibt (das Formular leitet „draussen" in den Garten um).
Der Regen-Hinweis erschien für keine einzige Pflanze, in 66 Versionen, ohne
dass etwas rot war. **Eine Frage, die nur die Verneinung kennt, ist auch
dann grün, wenn die Funktion nichts mehr tut.** Jetzt beantwortet die
Gartenart die Frage (`GS_GARTEN_ARTEN.unter_glas` — dieselbe Angabe, die
der Planer liest), und der Fall stellt 8 mm in den Zwischenspeicher: Zucchini
(Balkon) trägt den Hinweis, Basilikum (Küchenfenster) nicht, der Tagesplan
zeigt „8 mm Regen heute" im HTML. `sensor_check` hat seither zwei Fälle mehr
(10): das **Backup** nimmt Geräte, Regeln und Messwerte mit (Version 16) und
nennt bei vollem Speicher, was nicht gesichert wurde; der **Deckel** der
Messwerte wirft zuerst weg, was hochgeladen ist — eine Handmessung ohne
Kopie bleibt. Beide Reparaturen einzeln zurückgebaut → rot mit den echten
Zahlen. Die Ideen für die Sensoren, jede mit Anknüpfung, Stufe, Prüfbarkeit
und Falle, stehen in `docs/OEKOSYSTEM-V1.md` §11 (25 Ideen, 35 Behauptungen
nachgeprüft).

**Seit v32.50 haelt er drei Aussagen fest, die eine gegnerische Pruefung
am Text des Audits widerlegt hat** (`docs/MEINE-PFLANZEN-AUDIT.md`,
„Gegnerische Pruefung"): „Alle erledigt ✓" fragt ZUERST und erledigt ueber
`gsGetDueTasks` in BEIDEN Listen (bis v32.49: keine Rueckfrage, nur
`myPlants`); die drei Kopfzahlen zaehlen dieselben Listen
(`versorgt + mit Aufgaben = Pflanzen`); und unter dem Notizzettel liegt KEIN
Bedienelement — nicht nur kein Pfeil. Zwei Regeln daraus: **„geprueft,
nicht angenommen" ist erst dann ein Satz, wenn der Aufruf gezaehlt wurde**
(ich hatte eine Rueckfrage behauptet, die 0 Aufrufe hatte). Und **eine
Frage, die nur EIN Ziel kennt, meldet nur dieses** — der Pfeil-Fall war
gruen, waehrend daneben zwei ⏰-Knoepfe zu 19 % und 39 % verdeckt waren.
Der Fall zaehlt jetzt alle Ziele im Bildschirm (`button`, `[role=button]`,
`a[href]`, `[onclick]`, `[data-action]`); schmale (≤ 120 px) muessen ganz
frei sein, breite (Karten) zu zwei Dritteln.

**`sensor_check.js` (seit v32.48) ist der Pruefstand fuer `docs/OEKOSYSTEM-V1.md`
Stufe 0** — und er wurde VOR dem Code geschrieben (erster Lauf rot, acht
Faelle, dann gruen). Vier Regeln, die er festhaelt und die fuer jedes Geraet
gelten, das je kommt: **kein Messwert wird verworfen** (unplausibel ist
`quality 1`, nicht weg); **eine Regel hat drei Zustaende** (ohne plausiblen
Wert „nicht pruefbar", Stille ist kein „erfuellt"); **kein `if (metric ===
…)`** — alles aus `gsMetricKatalog()`, der nie leer ist (eingebauter
Startbestand, elf Groessen); **bei vollem Speicher sagt es die Funktion**
(`ok:false` mit Grund, CLAUDE.md §3.5). Die Person ist das erste Geraet
(`kind = 'manual'`): derselbe Weg vom Wert bis ins Dashboard und in den
Kalender (`messung`/`alarm`), den spaeter ein Sensor nimmt. Neue Schluessel
`gs_geraete`/`gs_geraete_regeln`/`gs_messwerte` stehen in `GS_USER_KEYS`,
`gs_metric_catalog` in `GS_KEEP_ON_LOGOUT`; Geraete und Regeln ~~reisen im
`state`-Blob~~, Messwerte nicht (dafuer ist die Tabelle da — Stufe 1).
*Berichtigt am 24.11.2026 (nachgezaehlt):* Geraete und Regeln reisen NICHT —
es gibt nur den Rueckweg (`stateMap`), nie einen Hinweg (`_buildStateBlob`).
`sync_check` „Kein Rueckweg ohne Hinweg“ fuehrt beide mit Grund als „reist noch
nicht“; die Regel je Eintrag ist `docs/SPEICHER-V2.md` Scheibe 4.

**Seit v32.49 liest `gsTagebuchAlle()` DREI Quellen** — Gartentagebuch,
Pflanzentagebuecher und den Spiegel des Cloud-Tagebuchs
(`gs_garden_diary_cache`, 500 neueste `garden_diary`-Zeilen, in
`GS_USER_KEYS`). Wer eine vierte Quelle anlegt, zieht den Fall „ohne Daten"
in `kalender_check` nach: er stellt jede Quelle leer, und eine, die er
stehen laesst, macht ihn rot („1 Ereignis ohne Datengrundlage") — genau so
ist es beim Spiegel passiert. Und: Cloud-Eintraege tragen die Id `cd:<uuid>`;
Loeschen geht durch `gsTagebuchDelete`, das `DELETE … return=representation`
mit `_gsSchreibOk` prueft und den Spiegel erst danach bereinigt.

**Seit v32.47 gilt fuer BEIDE Pflanzenlisten dasselbe:** `ps_myplants` und
`gs_plantings` tragen `tasks`; wer eine Pflanze zum Erledigen, Verschieben
oder Lesen sucht, ruft `_gsPflanzeFinden(id)` — es sagt, in welcher Liste sie
steht und wo gespeichert wird (`savePlantsToStorage` vs. `saveGardenData`).
Ein `myPlants.find(…)` an einer neuen Stelle uebersieht die Haelfte der
Pflanzen. Garten-Pflanzungen bekommen ihre Aufgaben beim ersten Lesen
(`_gsPflanzungenNachruesten`, Vorgaben je Gartenart in
`GS_PFLANZUNG_VORGABEN` — Intervalle, keine Botanik).

`perf_check.js` trennt **App-JS** von **Parsen/Kompilieren**. Nur die erste
Spalte ist beeinflussbar — die zweite ist der Preis des 5,7-MB-Monolithen und
eine Eigenschaft der Architektur, kein Fehler. Für einen Vergleich beide Stände
mit **demselben** Aufruf messen; die Zahlen schwanken zwischen Läufen.

> **Der Text mit dem hoechsten Einsatz ist die Notfall-Antwort — und er wird in
> BEIDE Richtungen gemessen** (v32.98). `getSmartAnswer` (Offline-Chat, den
> jeder ohne KI-Schluessel bekommt) erkannte einen Vergiftungs-Notfall an
> EINEM Muster und griff bei **4 von 17** realistischen Saetzen: „meine
> tochter hat beeren gegessen" bekam eine Pflanzenbeschreibung, weil dort
> „Tochter" statt „Kind" steht. Seit v32.98 gibt es zwei Stufen — **dringend**
> (ersetzt die Antwort) und **hinweis** (eine ruhige Zeile darueber) — und der
> Fall `scan_check` N1 misst 36 Saetze in drei Klassen. **Die Gegenrichtung
> ist Pflicht:** „kann man Loewenzahn essen?" darf NIE ein Notfall sein, sonst
> lernt man, das Banner zu ueberlesen (dieselbe Lehre wie die vier staendigen
> Falschmeldungen in v32.21). Und die Hinweiszeile haengt an ALLEN fuenf
> Antwort-Rueckgaben — eine Variable, die gesetzt und nie ausgegeben wird,
> waere „abgefragt, geliefert, weggeworfen".
>
> **Und derselbe Fehler lag drei Sprachen weiter** (v32.99): der Offline-Chat
> fragt die Sprache nirgends ab, das deutsche Vokabular erkannte **0 von 12**
> franzoesischen, italienischen und englischen Notfallsaetzen — nicht einmal
> „empoisonnement", „avvelenamento", „poisoning". Vokabular jetzt viersprachig,
> Text ueber `_t` mit Schluesseln in `GS_I18N_JS_STRINGS`. **Wer Wortgrenzen
> ueber mehrere Sprachen zieht, prueft sie an einem Wort mit Akzent:**
> `/\bcat\b/.test('catégorie')` ist `true`, weil `\b` nur `[A-Za-z0-9_]`
> kennt — die Grenze sitzt mitten im Wort.
>
> **Und noch eine Sprache weiter** (v33.59, Brett df0b): Spanisch ist die fünfte
> App-Sprache, erkannt wurden **0 von 14** Sätzen. Die erste Fassung der
> Reparatur machte dafür italienische und englische Pflegefragen zum Notfall —
> „come“ heisst spanisch „isst“, italienisch „wie“ und englisch „komm“. **Wer ein
> Vokabular um eine Sprache erweitert, misst die HARMLOSEN Sätze der anderen
> Sprachen mit** (`scan_check` N1, drei Klassen: dringend · Hinweis · harmlos).
>
> **Eine Erkennung misst man mit Sätzen, die jemand anders schrieb — und ihre Fehlalarme mit Fallen, die man selbst
> baut** (v33.140). Die 46 Notfall-Sätze von N1 waren grün. Von 390 Notfall-Sätzen aus fremder Hand (der Schreiber kannte
> die Regel nicht) brachten auf v33.139 nur 98 „SOFORT 145“ und 68 die ruhige Zeile; **224 blieben ganz ohne Nummer**:
> „Mein Kind erbricht nach Beeren“, „hat eine Beere im Mund“, Saft im Auge, Dünger getrunken, Mundart. Die zweite Stufe
> (`_gsNotfallMehr`) liest ein ZEICHEN und einen GRUND zusammen. Vier Regeln aus dem Bau:
> 1. **Ungelesen messen, die Zahl aufschreiben, dann erst lesen.** Auf den letzten 100 Notfällen, bevor sie jemand las: 20 → 75.
>    Danach an ihnen nachgebessert, sind sie keine Messung mehr, sondern ein Prüfstand.
> 2. **Fremde harmlose Sätze sind zu brav.** In 450 davon fand sich ein einziger neuer Fehlalarm; in 210 selbst
>    gebauten Fallen hundert: „Irgendwas hat meinen Basilikum gefressen“, „Der Oleander hat mich 40 Franken gekostet“,
>    „Slugs ate my foxgloves“. Eine Falle schreibt man zu jedem WORT der Regel, in jeder Sprache, BEVOR man sie ändert.
> 3. **Eine Pflanze ist in dieser App oft selbst die Patientin** („ihm geht es schlecht“, „bekommt keine Luft“, „kahl gefressen“),
>    und ein Wort der Küche oder des Geldes klingt wie Verzehr („probiert“, „gekostet“, „verputzt“). Gegessen hat nur, wer
>    essen kann; ein schwaches Zeichen (zittert, hustet, komisch) braucht einen Verdacht.
> 4. **Nur hinzufügen ist eine Bauform, kein Vorsatz.** Die zweite Stufe kehrt bei „dringend“ sofort zurück und gibt sonst
>    mindestens die Stufe der ersten; N1b hält jeden Satz der Sammlung gegen seine Stufe von vorher. Darum löste „Kübel“ bis v33.172 die 145
>    aus: eine Warnung wegzunehmen, auch eine falsche, entscheidet Fernando (sein Ja vom 29.12.2026, `_gsNotfallKuebel`, unten „Wer eine Warnung wegnimmt“).
>
> **Was einen Alarm zurückhält, gilt für seine Wendung, nicht für den ganzen Satz** (v33.144). Die Koordination prüfte v33.140 blind: an
> 599 natürlichen harmlosen Sätzen ein Fehlalarm, an gezielt gebauten sehr viele („Ich könnte kotzen, so teuer ist der Dünger“), und
> von 400 fremden Notfällen blieben 127 unter „dringend“. Der Umbau machte ihre 77 Fehlalarm-Beispiele still (bis auf zwei halbe Sätze, die
> es nur beim Tippen gibt) und alle eigenen Prüfsätze grün. Sechs Regeln aus dem, was danach kam:
> 1. **Ein grüner Satz-Vorrat prüft die Unterdrücker nicht.** Eine Schleife setzte jede unterdrückende Wendung vor, hinter und mit „und“
>    neben elf echte Notfälle: 1'944 von 58'047 Sätzen waren leiser als auf main. „Kann mir jemand helfen, mein Hund knabbert am Oleander“
>    galt als Frage, „Er hat Fieber … er war bei den Pilzen“ als Grippe. Danach fiel nur die Wendung weg oder der Teilsatz; mit vierzig
>    Notfällen waren es 0 von 217'680. Das reichte nicht (Regel 7).
> 2. **Jede Regel einmal abschalten.** 17 von 115 Listen fehlten niemandem: Jede bekam ihren Satz, oder sie ging. Das dauert sieben
>    Sekunden je Drittel und findet auch, was man nur zur Beruhigung geschrieben hat.
> 3. **Ein Schutz, der nichts schützt, kann schaden.** Die Kürzung langer Texte brachte nichts (160'000 Zeichen brauchen 57 ms ohne sie) und
>    hätte einen Notfall in der Mitte übersehen. Gebraucht wird nur der Riegel gegen EIN endloses Wort (70'000 Striche: zwei Sekunden).
> 4. **Ein halb getippter Satz ist kein Satz.** „ich sehe doppelt“ steht auf dem Weg zu „ich sehe doppelt so viele Blüten“. Die Menü-Suche fragt
>    die zweite Stufe erst, wenn 600 ms keine Taste kam.
> 5. **Was die Release-Notiz verspricht, ist ein Prüfsatz.** Zwei ihrer Beispiele stimmten nicht. „Kind Tollkirsche 2 Jahre“ galt „in allen fünf
>    Sprachen“, auf Spanisch aber nicht: „belladona“ stand in keiner Liste, und mit ihr fehlten auf main 100 von 162 üblichen Namen der
>    wichtigsten Giftarten in den vier anderen Sprachen („ciguë“, „amanite phalloïde“, „henbane“; jetzt 24). Beim Nachtragen fiel auf, dass „Mein Kind erstickt“ still war.
> 6. **Ein kurzes Wort kann in zwei Sprachen das Gegenteil heissen.** „Hät dr Hase mit Efeu gfüetteret, jetz hockt er nume
>    no apathisch ume“ war auf v33.144 zuerst still: „no“ stand in einer Liste mit „nicht“, auf Mundart heisst es „noch“. Eine
>    fremde Verneinung gilt seither nur vor einem Wort derselben Sprache. Gefunden hat es die zweite blinde Runde der
>    Koordination; vermutet war „Stall“, gemessen „no“.
> 7. **Eine Liste prüft, woran ihr Schreiber dachte.** Alle vierzig Notfälle aus Regel 1 nannten etwas Gegessenes. Die Koordination stellte jedes
>    Zeichen neben jeden Umstand (16'800 Sätze, fünf Sprachen), und 192 waren leiser als auf main: „Das Kind kotzt“ galt als Redensart, „Ich
>    muss mich übergeben und habe Fieber“ hatte keinen Betroffenen, „inconscient depuis ce matin“ (bewusstlos seit heute Morgen) las die Regel für
>    „inconscient de …“ (leichtsinnig). Die eigene Matrix fand eine dritte Ursache: Eine Erklärung irgendwo im Satz („Grippe“, „Bus“) hob jedes Zeichen
>    auf, auch „bewusstlos“; 1'013 von 6'732 Sätzen waren leiser. Zwei Antworten darauf:
>    - **Der Boden** (`_gsNotfallBoden`): Die Regeln von v33.140 laufen unverändert mit, und was sie dringend nennen, bleibt dringend. Leiser macht nur
>      eine benannte Wendung, die genau das Zeichen erklärt, das sie wegnimmt. Eine Regel, die nur ergänzen darf, wird so gebaut, nicht nur geprüft.
>    - **Das Mass ist eine Ungleichung**, keine Quote: kein Satz der Matrix leiser als auf main (`scan_check` „N1e“). Die Basis wird von main
>      aufgenommen, nie vom eigenen Stand. Neun Beispielsätze gaben dabei ihre Ruhe wieder her („Mein Hund reagiert nicht mehr auf Rufen, ist er
>      taub?“, „Ich kriege kaum Luft bei dieser Hitze“): Sie könnten auch ein Notfall sein.
> 8. **Ein `try`, das die alte Antwort zurückgibt, verschweigt den Fehler.** Beim Umbau las eine Liste eine andere, die weiter unten stand; die
>    zweite Stufe warf, die erste galt, und Hunderte Notfälle waren still, ohne Meldung. N1c verlangt darum, dass jede Regel einzeln kaputt sein darf —
>    und die Sätze der Sammlung zeigen, wenn es die ganze Stufe ist.
>
> **Wer eine Sprache dazunimmt, übersetzt den Satz, nicht die Regeln** (v33.147). „S Maitli het Goldregeschote im Mul gha“ brachte keine
> Nummer: Die Notfall-Erkennung kennt Hochdeutsch und vier Fremdsprachen, aber nicht, wie man in der Schweiz schreibt. Statt jede Regel um jede
> Schreibweise zu erweitern, wird der Satz einmal Wort für Wort übersetzt, und dieselben Regeln lesen ihn ein zweites Mal. Es gilt die höhere
> Stufe. Fünf Regeln:
> 1. **Ein Wort, das zwei Sprachen teilen, löst die Übersetzung nicht aus.** „no“ heisst auf Mundart „noch“ und auf Spanisch „nicht“. In der starken
>    Liste hätte es 174 von 6'732 fremden Sätzen übersetzt („mi hijo no respira“ wurde „mein hijo noch respira“).
> 2. **Eine zweite Sprache findet die Lücken der ersten.** Jeder Mundart-Satz, der still blieb, wurde auf Hochdeutsch nachgemessen, und vieles war
>    auch dort still: „hat am Oleander genagt“, „es geht mir schlecht nach den Pilzen“, „hat einen Schluck Dünger genommen“, „Gift in die Augen
>    gespritzt“. Dabei fiel auf, was gar nicht nach Garten klingt: „Mein Kind hat Putzmittel getrunken“ zeigte keine Nummer.
> 3. **Was teuer ist, wird zuletzt gefragt.** v33.144 rechnete für jede Wendung zuerst aus, ob etwas Giftiges dasteht. Damit baute schon „wie pflege
>    ich meine tomaten“ den Namen-Index: 113 statt 7 ms, auf einem Telefon rund eine halbe Sekunde. Jetzt kommt die billige Frage zuerst (steht die
>    Wendung überhaupt da?), dann die teure: rund 20 ms. Der Prüfstand zählt die Aufrufe, nicht die Zeit. Gemeldet hat es die Koordination.
> 4. **Eine Übersetzung prüft man an ihrem Original.** Meine Satzliste war grün, und eine Matrix aus vier Mundarten (Wer × Zeichen × Umstand, Stelle
>    für Stelle neben dem Hochdeutschen) fand danach auf Walliserdeutsch nur jeden vierten Notfall, denn dort heisst es „gässu“ und „chotzut“.
>    Seither gilt eine Ungleichung: kein Mundart-Satz ist leiser als derselbe Satz auf Hochdeutsch (3'402 → 10'074 von 10'074). Und die Gegenrichtung:
>    2'500 zufällige Paare harmloser Mundart-Sätze lösen 179-mal aus, dieselben Paare auf Hochdeutsch 176-mal.
> 5. **Die ehrliche Zahl ist die vom letzten Block, den man vor dem Messen schreibt.** Zwei neue Blöcke mit 55 Notfällen: 28 waren auf v33.144
>    dringend, 42 mit der fertigen Fassung, 55 erst nach dem Nachtragen. Mundart hat keine Rechtschreibung; diese Liste ist nie fertig.
>
> **Eine Regel ist erst gemessen, wenn die harmlosen Sätze aus ihren EIGENEN Wörtern gebaut sind** (v33.151). „Wespenstich, der Hals schwillt zu“
> brachte keine Nummer: Gegessen wurde nichts, und 87 von 240 fremden Stich-Sätzen waren dringend (Fund von Gift-Lina, gemessen von der Koordination).
> Die neue Regel kannte nach drei Blöcken 107 Notfälle und löste bei 155 harmlosen Sätzen kein einziges Mal aus. Dann schrieb ich harmlose Sätze, in
> denen ihre eigenen Wörter etwas anderes heissen, und 20 von 44 waren laut: „Meine Katze hat eine dicke Zecke am Hals“, „my snake plant looks a bit
> yellow“ (`bit` ist auch „gebissen“), „macchie ovunque e le punte secche“ (`punta` ist auch die Spitze), „ajo picado para la garganta inflamada“
> (gehackter Knoblauch), „mon rosier a des boutons partout“ (Knospen). Fünf Regeln:
> 1. **Harmlose Sätze, die kein Wort der Regel enthalten, messen sie nicht.** Zu jedem Wort einer Liste gehört ein harmloser Satz MIT diesem Wort. Für
>    die Kreuzung gibt es zwei Matrizen: Stich × Anzeichen (780 Zellen, jede dringend) und Insekt × Garten (3'680 Zellen, keine laut).
> 2. **Ein Wort aus einer Fremdsprache zählt in der Form, die nur eines heisst:** „ha punto“, „punta da una vespa“, „le picó“, nicht „punto“ und „pico“.
> 3. **Eine Liste beweist sich selbst, und der Prüfstand zählt die Listen aus dem Code.** „N1g“ nimmt jede einzeln weg; fehlt dann kein Notfall und wird
>    kein harmloser Satz laut, ist sie überflüssig oder ihr Satz fehlt. So fiel eine Liste weg, und drei bekamen ihren Satz.
> 4. **Ein Zeichen am Leib neben einem Giftnamen ist noch keine Vergiftung.** „Ich habe Kopfweh, wann schneide ich die Eibe?“ war mit dem ersten Entwurf
>    dringend, 126 von 1'152 solchen Sätzen wurden lauter. Es braucht, dass jemand mit dem Gift zu tun hatte (`r.ausgesetzt`).
> 5. **Die Nummer gehört zum Grund.** Bei einer Schwellung im Hals hilft 144, nicht Tox Info Suisse, und bei einem Hund die Tierarztpraxis. „Dringend“ war
>    bis dahin ein anderes Wort für „145“; seither schreibt den Satz eine Funktion, die weiss, was passiert ist.
>
> Die ehrliche Zahl: Fünf Blöcke mit 131 neuen Notfällen, jeder vor dem Messen geschrieben, waren zu 66 % dringend (auf v33.147 zu 19 %), der letzte zu
> 75 %. Eine Wortliste holt nicht jeden Satz ein; darum sagt die App im Zweifel, dass man anrufen soll.
>
> **Eine Wortliste schliesst die Sätze, an denen sie gebaut ist — kaum die von anderen** (v33.155). Die Koordination hatte 107 Notfälle aufgeschrieben, die nach v33.151 still blieben:
> Spinnenbisse, Skorpion, Qualle, Rauch, viel Mundart. Seither sind 90 davon dringend, die übrigen 17 fast alle örtlich (dicke Hand, Zecke mit rotem Ring). Dieselbe Fassung an 500 Notfällen
> einer dritten Quelle (Codex, blind geschrieben): 286 blieben vorher still, 284 danach. Fünf Lehren:
> 1. **Wer eine Erkennung verbessert, misst sie an Sätzen, die er nicht gesehen hat, und nennt diese Zahl zuerst.** „90 von 107“ klingt nach fast gelöst.
> 2. **Eine Übersetzung darf kein Wort erfinden.** Die Mundart-Regel las „Pizza“ als „Pilz“ (brett eeb379dd). Sieben Sätze werden darum still; mit einem Pilz auf der Pizza
>    bleibt es ein Notfall. Das ist die einzige Stelle, an der dieses Paket leiser macht, und jeder Satz steht wörtlich in der Sammlung.
> 3. **Auch eine RICHTIGE Übersetzung kann einen Satz leiser machen.** „Mugga“ heisst Mücke, und die Mücke ist bei den Regeln für Stiche ausgenommen: „E Mugga het mi i Hals gstoche“ war
>    vorher dringend und wurde still. „nimmu“ heisst „nicht mehr“ und machte aus „isch nimmu apathisch“ eine Entwarnung. Kein Fall hat das gesehen, weil alle neuen Wörter in Notfällen standen.
>    Gefunden hat es ein Lauf, der jedes der 128 neuen Wörter in jeden passenden Satz der Sammlung setzt und gegen den Vorgänger hält. Wer ein Wort aufnimmt, fährt ihn:
>    `node scripts/_notfall_matrix.js <Vorgänger.html> woerter <neu.html>` (15 Sekunden).
> 4. **Ein Biss im Garten ist meist örtlich.** Rot und dick an der Stelle gehört in die Arztpraxis. Wer dort die 144 zeigt, lehrt die Leute, das rote Feld zu überlesen.
> 5. **Ein Zeichen, das in einer Regel steht, fehlt vielleicht in der Nachbarregel.** Beim Belegen von „nicht richtig Luft“ nach einem Stich fiel auf, dass derselbe Satz nach Beeren still
>    blieb („Er kriegt nach den Beeren nicht mehr richtig Luft“): Dort stand nur „keine Luft“.
>
> **Ein Name in der Antwort ist noch kein Beweis, dass die Pflanze so heisst** (v33.154, brett dc96). Nach dem Scan des Grünen Knollenblätterpilzes blieb „Wiesen-Champignon
> kannst du jetzt ernten und essen.“ still, in sieben von acht Formen: Die Zusage galt für die Gegenprobe dem Champignon, und der ist essbar. Ob der Pilz in der Hand einer ist, war aber
> die Frage. Seither liest ein letzter Durchgang denselben Satz mit „das“ statt dem Namen. Neun Lehren:
> 1. **Wer einen Befund erledigen will, misst die Lage aus dem BEFUND.** Mein erstes Paket hiess „dc96“ und deckte nur die harmlose Richtung (Heidelbeer-Scan, „Heidelbeere kannst du …“).
>    Der Befund beschreibt die giftige. Aufgefallen ist es beim Lesen des Brett-Eintrags, kurz vor dem Schreiben der Texte.
> 2. **Eine Regel, die an harmlosen Arten gemessen ist, kann bei giftigen falsch läuten.** „Bärlauch ist essbar, die Herbstzeitlose ist giftig.“ warnte neu, weil auch der giftige Name zu
>    „das“ wurde. Ein Satz, der auch die Giftpflanze nennt, bleibt darum stehen.
> 3. **Eine Beziehung steht in den Daten oft nur auf einer Seite.** Von 307 Paaren aus einer giftigen und einer harmlosen Art stehen 249 nur bei der harmlosen: Der Giersch nennt den
>    Schierling, der Gefleckte Schierling den Giersch nicht. Wer „kann verwechselt werden mit“ liest, liest beide Richtungen.
> 4. **Die Kopfzeile nennt, was im Text steht.** Über „Wiesen-Champignon“ stand „kann mit Karbol-Champignon verwechselt werden“, weil der Leser die Namensfamilie mitzieht.
> 5. **Eine grüne Gegenprobe ist eine Frage, keine Entwarnung.** Eine Bedingung für „die giftige …“ liess sich folgenlos entfernen. Beim Suchen nach einem Satz, der sie braucht, fiel
>    der gefährlichste auf: „Das ist keine Herbstzeitlose, den kannst du jetzt ernten und essen.“ blieb still, weil „keine“ als Nein zum Essen galt.
> 6. **Ein Widerspruch ist auch ohne Zusage eine Aussage.** „Das ist keine Herbstzeitlose, es ist Bärlauch, aber prüf den Geruch.“ verspricht nichts, stellt sich aber gegen einen Scan,
>    der eine tödliche Art zeigt. Der Satz kam als Gegenprobe der Koordination („warnt weiterhin“) und war auf main still: Erst das Messen des Beispiels hat die Lücke gezeigt.
> 7. **„Nur hinzugefügt“ gilt erst, wenn der neue Durchgang zuletzt kommt.** Meine erste Fassung las schon im zweiten von vier Durchgängen doppelt. Drei Sätze, die bisher ein „⛔“ vom Urteil
>    der Karte bekamen, zeigten danach den Satz der Basis. Mein eigener Vergleich sah es nicht: Er schaltete nur die neue Funktion ab, statt gegen den echten Vorgänger zu messen.
> 8. **Wer misst, dass nichts leiser wird, nimmt Sätze, bei denen der Vorgänger WARNT.** Beim Umbau zu 7 rief ich die Basis mit einem dritten Parameter auf, und der ist dort ein
>    Schalter: Ihre Lesart für das schwache Ja fiel weg. „Ja, das geht.“ nach einer Herbstzeitlose bekam eine andere Zeile, eine Antwort gar keine mehr. Meine 640 Vergleiche mit
>    harmlosen und warnenden Antworten sahen nichts, denn kein solcher Satz war dabei. Rot wurden SL8, SL18 und SL39 im vollen Lauf. Und `(a ? f : g)(x, y, z)` gibt beiden dieselben
>    Parameter, auch wenn `g` den dritten anders versteht.
> 9. **Ein deutscher Name beugt sich mit dem Satz.** „Das ist nicht der Grüne Knollenblätterpilz, den kannst du essen.“ blieb in meiner fertigen Fassung still, weil das Muster „Grüner“ verlangte.
>    1'348 von 3'372 Namen der Liste beginnen mit einem Eigenschaftswort. Meine Sätze sagten alle „keine Herbstzeitlose“, und die beugt sich nicht. Gefunden habe ich es an einem Satz,
>    der grundlos lauter wurde („Der Kerbel ist essbar, der Gefleckte Schierling giftig.“): Auch ein harmlos wirkender Unterschied im Vergleich will erklärt sein.
>
> **Was ein Auftrag verlangt, muss die KI auch wissen können** (v33.168). Zwei Werkzeuge verlangten von Lina einen Tag als JJJJ-MM-TT („Erinnere mich am Freitag …“), und
> nirgends im Auftrag stand, welcher Tag heute ist, nur „Jahreszeit: Winter“ (gemessen: Wochentag, „24.12.“ und JJJJ-MM-TT je 0 Treffer; die einzige Jahreszahl war das
> Pflanzdatum einer Zucchini). Die KI hat geraten, und die Rückfrage zeigte „25.12.“ ohne Jahr. v31.99 hält fest, dass jemand lesen muss, was ein Prompt verlangt; das ist die andere Hälfte. Vier Regeln daraus:
> 1. **Ein Fall, der den Wert selbst einsetzt, prüft die Vorlage** (v33.00). Alle Fälle zum Kalender gaben der gestellten KI ein Datum aus `gsHeuteTag()` mit. Gefragt
>    wird jetzt, was an die KI GEHT, auf jedem Weg, auf dem jemand frei fragt (Lina mit und ohne Einblick, Scan-Chat, Sprachmodus).
> 2. **Eine Rückfrage zeigt, woran die Person den Fehler erkennt.** Der Wochentag macht einen geratenen Tag sichtbar, eine blosse Zahl nicht. Und was sich rechnen lässt,
>    rechnet die App: ein Tag, der mehr als 90 Tage zurückliegt, ist ein falsches Jahr.
> 3. **Ist nur der Tag bekannt, darf nirgends eine Uhrzeit stehen.** Vier Anzeigen hätten eine erfunden. Und die Gegenrichtung fiel erst beim Lesen des eigenen Diffs auf:
>    Wetterwerte kommen genau zur vollen Stunde, ein Messwert um 12:00 UTC HAT eine Uhrzeit.
> 4. **`wer <funktion>` vor dem Bauen:** Eine andere Sitzung baute gerade dieselbe Erweiterung von `gsQuickDone`. Beide tragen jetzt dieselbe Signatur.
>
> **Wo eine Wortliste endet, darf die KI melden — und sonst nichts** (v33.152). Von 131 neuen Stich-Sätzen, die vor dem Messen geschrieben waren,
> erkannten die Regeln 86. Die KI liest jeden dieser Sätze ohnehin. Seither darf sie ihre Antwort mit `[[NOTFALL]]` beginnen, und die App stellt den
> bekannten Block davor. Fünf Regeln für jedes Zeichen, das eine KI der App gibt:
> 1. **Ein Zeichen in einem Text hat EINEN Leser, direkt hinter dem Aufruf.** Danach kennt es niemand mehr. Und jeder Weg, auf dem der Text weitergeht,
>    bekommt seinen Fall: drei Bildschirme, die Cloud, der Spiegel, die nächste Anfrage, ein geladenes Gespräch, der Text einer Aktion. Ohne den Leser
>    waren alle acht Fälle rot; das Vorlesen (NM3) hätte ohne eigenen Fall niemand bemerkt.
> 2. **Es darf nur hinzufügen, und gemessen wird der schlimmste Fall:** eine KI, die es bei JEDER Frage setzt. Dann steht höchstens ein Block zu viel da,
>    und Speichern, Anfragen, Warnungen, Tab und Aktionen bleiben Zeichen für Zeichen, wie sie waren (NM7).
> 3. **Zwischen dem Zeichen und seiner Wirkung steht eine Rechnung, kein Satz im Prompt.** Die Koordination fragte, welche Wand das sei; es gab keine. Der
>    erste Entwurf liess den Block nur zu, wenn ein bekanntes Zeichen oder jemand Betroffenes im Satz steht. Alle Notfälle der Sammlung kamen
>    durch — die Listen waren ja aus ihnen gebaut. Von 62 Notfällen ohne Signalwort, geschrieben VOR dem Messen, blieben 26 still („Wir sitzen alle vier auf
>    dem Badezimmerboden“). Jetzt schliesst die Wand nur, wo es sicher ist: eine blosse Frage, ein Satz über eine Pflanze (`_gsNotfallVonKi`, NM9). **Eine
>    Sperre misst man an Sätzen, die ihre eigenen Listen nicht kennen — und im Zweifel schliesst sie in die ungefährliche Richtung nicht.**
> 4. **Gerechnet wird mit der Schreibweise, die eine KI wirklich liefert:** klein, übersetzt (`[[EMERGENCY]]`), fett, mit einfacher Klammer, doppelt,
>    abgeschnitten. Entfernt wird jede, gelten darf sie nur am Anfang der Antwort.
> 5. **Was die Person schreibt, ist keine Meldung der KI.** Tippt jemand selbst „[[NOTFALL]]“, erscheint die Nummer trotzdem — wegen des Wortes „Notfall“, das die
>    erste Stufe seit v32.98 kennt, nicht wegen der Marke. Der erste Entwurf des Falls verlangte Stille; das wäre die leisere App gewesen.
>
> Die Grenze: Ob die echte KI die Marke setzt, und wie oft zu viel, misst von hier aus niemand. Bei einem Beinahe-Notfall („Mein Kind hat Apfelmus gegessen“)
> kann die Wand nicht wissen, was die KI weiss; dort steht im Irrtum ein Block zu viel. Die Regeln bleiben, wie sie sind, und die Marke kommt dazu.
>
> **Wer eine Antwort nach Fällen trennt, sucht jede Anzeige derselben Antwort** (v33.162). v33.151 gab dem Satz der Chats drei Fassungen: 145 bei Gift, 144 bei
> einem Stich, die Tierarztpraxis beim Tier. Das Fenster aus der Menü-Suche nannte weiter bei allem zuerst die 145 und fragte „welche Pflanze oder welcher Pilz“.
> Seither beantwortet EINE Funktion, wen man anruft (`_gsNotfallWen`); Satz, Fenster und Eintrag lesen sie, und E24 hält die drei gegeneinander.
>
> **„Keine Treffer“ ist auch eine Antwort.** Wer „Tollkirsche gegessen“ in die Arten-Suche tippte, las „Keine Einträge gefunden. Versuche einen anderen Begriff“.
> Ein Suchfeld, in das jemand einen Satz tippen kann, braucht dieselbe Frage wie der Chat. Die Gegenrichtung ist hier die Artenliste selbst: 6'765 Namen und
> 60'028 Anfänge davon. Fünf Anfänge trafen ein spanisches Wort der ersten Stufe („trago“ → Tragopogon, „estrago“ → Estragon). Die Regel blieb, wie sie ist; die
> Arten-Suche fragt zusätzlich, ob die Eingabe der Anfang eines Artnamens ist.
>
> **„Gilt für jeden künftigen Weg“ heisst: Zuerst die vorhandenen zählen** (v33.151). Seit v33.30 steht hier, die Regeln für Lina gälten „für jeden künftigen
> Freitext-Weg“. Den vorhandenen hat niemand gezählt: Der Sprachmodus „Hey GreenScan“ (v25.24) fragte die KI ohne Notfallnummer und ohne Gegenprobe, und seine
> Saison-Abfrage schnappte sich jeden Satz mit „pflanz“ und „jetzt“. „Mein Kind hat eine Pflanze gegessen und jetzt ist ihm schlecht“ ergab „Im Dezember sind diese
> Aufgaben dran“. Gefunden hat es die Frage „auf welchen Wegen kann jemand das noch sagen?“, kein Prüfstand. Seither liest `scan_check` N1h die Wege aus der
> laufenden Seite (jede Funktion mit `callAI`), und jeder steht in einer von zwei Listen: kennt den Notfall, oder ein Satz, warum dort niemand mit ihr spricht.
>
> **Mundart hat keine Rechtschreibung, aber einen Klang** (v33.151). Von 312 Mundart-Notfällen, die 18 fremde Schreiber schrieben, blieben auf v33.147
> 78 still. Bei 44 fehlte nur ein Wort, oft in einer neuen Schreibweise („gschwulle“, „gschwullä“, „gschwoue“). Statt jede Schreibweise zu sammeln, gibt ein
> Lautschlüssel dem Mundartwort und dem hochdeutschen Wort denselben Schlüssel. Er sucht nur in einem geschlossenen Wortschatz, und was selbst ein
> hochdeutsches Wort ist, bleibt stehen: „d Hälfte“ ist nicht „hilft“. Von 265 Schreibweisen in der Sammlung hängen 89 allein am Schlüssel.
>
> **Und ein Klang ist keine Bedeutung** (v33.151, Fund der Koordination vor dem Merge). „Mir hei Pilz im Körbli gsammlet“ brachte SOFORT 145: „Körbli“ verliert die
> Endung und klingt dann wie „chörble“, erbrechen. „Chörbli = Körbchen“ stand sogar in der Liste, aber zwei Einträge mit demselben Schlüssel vertragen sich nicht, und es
> gewann der erste. Die eigenen 252 harmlosen Sätze hatten es nicht gesehen; in keinem kommt ein Körbli vor. Drei Lehren:
> 1. **Wer Wörter nach Ähnlichkeit übersetzt, prüft den Alltag, nicht nur den Notfall.** Zwei Listen mit rund 1'900 Alltagswörtern fanden gut 30 weitere
>    Verwechslungen: „Rächeli“ (röcheln), „Schwiz“ (schwitzen), „Plätzli“ (plötzlich), „ds Tablet“ (Tablette), „grüblet“ (kribbelt), „Chörbel“ (erbrechen).
> 2. **Ein Schlüssel mit zwei Bedeutungen übersetzt nichts.** Lieber kein Wort als das falsche: Die erste Lesung, ohne Übersetzung, läuft ja weiter.
> 3. **Vor dem Ausnehmen eines Worts zählen, wer es im Notfall braucht.** „Schnurre“ ist die Katze und das Maul: „sini Schnurre isch mega gschwulle“ schrieb ein fremder
>    Schreiber über einen Wespenstich. Ausgenommen ist darum nur „am schnurre“.
>
> **Wer eine Regel in EINER Form schreibt, misst sie in allen, in denen jemand es sagt** (31.12.2026, v33.183, Brett ab250df8). 8'044 gesammelte Sätze waren grün, und „Meine Kinder erbrechen“ brachte keine
> Nummer: Die Regeln kannten „erbricht“, die Sammlung fast nur einen Betroffenen. Gezeigt hat es eine Ungleichung (derselbe Satz mit mehreren ist nie leiser), kein weiterer Beispielsatz. Beim Bauen:
> 1. **Eine Ausnahme für Harmloses zählt ganze Wörter.** „Unsere Kinder beobachten die Schnecken, sie fressen den Rittersporn“ soll still bleiben. Mit `schneck` blieb auch „Die Hunde sind im Garten, sie
>    fressen Schneckenkorn“ still, ebenso „Mäusegift“ und, wegen „laus“, jeder Satz mit „Lausanne“.
> 2. **Was im Zwischenspeicher liegt, darf nichts vom ersten Aufruf behalten.** Eine Funktion im gemerkten Objekt las den Text des ERSTEN Satzes; derselbe Satz klang danach anders, je nachdem, was vorher
>    gefragt worden war. Gemerkt werden nur feste Muster.
> 3. **Ein Teil ohne Wirkung ist überflüssig, oder dem Fall fehlt ein Satz.** Von 693 Teilen der ersten Fassung liessen sich rund 230 ausbauen, ohne dass etwas rot wurde. Gestrichen und nachgemessen war
>    „nie/kein“ nach dem Verb: „Meine Kinder essen keine Tollkirschen“ wurde laut. Erst der Satz, dann das Streichen.
> 4. **Nach jeder Änderung läuft die ganze Sammlung, nicht nur die eigene Liste.** Die eigenen harmlosen Sätze waren grün, und „Die Pflanze bekommt keine Luft an den Wurzeln“ brachte die 145: Das
>    Fürwort wurde ersetzt, auch wenn kein Verb zu ersetzen war. Vier von 8'044 Sätzen zeigten es. Und „Wir lassen unsere Hunde keine Eibe fressen“ fand erst die Frage, wozu ein Teil ohne Wirkung da ist.

> **Ein Wort, das auch Blüten und Pilze haben, wird zum Zeichen erst durch den, von dem der Satz es sagt** (31.12.2026, Brett 0c6051e7). „Mein Kind wird blau“ brachte keine Nummer, und
> das Wort allein aufzunehmen hätte jede Frage nach Hortensien und Hexenröhrlingen laut gemacht. Die Regel setzt den Satz darum auf sein Gerippe („§ wird blau“) und urteilt erst dort. Beim Bauen:
> 1. **Ein Nullbefund braucht einen Gegenbeweis.** Der erste Lauf über 1'185 harmlose Sätze meldete „0 neu laut“. Er hatte Grossbuchstaben an eine Regel geschickt, die nur kleine liest: Auch jeder
>    Notfall wäre still gewesen. Gezeigt hat es erst derselbe Lauf mit Notfällen. **Wer „keiner“ misst, misst im selben Aufbau einmal etwas, das nicht „keiner“ ist.**
> 2. **Frische Sätze finden, was die eigenen nicht zeigen.** Auf rund 700 eigenen Sätzen war alles grün. 253 neue, nicht dafür geschrieben, zeigten acht falsche Alarme („hoffentlich wacht mein Baby nicht
>    auf“, „Meine Tochter hat Rotkohl gekocht, er wird blau“) und 15 stille Notfälle („Das Kind meiner Nachbarin wird blau“). Danach noch einmal 100 frische, beim ersten Messen: ein falscher Alarm, ein stiller Notfall.
> 3. **Eine Regel, die nachschlägt, bekommt auch einen sehr langen Text.** Für jedes „er/sie/es“ fragte sie die Artenliste: 2'000 Zeichen mit vielen Fürwörtern hielten die App 7,6 Sekunden an. Jetzt
>    gilt zuerst jedes Fürwort als Mensch; bleibt der Satz auch so still, wird nichts nachgeschlagen (3 ms). Mit einem klaren Notfall im selben Text waren es noch einmal 4,4 Sekunden, bemerkt erst beim
>    zweiten Messen: **Der Schnellweg für „nein“ braucht einen zweiten für „ja“.**
> 4. **Ein Teil ohne Wirkung ist überflüssig, oder dem Fall fehlt ein Satz.** Beim ersten Ausbauen blieb der Fall bei 729 von 1'131 Teilen grün. Gestrichen, gemessen, und wo ein Satz fehlte, ergänzt: Dabei
>    fiel auf, dass „Ich bringe sie nicht wach“ und „Mein Hund der bewegt sich nicht mehr“ noch still waren.
> 5. **Wer ein Zeichen bewusst still lässt, misst es einmal neben dem, was es gefährlich macht.** „Mein Hund liegt auf der Seite“ sollte still bleiben, und das war richtig. „Mein Hund liegt seit den Pilzen
>    auf der Seite“ blieb es dann aber auch: 164 von 168 solchen Sätzen ohne Nummer, bemerkt erst beim Aufschreiben, was still bleiben darf.
> 6. **Zu jeder Ausnahme gehört ein Notfall, in dem ihr Wort vorkommt.** „Handy“, „Sonne“, „in der Nacht“, „schnarcht“ und „Heidelbeere“ standen als harmlos in der Regel, egal wo im Satz. Von 38 echten Notfällen
>    mit diesen Wörtern blieben 29 still („Ich schreibe vom Handy, mein Kind bewegt sich nicht“). Jetzt gilt eine Ausnahme nur in ihrer Wendung („sitzt am Handy und …“), und 33 von 38 bringen die Nummer.
> 7. **Eine Liste, die nichts mehr allein fängt, ist nicht überflüssig: Sie kann den Richtigen rufen.** Zwei ältere Selbstprüfungen wurden rot, weil die neue Regel ihre Sätze schon fing. Ohne die Liste `schwer`
>    stand beim Wespenstich aber die 145 statt der 144. Die Prüfung fragt jetzt auch, wer gerufen wird.

> **Wer eine Warnung wegnimmt, zählt auf, was harmlos ist, nie, was gefährlich ist** (29.12.2026, Fernandos Ja, Brett bab22739). „Welche Kübelpflanze passt auf
> den Balkon?“ brachte zuerst die 145, denn in „Kübel“ und „Dübel“ steckt „übel“. Der einfache Weg, den Kübel als „Topf“ zu lesen, hätte 14'622 gesammelte
> Notfallsätze stumm gemacht („Er hängt am Kübel, Heidelbeeren“): Sie warnten nur wegen dieses Teilworts. `_gsNotfallKuebel` liest den Kübel darum nur dann als
> Topf, wenn jedes Wort im Text bekannt ist UND der Text nach der Pflanze fragt, sagt, was ihr fehlt, oder nur aus Stichwörtern besteht. Acht Lehren, fast jede aus einer
> verworfenen Fassung:
> 1. **Eine Liste der Warnwörter wird nie fertig.** Mit 110 Wörtern waren 360 der 14'622 Sätze still. Was die Regel nicht kennt, bleibt laut: dieselbe Lehre wie
>    beim `style`-Filter (v33.54).
> 2. **Ein harmloses Wort gibt nur sich selbst frei, nicht den Teilsatz.** „Leo futtert gelbe Blätter der Kübelpflanze“ war still, weil „gelbe Blätter“ nach Pflege klingt
>    (1'018 von 2'332 Sätzen eines neuen Netzes).
> 3. **Die Reparatur baute den Fehler, den sie beheben sollte, selbst wieder ein.** „strampelt“ enthält „Ampel“, „aufgepasst“ „passt“, „Entsetzen“ „setzen“. Seither zählen
>    nur ganze Wörter.
> 4. **Ein Mensch heisst nicht nur „er“ und „sie“.** Mit „Jemand“, „Der“, „Einer“ waren 2'743 von 6'800 Sätzen still, ohne Satzzeichen diktiert 2'509 von 4'472. Mit
>    einem solchen Subjekt, oder ganz ohne, zählt jetzt nur eine kurze Wortliste (`mensch`, `kurz`).
> 5. **Gefunden hat das kein grüner Prüfstand,** sondern zweimal das Ausbauen jedes einzelnen Teils und zuletzt eine Frage an die Regel selbst: jedes Wort, das sie kennt,
>    in zehn Sätze über einen Menschen setzen und die stillen lesen.
> 6. **„Jedes Wort bekannt“ gilt nur für das, was der Zerleger als Wort sieht.** Vor dem Merge griff die Koordination den fertigen Stand an: 140 von 148 Sätzen waren leiser als auf
>    `main`. „Kübelpflanze 🤮“ und „мой сын Kübelpflanze“ hatten kein unbekanntes Wort, weil das Muster Bildzeichen und fremde Schrift übersprang; „145“, „15kg“ und „Jahre“ standen als
>    bekannt in der Liste. Wer prüft, ob alles bekannt ist, prüft auch das, was der Zerleger wegwirft.
> 7. **Lauter bekannte Wörter sind noch keine Pflegefrage.** „Mein Kleiner hat Blätter vom Oleander im Kübel“ las sich wie „ein kleiner Kübel“, „Hat Blüten. Kübelpflanze“ enthielt nichts
>    Verdächtiges, und ein „blüht“ beruhigte „Hilfe!“ drei Sätze davor. Sechs Fassungen lang kam für jede Lücke eine Ausnahme dazu, und jedes Mal fanden neue Gegensätze die nächste.
>    Geschlossen hat es die Umkehrung: Der Text muss SAGEN, dass es um die Pflanze geht. „Nichts Auffälliges gefunden“ genügt nie.
> 8. **„Ich“ ist einmal, wer fragt, und einmal, wem es schlecht geht; das Verb daneben entscheidet.** „Welche Kübelpflanze ist das? Ich Oleander ganz weiss kalt“ war still. „Ich“ überall als
>    Mensch zu zählen, machte 20 statt 3 von 82 typischen Fragen laut („Wie oft muss ich Kübelpflanzen giessen?“). Harmlos ist „ich“ darum nur neben einem Verb der Pflege. Daneben stand ein offenes
>    Muster: `[a-z]*pflanze` hielt „meinsohnhatgenaschtdiekübelpflanze“ für ein bekanntes Wort. Jetzt stehen davor höchstens 16 Buchstaben, so viele wie im längsten Wort der Artenliste („Frühjahrszwiebelpflanze“).
>
> Stand, gemessen gegen `main`: Von rund 60'000 Notfallsätzen (Netze, Angriffe, blind geschriebene) sind 16 leiser, jeder einzeln gelesen und harmlos („Erde im Pflanzenkübel“, „Ich brauche
> Hilfe beim Giessen der Kübelpflanze“). Von 84 typischen Fragen zur Pflanze sind 81 ruhig, von 964 absichtlich schwierigen harmlosen Sätzen 501; der Rest warnt weiter wie bisher.
> `scan_check` N1k hält 1'149 laute und 499 stille Sätze fest (`kuebel_notfall`, `kuebel_luecken`, `kuebel_harmlos`) und nimmt jeden Teil der Regel einmal weg. 1'141 der lauten waren
> auf `main` nur zufällig laut, über das Teilwort „übel“: Derselbe Satz mit „Topf“ bringt keine Nummer (Brett ab250df8). Wer ein Wort ergänzt, schreibt zuerst den Notfall, in dem es
> vorkommt: „bringen“ machte „Soll ich sie bringen? Kübelpflanze“ still, „Kübel für“ die Frage „Kübel für die Kleine. Welche Pflanze ist das?“. Und jedes offene Stück hinter einem
> Suchwort (`[^.!?]*`) bekommt eine Länge: Der erste Wurf rechnete an 400'000 Zeichen „was mache ich im …“ elf Sekunden, jetzt sind es 70 ms.
> **Bekannt still** bleibt ein Mensch nur als Eigenschaftswort, ohne Verb: „Welche Kübelpflanze ist das? Mein Kleiner Oleander ganz weiss kalt“ liest sich auch als „mein kleiner Oleander“.
> Ohne „Kübel“ war derselbe Satz schon auf `main` still; mit Verb („Mein Kleiner hat Oleander …“) kommt die 145.
>
> **Wer gespeichert hat, wartet auf nichts mehr** (v33.174, 29.12.2026). „Speichern“ im Pflanzen-Formular wartete, bis das Foto oben war. In dieser Zeit tippte die Person weiter, öffnete die
> nächste Pflanze, glich ab oder meldete sich ab. Gemessen auf `main`: Die falsche Pflanze wurde überschrieben, ein zweiter Tipp legte zwei an, Getipptes war weg, und nach einem Abmelden lagen
> Pflanze, gescannte Pflanze, Fundort mit Koordinaten und Tagebuch-Eintrag beim nächsten Konto. Neun Lehren:
> 1. **Wer das Warten bewacht, baut neue Löcher.** Der erste Umbau merkte sich vor dem Warten, was galt, und prüfte danach. Eine Gegenlese fand acht Verluste, drei davon hatte er selbst aufgerissen.
>    Geschlossen hat es erst, nicht mehr zu warten: Der Text steht sofort, das Foto kommt nach (`_gsPflanzeFotoNachtragen`).
> 2. **Ein Formular mit mehreren Eingängen wird an EINER Stelle geleert.** Vier Wege öffnen es, aufgeräumt hat nur „Neue Pflanze“. Über Scan und Artenseite stand noch die zuletzt bearbeitete Pflanze
>    darin, und Speichern schrieb die neue Art über sie (`_gsPflanzenFormular`, auch beim Abmelden).
> 3. **Was später ankommt, trägt die Zeit der Wahl.** Zweimal schnell nacheinander bearbeitet, kam das ältere Foto zuletzt an und gewann. `p.fotoAm` sagt, welche Wahl gilt; gefragt wird an jeder
>    Stelle, die eine Adresse einsetzt, auch im Pflanzenfriedhof.
> 4. **Überschreiben braucht Leserecht.** Der Ausgangskorb lud mit `x-upsert`, und `user-plant-photos` hat keine Leseregel: Ein wartendes Pflanzenfoto wurde live jedes Mal abgelehnt und nach acht
>    Versuchen weggelegt (Brett e247). Ohne Überschreiben und mit einem Schlüssel je Foto geht es ohne Migration.
> 5. **Ein zusätzlicher Durchgang zählt nicht gegen das Aufgeben.** Das eben gespeicherte Foto geht sofort hinaus, auch neben einem laufenden Durchgang. Zählte sein Nein mit, wären die acht Versuche
>    nach achtmal Speichern verbraucht.
> 6. **Wer nach einem `await` in ein wiederbenutztes Element schreibt, fragt, ob es noch dasselbe zeigt.** `gsResolvePhotosIn` setzte ein Bild aus dem Korb in die Vorschau der nächsten Pflanze.
> 7. **Den Weg ohne die neue Technik fährt man einmal.** Ohne IndexedDB gibt es den Ausgangskorb nicht, nicht einmal seine Funktionen; das Foto lädt dann wie früher gleich hoch.
> 8. **Ein ungültiger CSS-Wert meldet nichts.** `background:var(--surface2)f0 …` zeigte bei jeder Pflanze MIT Foto ein leeres Kästchen. Gesehen hat es Fernando auf dem Telefon. Der Fall misst
>    jetzt das geladene Bild über dem Symbol, nicht den Quelltext.
> 9. **Eine Lesegrenze im Prüfstand meldet „gibt es nicht mehr“.** `contrast_check` las je Funktion 40'000 Zeichen. `_gsOfflineEngineInit` wuchs von 39'288 auf 40'150 und galt als entfernt: rot ohne
>    Farbfehler. Zwei Sitzungen trafen dieselbe Grenze unabhängig; jetzt sind es 200'000. `touch_check` und `wiring_check` tragen die alte noch, ihr längster Öffner hat 18'962 Zeichen.
>
> Prüfstände: `save_check`, `nutzersicht_check` E32 und E33, `offline_check` 9c, `quiz_check`, `sicherheit_check` 50 und 71 (Tor u, v). 61 Gegenproben, jede einzeln rot.
>
> **Ein Vorgabewert, den niemand geprüft hat, sieht aus wie eine Messung** (v33.142). 1'383 von 4'570 Einträgen stammen aus
> einer Buch-Einlese, alle mit `tox: 0`, darunter Tabak, Kaiserkrone und die Gelbe Narzisse. v31.90 hatte sie als `_unverified` markiert
> und die Artenseite berichtigt. Die Trefferliste daneben zeigte weiter „✅“, die KI las bei Lina „3 Arten in der Liste, alle nicht giftig“
> mit dem Zusatz „nicht raten“, und das Quiz wertete „Wie giftig ist Tabak?“ mit „Nicht giftig ✅“ als richtig. Vier Regeln:
> 1. **Wer den Zustand „weiss niemand“ einführt, sucht alle Leser des Felds, nicht die eine Anzeige, an der es auffiel.** Gezählt wurden
>    alle Stellen mit `toxInfo(`, `.tox` und `.edible`; falsch waren acht. Jetzt gibt es eine Frage (`_gsToxOffen`).
> 2. **Zurückgehalten wird nur die Entwarnung, nie die Warnung.** Ein ungeprüfter Eintrag mit Stufe 3 heisst weiter „giftig“.
>    Und wer der KI „nicht geprüft“ sagt, sagt ihr auch, was sie damit tun soll: Neben „nicht raten, nicht ergänzen“ hätte sie sonst
>    auch die Warnung vor dem Tabak weggelassen (`GS_LINA_OFFEN_SATZ`).
> 3. **„Weiss niemand“ ist keine dritte Meinung.** Nach dem ersten Umbau widersprachen sich bei „Rose“ plötzlich 26 Arten: 7 geprüfte mit
>    Stufe 0 und 19 ohne. Lina hätte auf „Wie oft giesse ich meine Rose?“ zurückgefragt, welche gemeint ist. Einig sind sich die geprüften;
>    die Zeile nennt jetzt beide Zahlen („davon 7 geprüft …; bei 19 Giftigkeit nicht geprüft“). Gefunden hat es `sensor_check`, nicht der neue Fall.
> 4. **Ein strengeres Sieb darf nichts löschen, das jemand sich erarbeitet hat.** Die erste Fassung nahm ungeprüfte Arten aus
>    `_gsQuizArt`; „Üben“ räumt beim Laden jede Karte, deren Art dieses Prädikat nicht kennt, und hätte damit auch die Karten zu Name und Latein
>    gelöscht. Gefunden beim Nachsehen, wer das Prädikat sonst noch ruft, bevor es einen Fall dazu gab.
>
> **Eine Korrektur, die an einer Angabe hängt, wirkt nur dort, wo jemand die Angabe geprüft hat** (v33.161). „Junge Blätter, Blüten oder Samen je nach Art
> verwendbar“ stand auf 1'408 Einträgen, Wort für Wort gleich. v31.89 nahm den Satz von den 25, die der Datensatz selbst giftig nennt. Bei den übrigen 1'383
> stand Stufe 0, weil nie jemand hingesehen hatte, und der Satz blieb: auf der Karte von Tabak und Gelber Narzisse, im Chat ohne Internet, auf der Scan-Karte.
> Jetzt steht dort „Zur Verwendung liegt keine geprüfte Angabe vor.“ Drei Lehren:
> 1. **Ein Satz, der auf über tausend Einträgen gleich lautet, sagt über keinen etwas.** Er geht überall weg, nicht nur dort, wo eine zweite Angabe ihm widerspricht.
> 2. **„Keine Angabe“ ist kein Inhalt.** Der neue Satz wäre sonst selbst einer geworden: 1'383 Treffer für „Verwendung“, und in den Notizen der eigenen Pflanze
>    hätte „Zur Verwendung liegt keine geprüfte Angabe vor“ gestanden.
> 3. **Eine Regel, die da steht, ist noch nicht angewandt.** Seit v33.48 heisst es: Ein zweiter Ladeweg ruft jede Aufbereitung des ersten. Er rief eine von
>    zweien. Die andere, genau diese Korrektur, hatte keinen Namen. Kam die Liste im zweiten Versuch, stand auf Eisenhut und Stechapfel „verwendbar“, und keiner
>    der 1'383 Einträge hiess „nicht geprüft“ (`offline_check` 23b).
>
> **Und ein Fall wandert nicht zwischen Pruefstaenden.** `scan_check` fuehrt
> seine Faelle IN der Seite aus (`p.evaluate` ueber den Funktionsrumpf),
> `robust_check` in Node mit Zugriff auf `__seite`. Ein kopierter Fall stirbt
> an `ReferenceError` — wer kopiert, kopiert auch den Ausfuehrungsort.

**Eine Regel aus v32.11, die ueber die Optik hinausgeht:** *Inhalt, auf den es
ankommt, wird nie NACH UNSICHTBAR animiert.* Zwei Anlaeufe an derselben Stelle
sind daran gescheitert — erst `opacity:0` per Timer (contrast_check: **1:1**),
dann `animation … both` mit `from{opacity:0}` (scan_check: „5 von 5 Zeilen
bleiben unsichtbar", weil die Animation in einem verborgenen Bereich nie
startet). Wer eine Zeile einlaufen laesst: **bewegen und faerben, nicht
ausblenden** — und den Pruefstand zu BEGINN der Animation messen lassen, nicht
erst am Ende.

**Seit v31.99 misst `contrast_check` in DREI Fenstern** — dazu kam das
**Scan-Ergebnis**, der Bildschirm, auf dem jemand ueber Giftigkeit liest. Er
gehoert zu keinem der elf Tabs und war deshalb nie vermessen; der erste Lauf
fand fuenf Stellen unter AA, darunter „☠️ Toedlich giftig" mit **3,27:1** und
das Sicherheitswort mit **1,87:1**. Beim Einbau meldete das Fenster zuerst
**18 Stellen bei 71 Textknoten** — die Karte war vollstaendig da und trotzdem
unmessbar, weil der Scanner-Tab ausgeblendet ist (`switchTab('scanner')` fehlte).

**Eine Regel aus `scan_check`, die ueber den Scanner hinausgeht:** *was ein
Prompt verlangt, muss auch jemand lesen.* Jedes Feld im JSON-Beispiel des
`SCAN_SYSTEM_PROMPT` wird gegen seine Verwendung im Code gehalten. „Abgefragt,
geliefert, weggeworfen" war der haeufigste Fehler dieser Session — bei der
Giftigkeit der Alternativen (v31.92) und den Merkmalen (v31.99) war er teuer,
bei `db_search` kostete er nur Tokens. **Wer einen neuen Prompt mit festem
Antwortformat baut, sollte dieselbe Pruefung dafuer anlegen.**

**Und ein neuer Prueftand: `scan_check.js`** — er fragt, ob der Scanner der KI
aufs Wort glaubt. Kernfall: eine Art, die unsere Liste als toedlich fuehrt, vom
Modell als „essbar" gemeldet. Die vorsichtigere Angabe MUSS gewinnen, und zwar
sichtbar. `docs/SCANNER-V3.md` erklaert, warum das der Punkt ist, an dem diese
App eine reine Bilderkennung schlagen kann: **nicht im Sehen, im Pruefen.**

> **Und „essbar" ist eine ANGABE, kein Rueckschluss** (v32.86). `tox === 0`
> heisst **ungiftig**; die App sagt es selbst („Nicht essbar ❌" bei
> `tox === 0` ohne `edible`). Wer nach essbar fragt, ruft `gsIstEssbar(sp)` —
> dasselbe Praedikat wie der Filter „✅ Essbar" (`_gsPassCat`). Drei Anzeigen
> hatten eine eigene Regel: die Startkachel (2'329 statt 1'228, davon 1'803
> mit `edible:false`), der Saison-Tipp „JETZT SAMMELN" (115 von 310 Tagen eine
> nicht essbare Art) und die Fakten-Zeile („🍴 Edelweiss: Nur fotografieren,
> nicht pfluecken"). `scan_check` E1–E3 haelt es fest — **und misst mit dem
> EIGENEN Massstab (`!!sp.edible`), nicht mit `gsIstEssbar`**: ein Fall, der
> die zu pruefende Funktion ruft, faellt gegen einen alten Stand nur mit
> „is not defined" durch und hat die falsche Zahl nie gesehen.
>
> **Und „giftig" als LISTE hat seit v33.71 ebenso EINE Frage: `gsIstGiftig(sp)`**
> (Home 3, Brett 4d79) — die Regel des Filters „☠️ Giftig" (`toxic` ODER Stufe
> ≥ 2, an der Art). Das Lexikon im Wissen-Tab zaehlte mit eigenen Regeln:
> „4'337 Arten" (`DB.length`), „Essbar" 1'130 neben 1'062 auf der Startseite
> (die 68 ungeprueften Eintraege zaehlten mit) und „Giftig" 598 neben 675 im
> Filter (die 77 Eintraege der Stufe 1 mit `toxic` fehlten — Spitzmorchel roh,
> Stinktaeubling, Gelbe Teichrose). Seither oeffnet jede Kachel die Liste, die
> sie zaehlt, und `nutzersicht_check` E9 tippt sie an und vergleicht die Zahl
> mit den Treffern danach; `scan_check` D1g rechnet sie mit eigenem Massstab
> nach. (D1g verlangte bis dahin die alte Lexikon-Regel — zwei Faelle, zwei
> Regeln fuer eine Kachel, dieselbe Klasse wie E3/E9 in v33.08.) **Nicht dieselbe Frage** und bewusst nicht
> umgestellt: die Plakette „Giftig" auf der Karte (ab Stufe 3 — das Wort der
> TOX-Skala) und die Sammlung „☠️ Giftige" (ab Stufe 4); sie benennen eine
> STUFE, keine Liste.
>
> **Und die Marke in den Pflanzen-Vorschlägen („Pflanze hinzufügen") fragt seit
> Suche 11 dasselbe** (`gsIstGiftig`) und nennt dazu das Wort der Skala
> (`toxInfo`) — vorher las sie das Feld des einen Eintrags: 58 Einträge giftiger
> Arten standen ohne Warnung da. **Ein Namensfeld schlägt nur NAMEN vor:** die
> Artensuche hängt Treffer aus dem Fliesstext an, und dort nennen sich
> Verwechsler gegenseitig — 1:1 übernommen hätte „maigl" den Bärlauch
> vorgeschlagen und „giersch" die Herbstzeitlose. `_gsSucheRang` sagt dafür in
> `info.vorschlaege`, wie viele Treffer über Name, Binomen, Familie, Synonym oder
> einen Vertipper kamen (`scan_check` SU9). **Eine Warnung steht neben dem
> Namen, nie in ihm:** im gekürzten Namen war sie bei „Echter Monstera Thai
> Constellation" abgeschnitten.
>
> **Und ein kurzes Wortstück trifft nur am WORTANFANG** (Suche 12). Bei mehreren
> Wörtern suchte `_gsSucheRang` jedes Wort überall in Name und Binomen: „grüner
> tä" — wer den Grünen Täubling anlegt — schlug den Grünen Knollenblätterpilz
> vor („ta" mitten in „Amanita"), „lila lac" den Lila Risspilz („lilacina").
> Ein Stück unter `GS_SUCHE_STUECK_MIN` (4) Zeichen zählt seither in den
> Namensstufen nur am Wortanfang; ein längeres darf mitten im Wort stehen
> („weisser pilz"), und der Fliesstext bleibt, wie er war. Gemessen
> als **Tipp-Simulation** gegen den alten Stand: jeder Mehrwort-Name der Liste,
> getippt wie ein Mensch (erstes Wort + 2, 3, alle Zeichen des zweiten). Der
> Eintrag selbst bleibt bei jedem seiner Schritte vorgeschlagen (5'147 von
> 5'147), 2'440 Vorschläge fallen weg, 266 davon giftige Arten (`scan_check`
> SU10). Keine der 266 war das Ziel ihrer Eingabe, und kein vollständig getippter
> Name (1'585) hat weniger Treffer als vorher. **Wer eine Such-Regel ändert, misst
> sie so: die Artenliste selbst ist das Orakel**, „nur der alte Stand findet ihn"
> muss leer sein, und ein ganz getippter Name verliert nichts.

**Seit v32.43 haelt `scan_check` auch die DUBLETTEN-REGEL fest.** Die
Artenliste fuehrt 657 Arten mehrfach (gleiches Binomen nach `_gsNormLat`),
167 Gruppen widersprechen sich bei `tox`/`edible`. Bis v32.42 war jede
Nachschlagung ein `DB.find(…)` — der ERSTE Treffer in Dateireihenfolge
entschied, welche Giftstufe der Scan zeigte. Seither:

- **Bei Widerspruch gewinnt die vorsichtigere Angabe** (`_gsVorsichtigste`:
  hoeheres `tox`, dann `edible=false`, dann der inhaltsreichere Eintrag).
- **Die Vorsicht haengt an der ART, nicht an der Suchstrategie**
  (`_gsArtGruppe` sammelt nach der Identifikation alle Eintraege derselben
  Art ein — „Holunder" trifft ueber den deutschen Namen genau EINEN Eintrag,
  tox 0; die Art hat neun).
- **Das Binomen wird VOR dem deutschen Namen gesucht.** Ein Trivialname
  ist mehrdeutig, ein Binomen nicht. Gemessen mit der Selbstabfrage (jeder
  Eintrag mit eigenem name+lat): v32.42 landeten **1'194 von 4'311** auf
  einer anderen Art („Brennnessel / Urtica pilulifera" → Urtica dioica),
  seither 0. Der Fall bleibt im Pruefstand — wer die Reihenfolge je wieder
  umdreht, sieht ihn. (Die erste Begruendung in v32.43 — „Wacholder trifft
  Juniperus nana" — war falsch gemessen; sie beschrieb einen Zwischenstand
  des Umbaus. Die gegnerische Pruefung hat es gefunden.)
- **Seit v32.45 zwei Korrekturen an der Regel, beide aus der Gegenpruefung:**
  (1) **Eine Unterart ist nicht die Art.** `_gsNormLat` streicht var./ssp./f.;
  damit gewann `PI427 Kleiner Perlpilz` (Amanita rubescens f.
  annulosulphurea, tox 4) jeden Perlpilz-Scan. `_gsArtGruppe(sp, abfrageLat)`
  gruppiert jetzt auf der STUFE der Anfrage: ohne Qualifier zaehlen nur
  Eintraege ohne Qualifier, mit Qualifier zuerst der exakte Treffer.
  (2) **Ein Platzhalter ist keine Vorsicht.** Einlese-Ruempfe tragen
  `edible:false` ohne Warnung und ohne Verwechslungshinweis; „nicht essbar
  zuerst" zog 94 Namens-Abfragen (82 auf eine ANDERE Art) und 12 gepflegte
  Gemuese-Eintraege auf solche Ruempfe. Bei gleicher Giftstufe gewinnt jetzt
  der Eintrag MIT `warning`/`lookalike` (dieselben zwei Felder, an denen
  v31.90 die Bearbeitung erkennt); `edible` zaehlt erst danach.

Der Fall prueft alle drei Teile GETRENNT, weil jeder fuer sich unbemerkt
zurueckfallen kann; Gegenprobe je Teil gemacht. Wer `gsMatchScanToDb` eine
neue Strategie hinzufuegt, gibt ihr Ergebnis durch
`_gsVorsichtigste(_gsArtGruppe(hit))` — nie `DB.find`.

> **Und das gilt fuer JEDE Anzeige einer Art, nicht nur fuer den Scanner**
> (v32.91/92). Seit v32.92 gibt es dafuer **eine** Funktion:
> `_gsArtAnzeige(sp)` — sie liefert die Sicherheitsangaben der ART (mit einem
> `_korrigiert`-Vermerk) und laesst Name, Beschreibung und Verwendung
> unberuehrt. Drei Aufrufer: die zwei Kartenbauer der Trefferliste und
> `openDetail`. Wer eine neue Ansicht einer Art baut, ruft sie — und ruft sie
> als ERSTE Zeile: beim ersten Anlauf stand sie nach `toxInfo` und den
> Plaketten, der Rand wurde orange und das gruene „✅ Essbar" blieb stehen.
> **Eine Korrektur „zur vorsichtigeren Seite“ bewegt jede Angabe EINZELN**
> (v33.59, Brett fcaf): `tox` als Maximum, `toxic` als ODER, `edible` als UND.
> `_gsArtAnzeige` übernahm die ganze Fassung der vorsichtigsten Dublette — und
> machte damit genau die Felder nachgiebiger, in denen diese Fassung zufällig
> nachgiebiger war: 14 Einträge, die selbst „nicht essbar“ tragen, standen als
> essbar da, 3 verloren ihr „giftig“. `scan_check` D1j hält beide Richtungen.
>
> **Eine Reparatur an einer Anzeige ist erst fertig, wenn ALLE Teile dieser
> Anzeige sie sehen.** Und die Klasse war mit Liste und Detail nicht
> geschlossen (v32.93): sechs Anzeigen lesen `tox`/`edible` aus einem
> Eintrag. Dazu gehoert das **Quiz**, und dort ist es keine Anzeige, sondern
> eine **gewertete Antwort** — 269 Arten haetten die Zahl des Eintrags als
> „richtig" gehabt, 7 davon eine harmlose Stufe fuer eine Art der Stufe 3.
> Bewusst NICHT umgestellt: die Buch-Einlese-Vorschlaege (Importkandidaten
> ohne Artengruppe) und das Admin-Bildwerkzeug (wer kuratiert, sieht seinen
> Eintrag). `openDetail(id)` machte `DB.find(id)` und zeigte die Angaben genau
> des angetippten Eintrags: **186 Eintraege mit einer niedrigeren Giftstufe**
> als ihre Art (nie umgekehrt), 98 mit „essbar" gegen die Art. Uebernommen
> werden nur die SICHERHEITSANGABEN — Name, Beschreibung und Verwendung
> bleiben die des angetippten Eintrags, sonst liest jemand einen anderen
> Eintrag als den, den er geoeffnet hat. Und die Karte sagt, dass korrigiert
> wurde. Wer eine neue Ansicht einer Art baut, geht denselben Weg.
>
> **Und eine SAMMLUNG ist auch eine Aussage** (v32.95). `GS_SYSTEM_COLLECTIONS`
> filterte mit `rule.test(it.sp, it)` — `it.sp` ist der Eintrag. Ueber die
> Artenliste gerechnet: **22 Eintraege / 16 Arten** waeren nicht in
> „☠️ Giftige" gelandet (Kahler Krempling 3 / 4, Fruehlingslorchel 3 / 4,
> Christrose 3 / 5), **98 Eintraege / 67 Arten** haetten in „🍽️ Essbare"
> gestanden. „Giftige" ist keine Sortierhilfe, sondern die Liste, in der
> jemand nachsieht, was er nicht anfassen soll — dort zu fehlen ist nicht
> „keine Angabe", sondern das Gegenteil der eigenen Datenbank. Ebenso der
> KI-Kontext des Quiz (`dqAskKIExplain`, `art_tox`): seit v32.93 wertet das
> Quiz nach der Art, die Erklaerung erklaerte weiter den Eintrag. **Was etwas
> WERTET oder EINORDNET, geht durch `_gsArtAnzeige` — nicht nur, was etwas
> anzeigt.** Und eine ZAHL ist auch eine Aussage (v32.96): der Lexikon-Zaehler
> „Giftig" fragte `tox === 2 || tox === 3` und liess damit **131 Eintraege der
> Stufen 4 und 5** aus — die Untergrenze war Absicht, die Obergrenze nicht.
> Dazu vier Stellen, die den Eintrag lasen: das **Symbol in der Sammlung**
> (`_gsSmartSpeciesEmoji`, 134 Eintraege — Christrose 🌿 statt ☠️), die
> **Wissens-Zeile** (`gsInitDynamicFacts`, 22), der **Offline-Chat**
> (`getSmartAnswer`, 269 — dort kommt der Treffer aus einem NAMENS-Vergleich
> und traf bei mehrfach gefuehrten Arten irgendeinen Eintrag: „giftig" statt
> „TÖDLICH"). Wer eine neue Stelle baut, die `tox`/`edible` LIEST, findet die
> vorhandenen mit einer Zaehlung nach umschliessender Funktion — 150 Lesungen,
> die allermeisten in `_gsArtAnzeige`/`_gsVorsichtigste` selbst oder im
> Scanner-Weg. Zwei Verdachtsfaelle haben sich beim Nachmessen aufgeloest und
> bleiben unangetastet: der **Planer-Pool** filtert mit `s.tox === 'hoch'` auf
> einer ZAHL (toter Zweig — aber `s.toxic === true` faengt sie: 0 von 1'295
> Pflanzen im Pool haben Stufe ≥ 3), und der **Plan/Tier des Kontos**
> entscheidet der Server (`v_user_entitlements` liefert immer eine Zeile,
> Rueckfall `free`). Pruefstaende: `scan_check` D1g–D1i. Prueftstand: `scan_check` D1f faengt den Schreibvorgang des
> Vacuums ab; eine Messung der Datenlage („wie viele Eintraege widersprechen
> sich?") haette dieselbe Zahl geliefert, wenn die Sammlung laengst richtig
> waere. Die Dubletten selbst
stehen in `docs/arten-widersprueche.csv` und brauchen eine Flora, keinen
Code (`docs/ARTEN-DATEN.md`).

> **Und die Zahl der Fotos ist eine Messung, kein Lob** (v33.16). Ein
> Mehrfach-Scan kam bis dahin UNGEMESSEN durch — `analyzeImage` mass nur ein
> einzelnes Foto — und S5 nannte ihn „die beste Grundlage, die der Scanner
> kennt". Seither misst `gsQualitaetMehrere` jedes Foto; das schaerfste
> zaehlt, `schwach` sagt, wie viele nichts beitragen, und ungemessen ist
> `unbekannt`. Wer einen weiteren Weg mit mehreren Fotos baut, gibt sie durch
> dieselbe Funktion und haelt `GS_SCAN_FOTOS_MAX` (3) ein — `_gsLastScanBilder`
> traegt alle Fotos des letzten Scans, neuestes zuerst. Pruefstand: `scan_check`
> S5b, „Ablauf · jedes Foto gemessen", „Dritter Blick".

**Seit v32.12 haelt `scan_check` eine Eigenschaft fest, die man leicht
kaputtmacht, ohne es zu merken: die UNABHAENGIGKEIT.** Der Scanner misst vor
der Antwort die Farben des Fotos (`gsBildFarben`) und grenzt die 4'337 Arten
selbst ein (`gsScanVorauswahl`). Beides geht **bewusst nicht** in den Prompt —
ein Modell, dem man die eigene Vorauswahl zeigt, bestaetigt sie, und die
spaetere Gegenpruefung waere ein Echo statt einer Pruefung.

Der Pruefstand liest deshalb den echten Prompt aus einem vollen
`analyzeImage`-Durchlauf UND prueft, dass beide Schritte trotzdem gelaufen
sind. **Ohne die zweite Haelfte prueft ein solcher Fall nur, dass nichts
passiert** — und ist damit gruen, auch wenn man die ganze Funktion entfernt.
(Gegenprobe gemacht: Farbmessung ausgebaut → der Fall meldete sofort.)

Wer eine weitere Rechnung baut, die die KI gegenpruefen soll, traegt sie dort
ein. Und wer eine Vorauswahl baut, merkt sich die eine Regel dahinter:
**ausgeschlossen wird nur, was sich begruenden laesst.** Ein Praedikat hat
drei Rueckgaben — `true`, `false`, `null` — und `null` ist nicht `false`.
3'465 der 4'342 Arten haben keine Hoehenangabe; wuerde `null` wie `false`
wirken, bliebe ein Fuenftel uebrig und die Zahl daneben waere eine Luege.

**`offline_check.js` (seit v32.13) stellt die Frage, die keiner der anderen
zehn stellt: laeuft die App ueberhaupt ohne Netz?** GreenScan wird im Wald
benutzt — genau dort, wo es keinen Empfang gibt, und genau dafuer gibt es den
Service Worker.

Er braucht als einziger einen **eigenen HTTP-Server** (30 Zeilen im Skript,
kein Paket): ein Service Worker laeuft nur in einem sicheren Kontext, und
`file://` ist keiner. Danach: installieren lassen · den Shell-Cache gegen
`SHELL_URLS` halten · **wirklich offline gehen** (`setOffline(true)`, Server
zu) · neu laden · die Arten zaehlen.

Der erste Lauf fand den teuersten Fehler dieser Woche: **0 von 4'342 Arten**.
`plants.v1.js` wurde beim Install in den SHELL_CACHE gelegt und danach nie
dort gesucht — der `fetch`-Handler schaute nur in den RUNTIME_CACHE, und der
war leer, weil der Service Worker beim ERSTEN Besuch waehrend des Ladens
installiert wird und die Unterdateien der Seite gar nicht sieht. Wer die App
installierte und dann in den Wald fuhr, hatte eine App ohne Artenliste.
Nichts stuerzte ab; die Liste war einfach leer.

**Zwei Regeln, die daraus folgen:**

- **Vorladen ist nur die halbe Miete.** Was in einen Cache gelegt wird, muss
  auch von dort GELESEN werden — jede Strategie braucht den Nachschlag
  (`ausShell`), sonst ist das Vorladen Zierde.
- **Ein Fall, der den Zustand nicht herstellt, prueft nichts.** Die
  Doppelspeicher-Frage war im ersten Anlauf gruen, auch mit ausgebauter
  Weiche — sie lief vor dem zweiten Besuch MIT Netz, und ohne den kann gar
  keine zweite Kopie entstehen. Nach dem Umbau meldete sie sofort 2,9 MB
  doppelt (Artenliste, Leaflet, Three.js). Dieselbe Lehre wie beim
  Ausserhalb-des-Bildschirms-Fall in v32.07.

**Seit v32.14 prueft er auch die WARTESCHLANGE** — das zweite Versprechen an
einen Ort ohne Empfang: „📵 Offline gespeichert, wird beim naechsten Online
uebertragen." Drei Ablagen, drei Zustaendigkeiten, und die duerfen sich nicht
vermischen:

| Ablage | Wer raeumt sie |
|---|---|
| `pending_scans` · `pending_diary` · `pending_sync` | `gsFlushOfflineQueue` |
| `pending_photos` | `gsFlushPhotoQueue` (laedt hoch, zaehlt Versuche) |
| `dropped_entries` | **niemand** — Archiv (v31.08), nur lesen |

`gsFlushOfflineQueue` lief bis v32.13 ueber `STORES` (alle fuenf) und loeschte
jeden Satz, den es nicht einordnen konnte. Gemessen: **1 Foto eingereiht → 0
uebrig, 2 Eintraege archiviert → 0 uebrig.** Beides lautlos, beides bei jedem
Start, und der falsche Flush war immer 600 ms schneller als der richtige.

**Wer eine neue Ablage anlegt, traegt sie in `STORES` ein — und nur dann
zusaetzlich in `SYNC_STORES`, wenn dieser Flush sie auch uebertragen kann.**

Und die Regel dahinter, die ueber IndexedDB hinausgeht: **eine Schleife ueber
„alles" ist eine Annahme ueber Zustaendigkeit.** Sie stimmt so lange, bis
jemand eine Ablage dazulegt, die anders funktioniert — und dann faellt es
niemandem auf, weil Loeschen keine Fehlermeldung erzeugt.

**Seit v32.22 prueft er auch das EIGENTUM an den Warteschlangen.** v31.04 hat
diesen Fehler im `localStorage` schon einmal behoben — `gs_sync_queue`
ueberlebte den Logout, die `user_id` wird aber erst BEIM FLUSH eingesetzt, also
landeten ungesendete Vorgaenge von Nutzer A im Konto von Nutzer B. **In
IndexedDB stand er weiter**, und dort geht es um Scans, Fotos und das Archiv:
`gsScanPersistToCloud` schreibt fuer den gerade Angemeldeten, `gsUploadImage`
laedt in dessen Bucket.

Seit v32.22 traegt jeder Satz die `uid` seines Einreichers
(`gsQueueOffline` · `gsQueuePhoto` · `gsArchiveDropped`), und der Flush
**ueberspringt** Fremdes statt es zu loeschen. Wer eine neue Ablage anlegt,
stempelt sie ebenso.

Drei Regeln daraus, alle allgemein:

- **„Beim Abmelden wegwerfen" ist die schnelle und die falsche Antwort.** Dann
  verliert A seine offline gemachte Arbeit in genau dem Moment, in dem er sich
  abmeldet — die Arbeit, fuer die die Warteschlange existiert. Ueberspringen
  statt loeschen, und ein Deckel (90 Tage) fuer das, was nie abgeholt wird.
- **Ein Pruefstand, der einen Zustand nur halb herstellt, prueft ab dem Moment
  etwas anderes, als er behauptet.** Die drei neuen Fragen liessen die
  bestehenden 6, 8 und 9 rot werden: „angemeldet" war dort nur ein Token, und
  Eigentum braucht eine `uid`.
- **Ein Fall misst seine eigene Grundlinie.** Die Zaehler-Frage erwartete eine
  feste Zahl (2 archivierte) und mass 4, weil eine fruehere Frage als
  derselbe Nutzer schon archiviert hatte. Feste Zahlen, die eine andere Frage
  mitbestimmt, gehen bei der naechsten Erweiterung kaputt, ohne dass am Code
  etwas falsch waere.

**Gegenprobe gemacht:** die zwei Eigentums-Zeilen aus `index.html` entfernt →
der Pruefstand meldete sofort „B hat den Scan von A ins eigene Konto
geschrieben" und „B hat das Foto von A in den eigenen Bucket geladen".

**Seit v32.15 prueft er auch den BILD-CACHE.** Regel 4 des Service Workers
legt jedes Bild ab — Kartenkacheln eingeschlossen (swisstopo steht auf keiner
Ausnahmeliste, OpenStreetMap schon). Eine Obergrenze gab es nicht; geleert
wurde nur durch einen Versionswechsel, also durch Zufall statt durch Entwurf.

Das ist nicht bloss Speicherplatz: geht der Platz aus, raeumt der Browser auf
— und mancher raeumt den **ganzen Ursprung** ab, mitsamt `localStorage`.
Dieselbe Sorgfalt, die dieses Repo seit v30.98 den 5 MB localStorage widmet,
gehoert der Cache-API erst recht.

**Zwei Regeln aus dem Bau, beide allgemein:**

- **Ein Deckel, der alle N Eintraege nachsieht, ist ein ZIEL, keine
  Schranke.** Die echte Obergrenze ist `ZIEL + INTERVALL` plus das gerade
  Unterwegse — und genau so muss sie heissen (`IMAGE_CACHE_MAX`,
  `IMAGE_CACHE_INTERVALL`), statt eine Schaerfe zu behaupten, die es nicht
  gibt. Der erste Lauf meldete rot bei 516 von 500: die Zahl war richtig, die
  ERWARTUNG war falsch.
- **Ein Fall muss weit genug ueber das Ziel hinausfahren, um „gedeckelt" von
  „nicht gedeckelt" zu unterscheiden.** Bei 560 geholten Kacheln liegen beide
  Antworten zu nah beieinander; bei 900 nicht (900 → 507 mit Deckel, ~900
  ohne). Und er faehrt den ECHTEN Weg — die Kacheln gehen wirklich durch den
  Service Worker (der Pruefserver liefert dafuer `/__kachel/<n>.png`), sonst
  waere nicht geprueft, ob der Deckel ueberhaupt ausgeloest wird.

**Und die Grenze, ehrlich benannt:** wie gross der Cache in der Praxis wird,
ist von hier aus NICHT messbar — die Kachel-Server sind aus dieser Umgebung
nicht erreichbar. Geprueft ist der Mechanismus, nicht die Zahl.

> **Ein Fall, der einen Wechsel pruefen soll, misst den Wechsel selbst — und eine Frist macht aus einem Haenger einen
> roten Fall mit Namen** (25.11.2026, Fall 35 „Teilen: ein Worker-Wechsel loescht das wartende Foto nicht“; Brett 75c2,
> Ursache in 8949). Unter Last blieb der neue Worker nach SKIP_WAITING „installed“: Chromium verlor den
> Aktivierungsversuch, erst eine Navigation loeste ihn wieder aus — und genau diese Navigation kam nie an. Der Fall hing bis
> zur 25-Minuten-Grenze der Suite, in der CI bis zum 60-Minuten-Limit des Jobs (#355). Und er war auch GRUEN mit einem
> Worker, der nie aktiv wird (Gegenprobe): er hielt die Caches gegen die neue Version, und die legt der Worker schon beim
> INSTALLIEREN an. Seither fragt der Fall den Worker selbst (Version und Zustand ueber `ctxT.serviceWorkers()`), gibt die
> Seite ueber `about:blank` frei, wenn der Wechsel ausbleibt (geht nicht durch den Worker, ist kein Client des Ursprungs),
> und jede Abfrage im Teilen-Block hat eine Frist in Node. **Eine Frist ist kein Hochsetzen der Wartezeit:** sie endet in
> Sekunden und nennt den Schritt, statt nach 25 Minuten „Zeitgrenze“ zu sagen.

**`a11y_check.js` (seit v32.16) fragt, was keiner der elf anderen fragt:
laesst sich die App bedienen, wenn man sie NICHT SIEHT oder die Maus nicht
benutzt?** `touch_check` misst die Groesse einer Flaeche, `contrast_check` die
Lesbarkeit eines Textes — beides setzt voraus, dass jemand hinsieht.

Erster Lauf: **18 Stellen im Code, 213 Elemente auf dem Bildschirm** trugen
ein `onclick` auf einem `div` ohne `tabindex` und ohne `role`. Fuer die Maus
ein Knopf, fuer die Tastatur unsichtbar. Betroffen war der INHALT — 81
Suchergebnisse, 40 Rezepte, 40 Heilmittel. Kein Absturz, keine Meldung.

Beide Zahlen stehen im Bericht, und das ist Absicht: **eine Karten-Vorlage
erzeugt vierzig Karten, und EINE Reparatur behebt sie alle.** Nur „18" zu
melden verharmlost, nur „213" laesst es unloesbar aussehen.

Die Antwort war eine zentrale Nachruestung (`gsTastaturNachruesten` +
EIN Zuhoerer fuer Enter/Leertaste + `MutationObserver`), nicht achtzehn
Einzelpflaster — die naechste Renderstelle haette den Fehler wieder
mitgebracht. Sie laeuft in `requestIdleCallback`, weil der erste Durchgang auf
einem Mittelklasse-Telefon 35 ms kostet.

**Drei Lehren aus dem Bau, alle allgemein:**

1. **Reparatur und Pruefung brauchen DIESELBE Regel.** Meine Nachruestung
   machte bei Karten mit eigenen Knoepfen die UEBERSCHRIFT fokussierbar (ein
   Knopf im Knopf waere falsch) — der Pruefstand sah nur auf den Kasten und
   meldete 80 Karten als unerreichbar, die es laengst nicht mehr waren.
   Dieselbe Falle wie die zwei Matcher in v32.02, diesmal von mir gebaut.
   Und: **gemessen wird die Struktur** (`tabindex` + `role`), nie ein Merkmal,
   das die App sich selbst anheftet — `data-tast` waere eine Selbstauskunft.
2. **„Hat einen Schatten" beweist keinen Fokusrahmen.** Karten und Knoepfe
   dieser App haben ohnehin einen. Nachweisbar ist nur der UNTERSCHIED
   zwischen fokussiert und nicht fokussiert — derselbe Knopf, zweimal
   gemessen.
3. **Eine neue Auszeichnung kann einen anderen Pruefstand verwirren.**
   `touch_check` sprang von 0 auf 79: die neuen `role="button"`-Titel sind
   352x18 px. Sie sind aber TASTATUR-Ziele; angetippt wird die ganze Karte,
   und WCAG 2.5.8 meint die Flaeche, die den Zeiger annimmt. Die Regel dort
   kennt das jetzt — aber **eng**: der erste Anlauf haette auch ein echtes
   kleines Herz-Symbol in einer Karte durchgewinkt. Gegenprobe mit DREI
   Faellen, nicht mit einem.

**Seit v32.21 prueft er auch FENSTER** — bis dahin nur die elf Tabs, waehrend
`contrast_check` laengst in sechs Fenstern misst. Modale sind aber gerade die
Stellen mit den meisten Eingaben (Planer, Eingrenzen, Korrektur). Geprueft
werden „Ohne Netz eingrenzen", der Bluehkalender und das Scan-Ergebnis;
geoeffnet ueber die oeffentlichen Oeffner, nicht ueber nachgebaute Zustaende.

**Und die Zahl daneben ist Pflicht — mit der richtigen Bezugsgroesse.** Der
erste Anlauf meldete „1'275 Bedienelemente" fuer ein Fenster mit vier
Auswahlfeldern: das war die Zahl des GANZEN DOKUMENTS, mit und ohne offenes
Fenster dieselbe. Sie haette also auch dann gestimmt, wenn gar nichts
aufgegangen waere. Gezaehlt wird jetzt, was IM Fenster steht (308 / 88 / 11) —
drei verschiedene Zahlen sind der Beleg, dass wirklich drei Fenster gemessen
wurden. Dieselbe Falle wie in v31.78, diesmal von mir selbst gebaut.

**Zwei Gegenproben, und die erste war die lehrreichere:** einem Auswahlfeld
das `aria-label` genommen → **kein Fund**, und das ist RICHTIG: die Felder
stehen in einem umschliessenden `<label>`, das sie bereits benennt. Erst ein
Feld ganz ohne Namen (und ein Bild ohne `alt`) im Fenster wird gemeldet. Eine
Gegenprobe, die den Fall nicht herstellt, beweist nichts — auch dann nicht,
wenn sie plausibel aussieht.

**Was er bewusst NICHT tut:** einen Screenreader ersetzen. Er misst die
maschinell nachweisbare Haelfte; ob ein Name auch VERSTAENDLICH ist, kann nur
ein Mensch beurteilen. Und er meldet nur SICHTBARES — ein Feld in einem
geschlossenen Fenster ist fuer niemanden ein Problem.

**`i18n_check.js` (seit v32.17) — und die eine Regel der Sprachschicht, die
nirgends stand.** Uebersetzungen werden ueber die DEUTSCHE PHRASE
nachgeschlagen:

```js
keyBundle[key] = srcMap[ GS_I18N_JS_STRINGS[key] ]
```

Daraus folgt: **ein `_t`-Schluessel ohne Eintrag in `GS_I18N_JS_STRINGS` wird
nie nachgeschlagen** und zeigt in allen vier Sprachen seinen deutschen
Rueckfall — fuer immer, ohne Fehlermeldung. Erster Lauf: **45 solche
Schluessel**, darunter der ganze Bildschirm „Mein Naturjahr".

Zwei Muster, die daraus folgen und beim Schreiben zu beachten sind:

- **Ein Schluessel, EINE deutsche Phrase.** `_t(key, n === 1 ? 'a' : 'b')`
  laesst sich nicht nachschlagen — Einzahl und Mehrzahl brauchen zwei
  Schluessel. Dasselbe, wenn derselbe Schluessel einmal als sichtbare
  Beschriftung („✓ Erledigt") und einmal als `aria-label` („Erledigt")
  gebraucht wird.
- **Tabelle und Aufrufort muessen denselben deutschen Text tragen.**
  Nachgeschlagen wird der TABELLENwert; der Rueckfall am Aufrufort erscheint
  nur auf Deutsch. Gehen sie auseinander, liest ein deutscher Nutzer einen
  anderen Satz als ein franzoesischer.

**Und die Regel fuer solche Angleichungen: erst nachsehen, welche Fassung
uebersetzt VORLIEGT.** In v32.17 hatten die Tabellenwerte alle vier Sprachen
und die Aufrufvarianten keine einzige — die andere Richtung haette drei
funktionierende Uebersetzungen zerstoert.

Die zwei wichtigsten Fragen pruefen nicht den Quelltext, sondern die SCHICHT:
die App wird ein zweites Mal geladen, mit untergeschobenem Sprachpaket in
`gs_i18n_bundles`. Ein Schluessel MIT Uebersetzung muss sie zeigen, einer OHNE
muss auf Deutsch zurueckfallen statt den rohen Schluesselnamen zu zeigen —
**ohne die zweite Richtung waere eine Schicht, die alles auf den
Schluesselnamen wirft, ebenfalls gruen.**

**Was er nicht prueft:** ob die Uebersetzung in der Datenbank existiert und ob
sie gut ist. Das braucht Netz und Sprachkenntnis. Er prueft, ob eine
vorhandene Uebersetzung ueberhaupt ankommen KANN.

**Seit v32.78 gibt es ZWEI Wege zur Übersetzung, und beide speisen sich aus
dem Code** (Audit E1). Der Schlüssel-Weg (`_t(key, 'Deutsch')` +
`GS_I18N_JS_STRINGS`) für Oberflächentexte — und der **Phrasen-Weg**
(`gsI18n.tText(s)`, v30.18) für Toasts, Rückfragen, `placeholder`,
`aria-label` und Menü-Labels: übersetzt wird am deutschen Satz selbst.
Damit der Übersetzer die Sätze kennt, liest der Sammler sie aus dem
eigenen Quelltext (`gsI18nMeldungenAusQuelltext`, reine Funktion) und aus
dem Dokument (`gsI18nDokumentPhrasen`). Drei Regeln daraus: ein Toast
bekommt sein Literal als GANZEN Satz (`'Fehler: ' + x` übersetzt niemand);
wer `placeholder`/`aria-label` liest, liest `data-i18n-orig-<attr>` wenn er
das Original braucht. Ein zusammengesetzter Satz ist dabei
**kein** Satz: `'Fehler: ' + x` sieht der Sammler bewusst nicht (er
ueberspringt jedes Literal mit folgendem `+`). **Und der Sammler sieht sie NICHT** (v32.88): ein zusammengesetzter Satz an
einem Anzeige-Schluessel (`titel`, `text`, `unter`, `label`, `grund`) steht in
allen vier Sprachen deutsch da, ohne dass etwas meldet. Gemessen am
08.09.2026: **41 solche Stellen**, drei davon umgestellt. Die groesste
Restgruppe (12× `grund: 'Fehler: ' + e.message`) ist **kein** Fall fuer
`_gsSatz`, sondern fuer `_gsFehlerText` an der ANZEIGE-Stelle — es sind
Rueckgabewerte, keine Texte. Wer hier aufraeumt, verfolgt jede Stelle einzeln
bis zur Anzeige; ein Sweep ueber die 5,7-MB-Datei ist ein Eingriff (v32.25).
Seit v32.83 gibt es dafuer
`_gsSatz('… {1} …', wert)` — die **Vorlage** wird uebersetzt, die Werte
werden **danach** eingesetzt, damit `{1}` in fr und it die Stellung
wechseln darf; ein fehlender Wert wird zu nichts. Was der Uebersetzer
bilden koennen muss (Plural, Anrede), ist Grammatik und gehoert in ZWEI
ganze Saetze, nicht in einen Platzhalter — seit v32.90 auch wirklich so
gebaut (`n === 1 ? _gsSatz('Pflanze erkannt') : _gsSatz('Pflanzen erkannt')`).
Ein Grund aus mehreren optionalen Teilen wird ebenso in ganze Saetze zerlegt
und mit „·" verbunden: **Zeichensetzung ist keine Sprache.** Und die
Gegenprobe zur Regel: `titel`/`text`/`label`/`grund` mit einem Literal und
folgendem `+` waren am 08.09.2026 **41** Stellen, heute **vier** — die vier
gehen in einen KI-Prompt oder in eine Datenbankzeile, nicht auf den
Bildschirm. Wer die Zahl wachsen sieht, prueft jede Stelle bis zu ihrer
ANZEIGE; drei der vier waeren bei einem Sweep falsch behandelt worden. Und ein Datum formatiert mit
`gsLocale()`, nie mit
`'de-CH'` — `i18n_check` meldet jedes `toLocale*String('de-CH')`. Und ein
Monats- oder Wochentagsname kommt aus `gsMonate(kurz)` / `gsWochentage()`
(seit v32.81, aus `Intl` mit `gsLocale()`), nie aus einer Liste im Code —
`i18n_check` meldet jede.

> **Ein fester Satz auf einer Karte ist in vier Sprachen deutsch, und kein Prüfstand sieht ihn** (v33.149). `i18n_check` prüft jeden
> `_t`-Schlüssel; einen Satz, den niemand durch die Sprachschicht schickt, kennt es nicht. Auf der Scan-Karte standen so 150 Stellen
> deutsch, auch „☠️ Tödlich giftig“ und „Bei Giftverdacht: Tox Info Suisse 145“. Fünf Regeln daraus:
> 1. **Gemessen wird mit einer fremden Schrift.** `scan_check` SP1 schreibt jede Übersetzung in Ж und füllt die Datenfelder mit §-Zeichen: Was
>    danach noch lateinisch dasteht, ist ein fester Satz. Eine Suche im Quelltext hätte die zusammengesetzten nicht gefunden.
> 2. **Was der Bildschirm zeigt und was an die KI geht, sind zwei Texte.** Die Hinweise des Prüfwerks stehen auf der Karte in der Sprache der
>    Person; Linas Scan-Zeile bleibt deutsch (`_gsSatzZwei` → `{text, de}`). Vorher bekam Lina auf sieben von 13 Karten ein Gemisch.
> 3. **Verliert eine Übersetzung einen Platzhalter, gilt die deutsche.** „… als giftiger ein ({2} von 5)“ ohne `{2}` ist eine Warnung ohne Stufe
>    (`_gsSatz`).
> 4. **Der Fall prüft auch den Weg zum Übersetzer.** SP1 schickt jeden Satz, den die Karte wirklich benutzt, durch den Sammler, der
>    die Liste für die Übersetzung baut. „Mit einem Bild vergleichen“ kam dort nie an: Der Satz stand in einer Wahl INNERHALB des Aufrufs
>    (`_gsSatz(x ? 'A' : 'B')`), und der Sammler liest nur ein Literal, das direkt nach der Klammer steht.
> 5. **Übersetzbar machen heisst nicht umformulieren.** Die erste Fassung hatte vier deutsche Sätze nebenbei umgestellt und die Stufen im
>    Scan-Verlauf umbenannt („Stark giftig“ → „Giftig“). Gemessen wird deshalb alt neben neu auf Deutsch; wer eine Warnung anders nennen
>    will, macht das in einer eigenen Scheibe.

> **Und beide brauchen einen Rueckfall, der wirklich einer ist** (v32.94).
> Liefert `Intl` ZAHLEN statt Namen — Browser mit abgespecktem ICU, also
> guenstige Android-Geraete —, dann rief `gsMonate` sich selbst mit denselben
> Argumenten und stuerzte mit „Maximum call stack size exceeded" ab, beim
> START. `gsWochentage` hatte die richtige woertliche Liste, erkannte Zahlen
> aber gar nicht erst als Fehler (`some(x => !x)` prueft nur auf LEER) — der
> Kalender haette „1 2 3 4 5 6 7" gezeigt. Beide pruefen jetzt `/^\d+$/` und
> fallen auf eine deutsche Liste zurueck. **Wer eine Schwesterfunktion als
> Vorbild nimmt, vergleicht nicht nur den Rueckfall, sondern auch die
> BEDINGUNG, unter der er greift.**

**Und noch eine Falle, die kein Pruefstand sieht:** `_t` ist KEINE globale
Funktion. Jede Funktion legt sich einen eigenen Alias an
(`var _t = (window.gsI18n && gsI18n.t) ? gsI18n.t : function(k,f){return f;}`).
Das ist richtig so — er bindet beim AUFRUF, nicht beim Laden. Wer `window._t`
prueft, prueft eine Variable, die es nie gab; die oeffentliche Schnittstelle
heisst `gsI18n.t`.

**`backend_check.js` (seit v32.18) prueft die NAHT** — die App spricht 97 RPCs
und 111 Tabellen/Views in Supabase an; existiert jede davon? Ein Aufruf ins
Leere sieht nach nichts aus: PostgREST meldet einen Fehler, die App faengt ihn
ab, die Ansicht bleibt leer.

Er vergleicht gegen eine **Momentaufnahme im Repo**
(`docs/backend-inventar.json`), nicht gegen die lebende Datenbank. Preis: sie
veraltet — deshalb nennt der Bericht IMMER ihr Datum; eine Zahl ohne Datum
waere eine Behauptung. Gewinn: er laeuft ohne Netz und ohne Zugangsdaten wie
die anderen dreizehn, und VOR dem Ausliefern.

**Drei Klassen, nicht zwei** — daran haengt, ob so ein Pruefstand brauchbar
bleibt:

- **rot** — angesprochen, existiert nicht, nichts vorbereitet.
- **offen** — existiert nicht, aber eine Migration liegt bereit. Kein Fehler im
  Code, sondern eine Aufgabe fuer jemanden mit Schreibrecht. Wird NAMENTLICH
  genannt, nie stillschweigend durchgewunken.
- **neu** — seit der Momentaufnahme dazugekommen; heisst: nachziehen.

Ohne die mittlere Klasse waere `comment_reactions` dauerhaft rot und der
Pruefstand damit wertlos.

**Eine Lehre aus v32.20, die JEDEN Pruefstand betrifft, der nach Namen
sucht:** `wiring_check` Richtung 3 kannte nur `open…` / `gsOpen…` / `show…`.
Dieses Repo benennt aber auch auf Deutsch — `gsKorrekturOeffnen` (v32.05) und
`gsEingrenzenOeffnen` (v32.20) fielen beide durch das Muster. **Zwei Fenster,
die nie jemand geprueft hat, ohne dass irgendetwas rot war.** Muster
erweitert; wer eine neue Namensform einfuehrt, traegt sie dort nach.

**Und noch einmal die Farbregel, diesmal in der anderen Richtung:**
`--g-dark` und `--g-light` KIPPEN im Dunkelmodus (dort ist `--g-dark` das
HELLE Gruen). In v32.20 habe ich „vorsorglich" eine `body.dark`-Zeile
geschrieben und damit dunkelgruen auf dunkelgruen erzeugt — 1,23:1. Der
Basiswert war in beiden Modi richtig. **Eine Farbe erst aendern, wenn der
Messwert da ist** — nicht vorbeugend, und auch nicht auf Verdacht.

**Und die Grenze, die dabei gilt und die keine Sitzung ueberschreiten
sollte:** `STATUS.md` (2026-08-31 y) fuehrt eine LISTE OFFENER MIGRATIONEN,
die bewusst NICHT angewandt sind. Eine fruehere Sitzung hat sie gegen das
Live-Schema vorgeprueft und die Anwendung Fernando ueberlassen. DDL auf einer
Produktivdatenbank mit laufenden Zahlungen ist nichts, was nebenbei passiert —
auch dann nicht, wenn die Migration im Repo liegt, idempotent ist und man den
Zugang haette. Nachmessen: ja, jederzeit, nur lesend. Anwenden: nein.

**Was beim Nachmessen aufgefallen ist und allgemein gilt:** ein Rueckstand
veraltet auch. Eine der fuenf Zeilen stand seit zwei Tagen auf „offen",
obwohl der Trigger laengst da war. Wer so eine Liste liest, misst sie besser
nach, statt sie zu glauben.

**`kamera_check.js` (seit v32.29) prueft die Rechnung hinter dem Sucherbild.**
Anlass war Fernandos Satz „immer wenn ich ein Scan machen moechte ist die
Kamera in einem Zoom". **Sie war es nie.** Zwei Ursachen, beide im Code:

1. Angefordert wurde **1920x1080 — Querformat** — und gezeigt mit
   `object-fit: cover` in einem hochkanten Streifen. Nachgerechnet fuer ein
   uebliches Telefon (412x750 sichtbar): das Bild wird auf 1333x750 skaliert,
   sichtbar bleiben 412 — **69 % des Bildwinkels liegen ausserhalb.** Das
   sieht aus wie ein Zoom und ist ein Zuschnitt; kein Zoom-Knopf holt es
   zurueck. (Die Abhilfe von v32.29 war falsch — siehe den Kasten unten.)
2. `gsSetZoom` klemmte auf eine **geratene** Spanne 1,0–5,0. Auf Telefonen,
   deren Weitwinkel bei `zoom.min = 0.5` beginnt, war der weiteste Bildwinkel
   damit unerreichbar. Die Spanne kommt jetzt aus
   `track.getCapabilities().zoom`.

**UND DIE TEUERSTE LEHRE (v32.30): die richtige Ursache, die falsche Abhilfe.**
v32.29 hat aus dem Zuschnitt gefolgert, man muesse der Kamera ein hochkantes
Format ABVERLANGEN. Eine Kamera kann ihren Bildwinkel aber nicht vergroessern —
ein vorgegebenes Seitenverhaeltnis ist ein **Zuschnitt-Auftrag an den Sensor**:

```
Sensor liefert    1.778  (16:9)
angefordert       0.549  (Behaelter hochkant)
bleibt vom Winkel   31 %
```

Dieselben 31 % wie vorher, nur frueher — und damit auch im aufgenommenen Foto.
Es wurde SCHLIMMER als der Zustand, den es reparieren sollte.

> **Ein Zuschnitt in der ANZEIGE ist umkehrbar, einer in der QUELLE nicht.**
> Wer etwas zurueckhaben will, darf es nicht an einer frueheren Stelle
> wegnehmen. Das gilt weit ueber Kameras hinaus — fuer jede Kette, in der
> Daten erst erhoben und dann dargestellt werden.

Seit v32.30 wird der Kamera **kein** Seitenverhaeltnis vorgegeben (nur ein
Aufloesungswunsch im nativen 4:3), und die Vorschau nutzt `object-fit: contain`.
`kamera_check` haelt beides fest.

**Die Regel, die daraus folgt:** eine Spanne, die man nicht beim Geraet
erfragt hat, ist geraten — und Geraeteklassen unterscheiden sich hier
tatsaechlich.

**v32.32 hat drei weitere Fehler behoben, alle auf EINER Aufnahme von Fernandos
Telefon sichtbar — und alle drei aus dieser Sitzung.** Sie sind hier
festgehalten, weil jeder davon eine Regel traegt, die weit ueber die Kamera
hinausgeht.

**0 · Und v32.34 hat das Ganze wieder VEREINFACHT.** Fuenf Fassungen in zwei
Tagen, jede mit mehr Technik als die davor — v32.32 loeste es mit einer
CSS-Variablen, zwei Ereignis-Zuhoerern und einem Timer. Dasselbe Bild liefern
drei Zeilen: `width:100%; height:100%; object-fit:contain` in einem
bildschirmfuellenden Kasten. Alles andere ist ersatzlos weg.

> **Was ohne Zutun richtig ist, braucht kein Zutun.** Wer an einer Stelle
> mehrfach nachbessert, sollte pruefen, ob die einfachste Regel das Ergebnis
> nicht von selbst liefert — statt Technik hinzuzufuegen, um es zu erzwingen.

`kamera_check` misst das entsprechend **rechnend** statt ablesend: fuer drei
Seitenverhaeltnisse muss das dargestellte Bild GANZ in den Kasten passen
(sonst beschnitten) UND mindestens eine Kante BERUEHREN (sonst kleiner als
noetig). Gegengeprueft mit `cover` (ragt hinaus) und einem verkleinerten
Kasten (fuellt den Rahmen nicht).

**1 · Ein Viertel des Bildschirms schwarz.** v32.31 hat den RAHMEN aufs
Bildformat geschrumpft; die Bedienelemente haengen mit `position:absolute;
bottom:0` an ihm und rutschten mit.

> **Ein Rahmen, an dem etwas anderes haengt, darf sich nicht nach seinem
> Inhalt richten.**

Seither traegt das `<video>` das `aspect-ratio`, nicht der Rahmen.

**1b · Und zwei aeltere Streifen, die nie jemand gemessen hat.** `.screen::after`
haengt an JEDEN Bildschirm 80 px Luft fuer die Tab-Leiste — die auf dem Scanner
ausgeblendet ist. Und `.scan-wrap` rechnete die Bildschirmhoehe von Hand nach
(`calc(100dvh − --st − --top-h − --sb − --tab-h)`) und zog dieselbe Tab-Leiste
ein zweites Mal ab. Die gerechnete Hoehe ist **ersatzlos** gestrichen; die
Hoehe kommt jetzt aus dem Layout. Dafuer musste `#screen-scanner` sein inline
`position:relative` abgeben — es ueberschrieb das `position:absolute` aus
`.screen` und machte den Bildschirm-Kasten **inhaltshoch** statt bildschirmhoch
(womit nebenbei auch `#scan-result` mit seinem `inset:0` zu kurz war).

> **Eine Groesse, die aus dem Layout kommt, kann nicht danebenliegen — eine
> nachgerechnete schon.**

**2 · „Linse 1 · Linse 2 · Linse 3 · Linse 4".** Android nennt seine Kameras
`camera2 0, facing back`; daraus wird kein Name. Und die Leiste stand
ZUSAETZLICH zum Zoom-Regler, der auf Android bereits alle Objektive abdeckt.

> **EINE Aufgabe, EIN Bedienelement.** Zwei Wege zum selben Ziel sind keine
> Wahlfreiheit, sondern eine Zumutung.

Die Leiste erscheint jetzt nur, wenn das Geraet **keinen** steuerbaren Zoom
meldet (iOS, wo die Objektive die Stufen sind). *(Berichtigt 22.12.2026: das gilt seit dem
Umbau der Objektivwahl, v33.133, nicht mehr — meldet ein Geraet einen Zoom UND mehrere
Rueckkameras, steht beides da. Die neue Regel steht weiter unten im Kasten „Zwei Fragen,
nicht eine Wahl“.)*

**3 · „1.0x" am weitesten Punkt.** Die Anzeige normierte auf `zoom.min` — bei
einer 0,5–8-Kamera stand am weitesten Punkt „1.0x" (sieht aus wie „kein
Zoom") und am Anschlag „16.0x" (gab es nie). Jetzt steht dort der Wert des
Geraets, wie in jeder Telefon-Kamera-App. Die Normierung war gut gemeint:
sie sollte nichts erfinden, was die Schnittstelle nicht hergibt. Sie hat
stattdessen etwas VERAENDERT, was die Schnittstelle klar sagt.

**Und die Frage nach der toten Flaeche war in drei Anlaeufen gruen, ohne etwas
zu pruefen** — je nach Bezug: Rahmen gegen Abschnitt (schrumpfen gemeinsam),
Knoepfe gegen die Tab-Leiste (die auf dem Scanner ausgeblendet ist, Rechteck
0x0 — es wurde mit lauter Nullen gerechnet), Knoepfe gegen `#screen-scanner`
(der Kasten schrumpft im Fehlerfall MIT: gemeldet wuerden 80 px statt 470).

> **Ein Bezug, der mit dem Fehler mitwandert, verharmlost ihn.** Gemessen wird
> gegen den einzigen Kasten, der nie mitwandert — hier `#app`
> (`position:fixed` ueber den ganzen Bildschirm).

**Dazu eine Messfalle, die JEDEN Pruefstand betrifft:** `.screen.active > *`
traegt `animation: rrFadeSlideUp .42s … both` mit
`from{transform:translateY(12px)}`. Wer einen Abschnitt sichtbar schaltet und
**sofort** misst, misst einen Keyframe — ich habe eine halbe Stunde einen
16-px-Versatz gesucht, den es 420 ms spaeter nicht mehr gibt.

> **Ein Element, das gerade sichtbar geworden ist, wird erst NACH seiner
> Eintritts-Animation vermessen.**

Neun Fragen, alle mit gestellten Faehigkeiten: Seitenverhaeltnis folgt dem
Behaelter · Spanne kommt vom Geraet · weitester Punkt erreichbar · am oberen
und am unteren Anschlag ~~uebernimmt die Nachbarlinse~~ bleibt die Kamera, und die Objektivwahl klappt auf
(seit v33.133) · ohne Zoom-Faehigkeit ~~sind die Linsen die Stufen~~ steht die Leiste offen, ein Zoom-Schritt
oeffnet keine Kamera (iOS) · bei Ablehnung aendert sich die Anzeige
nicht · ist keine Linse mehr da, sagt die App das · die Objektivnamen kommen
aus der Beschriftung, sonst eine Nummer.

> **Zwei Fragen, nicht eine Wahl — und jede aus dem, was das Geraet MELDET** (v33.133,
> Fernandos Bildschirm vom 08.12.2026: Leiste „Linse 1 · 2 · 3 · 4" UND Pille „Linse 4").
> Drei Wege fuehrten an „EIN Bedienelement" vorbei: (1) die Faehigkeiten wurden EINMAL,
> 500 ms nach dem Start, gelesen — Chrome fuellt `getCapabilities().zoom` aber erst nach
> einer Rueckfrage an die Kamera; (2) am Zoom-Ende sprang die App auf das naechste Objektiv,
> auf Android oft eine Hilfskamera OHNE Zoom; (3) die Pille zeigte ohne Zoom den
> Objektivnamen und tat dasselbe wie die Leiste. Die erste Fassung dieser Reparatur machte
> daraus „Pille mit Zoom, Leiste ohne, nie beides" — und nahm damit jedem Telefon, das einen
> Zoom meldet UND mehrere Rueckkameras listet, den Weg zu den anderen Objektiven (die Regel
> „Die Leiste erscheint nur ohne steuerbaren Zoom" weiter oben, v32.32, gilt deshalb nicht
> mehr). Jetzt sind es ZWEI Fragen (`gsKam.teile()`): `zoom` — die laufende Spur meldet eine
> Spanne → die Pille; `linsen` — das Geraet listet mindestens zwei Rueckkameras → die
> Objektivwahl. Meldet es beides, steht die Objektivwahl neben der Pille zuerst als EIN
> Knopf („Linse 1 · 3 Objektive ›"); er klappt auf, wenn man ihn antippt oder am Zoom-Ende
> weiterdrueckt. `gsKam.art()` sagt `beides` · `zoom` · `linsen` · `keins` · `warten`. Die
> App springt nie von selbst auf ein anderes Objektiv, und sie nennt keine Brennweite, die
> das Geraet nicht meldet. `gsKam.bereit()` fragt nach jedem neuen Stream in Versuchen nach
> (und fuer einen spaet gemeldeten Zoom noch einmal leise). `gsKam.linse` fragt ZUERST
> (`_gsKamErlaubt`: „Kamera immer neu abfragen" — ein Nein laesst die laufende Kamera
> stehen), schliesst dann die laufende Kamera und oeffnet erst danach die neue: viele
> Android-Telefone oeffnen nur eine Rueckkamera zugleich; der alte Ablauf scheiterte dort
> mit `NotReadableError` in `console.warn`, und auf dem Bildschirm geschah nichts. Geht das
> Ziel in zwei Versuchen nicht auf, laeuft das vorige wieder; geht auch das nicht, steht das
> Fehlerbild mit „Kamera erneut oeffnen" da — nie ein schwarzes Bild mit Bedienelementen.
>
> **Die Kamera-Sitzung hat EINEN Uebernehmer, EINEN Oeffner und EINEN Weg zum Anhalten**
> (v33.133). `stream` schreibt nur `_gsKamUebernehmen(s, gen, platz)` (und `_gsKamStreamStoppen`
> beim Schliessen) — nie ein `stream = await …`: ein ueberholter Start, der NACH dem neueren
> antwortet, legte sonst seinen Stream ueber den laufenden und nahm ihm den geteilten Zeiger
> (`_gsSharedCameraStream`), und `stopCamera` fand die Kamera nicht mehr. `_gsKamOeffnen`
> ist der eine Oeffner der Wechsel (Objektiv, Front/Rueck; zwei Versuche, Sitzungsnummer
> nach jedem `await`), `_gsKamAnhalten` der eine Weg zu (Tab-Wechsel, Hintergrund,
> `pagehide`, `stopCamera`). Start, Objektivwechsel und „Wechseln" schliessen einander aus
> (`_gsKamBelegt`) — ohne Warteschlange; nur ein Start wartet hoechstens
> `GS_KAM_NACHLAUF_MS` auf den Wechsel einer FRUEHEREN Sitzung, der noch offen ist. **Der
> gewoehnliche Start ruft `getUserMedia` weiter im selben Takt wie der Tipp** (v32.34;
> `kamera_check` F10d und `einstellungen_check`). Endet die Kamera von aussen (Erlaubnis
> entzogen, eine andere App), steht das Fehlerbild da — die App fragt nicht von selbst neu.
> Jede Kamera-Anfrage eines Objektiv- oder Seitenwechsels hat eine Frist
> (`GS_KAM_WECHSEL_FRIST_MS`, 8 s — gesetzt, nicht an einem Geraet gemessen): danach endet
> die Sitzung im Fehlerbild „Die Kamera antwortet nicht", und der Platz traegt den Vermerk
> `abgewartet` (ein neuer Start wartet nicht noch einmal auf ihn). Ein Ja, das erst NACH
> der Frist kommt, uebernimmt der eine Uebernehmer nur, wenn seither nichts geschah
> (`_gsKamSpaet`, `_gsKamSpaetGilt`: das Fehlerbild steht, der Scanner ist der Bildschirm,
> kein neuer Start, kein Anhalten) — sonst schliesst er es. Und solange eine Kamera
> oeffnet, nimmt der Ausloeser nichts auf: `_gsKamAusloeserFrei` ist der Riegel an
> Ausloeser und „Foto dazu"; sein Satz bleibt nur stehen, wenn die Kamera wirklich zu ist.
>
> **Eine Kette, die man nur mit gestellten Faehigkeiten prueft, prueft die Rechnung —
> und eine Attrappe, die etwas nicht MELDET, laesst die Anzeige dazu ungemessen.**
> `kamera_check` hat seit v33.133 vier Teile (seit v33.163 fünf, siehe unten): Teil 1 (die Rechnung an einer gestellten
> Spur), Teil 1b (eine gestellte Kamera-Welt UNTER dem Tor der App: der echte Weg der App
> durch Start, Wechsel, Verlassen, Scheitern, in 64 Faellen — gezaehlt am 22.12.2026), Teil 2 (die
> Oberflaeche mit der Kamera-Attrappe des Browsers, unter `file://`) und WIRKUNG (ECHTES
> `getUserMedia` in Chromium, `--use-fake-device-for-media-stream=device-count=3`, hier
> unter `http://localhost` — noetig ist das nicht, Teil 2 faehrt dieselbe Attrappe unter
> `file://`): welcher Track laeuft, wie viele zugleich, wie viele Anfragen zugleich offen
> sind, ob Bilder kommen, wann nach dem Tipp angefragt wird, und ob nach dem Verlassen —
> auch WAEHREND die Kamera noch oeffnet — nichts mehr laeuft (`_gsKamGen`). Die Attrappe
> meldet KEINEN Zoom: seit die Pille an der Meldung haengt, stand sie in Teil 2 nie da, und
> „nichts liegt ueber nichts" war gruen. Darum wird die Zoom-MELDUNG an der echten Spur
> gestellt (`KC_ZOOM_STELLEN`, Schalter `window.__kcZoom`), und jede Lage traegt ihr SOLL
> (so viele Zoom-Knoepfe, so viele Objektiv-Knoepfe, exakt). Grenzen: der gestellte Zoom
> aendert kein Bild, und die Attrappe laesst zwei Kameras zugleich offen — „alt zu, dann
> neu" wird am `readyState` beim Aufruf gemessen, nicht an einem Telefon, das ablehnt
> (Brett `2026-12-08-1f4c`). Gegenproben fahren eine veraenderte Kopie der App im
> Repo-Verzeichnis (`GS_KC_INDEX=_kc_mut.html`, `GS_KC_NUR=<teil>`); ein Teil-Lauf sagt am
> Ende, dass er einer ist.
>
> **Ein gutes Fehlerbild hilft nur denen, die es erreichen** (v33.163). Das Fehlerbild des
> Scanners nennt seit v23.65 den Grund, bietet „Foto hochladen“ an und lässt es noch einmal
> versuchen. Dorthin kam nur, wer `gs_cam_perm = granted` trug, also schon einmal Ja gesagt
> hatte. Wer beim ersten Mal Nein bekam (abgelehnt, keine Kamera, von einer anderen App
> belegt), ging über `showCameraPermDialog`. Dort endete es in einem kurzen Hinweis mit dem
> Text des Browsers („Kamera-Zugriff: Requested device not found“), und im Scanner stand
> weiter „Kamera wird gestartet…“, ohne Ende. Das traf jede neue Person, die Nein tippte.
> **Kein Prüfstand sah es, weil jeder die Erlaubnis hinstellte** — dieselbe Lücke wie beim
> KI-Schlüssel (v33.57). Teil 1c geht den Weg ohne sie; gegen den alten Stand sind fünf
> seiner sechs Fragen rot.
>
> Drei Dinge kamen beim Ansehen dazu, die kein Fall gesucht hatte: Vom Fehlerbild führte
> kein sichtbarer Knopf hinaus (die Leiste unten ist auf dem Scanner ausgeblendet, das ✕
> der Kamera verschwand mit ihr). Im Dunkelmodus stand der Grund mit 2,1 : 1 da. Und fünf
> weitere Wege zur Kamera nannten den Text des Browsers oder „Kein Stream“. **Wer ein Bild
> anschliesst, das bisher kaum jemand sah, sieht es sich zuerst an.**

**Zwei Fallen beim Bau, beide schon bekannt und trotzdem wieder eingetreten:**

- **Der Fall muss hergestellt UND nachgewiesen werden.** `.scan-wrap` haengt
  unter `#screen-scanner`, das ausserhalb eines laufenden Scans auf
  `display:none` steht — ein verborgener Vorfahre macht jede Groesse zu 0,
  auch bei `position:fixed`. Beide Messungen lieferten deshalb den
  FENSTER-Rueckfall, also denselben Wert, und der Fall waere gruen gewesen,
  ohne etwas zu zeigen. Er misst jetzt die hergestellte Groesse mit und faellt
  durch, wenn sie 0 ist.
- **Eine Attrappe ist kein MediaStream.** `video.srcObject = …` wirft bei
  einem gestellten Objekt; der Linsenwechsel schlug daran fehl, nicht am
  Code. Im Pruefstand wird `srcObject` deshalb entschaerft.

> **Und die Oberfläche UM das Bild (v33.113, Scheibe B) — Teil 2 von `kamera_check`.**
> Teil 1 stellt seinen Zustand selbst her (`camSec.style.display = 'flex'`) und hat
> deshalb nie gesehen, dass `#cam-section` nach einem ✕ auf `block` fiel. Das
> `display:flex` stand nur im style-Attribut, `gsResetScanner` und `showScanResult`
> setzen `''`, `tryStartCamera` setzte bei laufendem Strom `'block'` — und der
> Bildrahmen schrumpfte von 859 auf 309 px (Vorlage statt Ware, v33.00). Seither sagt
> eine Regel `#cam-section { display: flex; }`, und Teil 2 setzt nichts davon: eine
> Kamera-Attrappe des Browsers, der echte Weg der App. Vier Regeln daraus:
>
> - **Die Ergebniskarte zeigt und verbirgt nur ihr `style.display` — `inert` und den
>   Fokus setzt EIN Beobachter** (`_gsScanKarteBeobachten`). Vier Stellen zeigen die
>   Karte, fünf verbergen sie (Abbrechen, „Nächste Aufnahme“, Hauptmenü und Abmelden
>   gehen über diese fünf). Der Beobachter rechnet bei jeder Änderung aus dem JETZIGEN
>   Zustand und schaltet nicht um: die Gegenprobe „umschalten statt rechnen“ liess die
>   Kamera schon beim Start gesperrt. Wer eine weitere Stelle baut, braucht nichts dazu;
>   wer `inert` von Hand setzt, baut diesen Fehler nach. WebViews ohne `inert` (vor
>   Chrome 102 / Safari 15.5) ignorieren das Attribut — dort bleibt die Tastatur wie
>   vorher, der Fokus wird trotzdem geführt.
> - **Die Statuszeile ist die Pille selbst.** Acht Stellen schreiben nackten Text
>   hinein, andere gehen über `gsScanStatusShow`; jeder Inhalt steht auf derselben
>   dunklen Fläche (vorher nackter Text 1,1:1 auf dem Kamerabild), und leer oder nur
>   Leerraum blendet ein Beobachter aus (`_gsScanStatusLeerBeobachten`, Klasse `leer`).
> - **Wer Teile umordnet, misst Positionen und Stapelung** — der Fall legt Punkte über
>   jeden Knopf und jede Textzeile und fragt, ob dort DIESES Element obenauf liegt
>   (render_check paart bei einer Umordnung falsch, s. o.). Zwei Fallen dabei:
>   `elementFromPoint` sieht durch `pointer-events:none` hindurch (die Hinweise
>   bekommen es für die Messung zurück), und es überspringt `inert` — eine gesperrte
>   Kamera ist für die Messung unsichtbar; zwei Gegenproben der Karte wurden deshalb
>   auch in der Spalte rot.
> - **Eine Messung, die vor jeder Lage aufräumt, sieht keine Kombination.** Meine
>   Messung vor dem Bau setzte den Statustext vor jeder Lage zurück und war in 30
>   Kombinationen grün. Der Prüffall lässt den langen Text stehen, wenn Fotos
>   dazukommen, und fand bei 780 × 360 die Statuszeile 7 px über dem 💡-Knopf — und eine
>   Stelle, die schon auf main stand: bei 320 × 640 deckte der klebende Abbrechen-Knopf
>   der Wartefläche den Sekundenzähler der KI ab. Beide in derselben Scheibe behoben
>   (quer engere Abstände und der Tipp tritt zurück; das Foto der Wartefläche passt sich
>   der Höhe an).

**`tour_check.js` (seit v32.39) fragt, ob die App-Tour auf etwas ZEIGT.**
Anlass war Fernandos „eine bessere App Tour". Vor dem Bauen gemessen — und
der erste Befund war der lehrreiche: Karte 2 sagte „Tippe unten auf
‚Scanner'", und die Tab-Leiste war in genau diesem Moment **0x0 px gross**.
Die Karte rief `switchTab('scanner')`, das setzt `body.gs-scanner-active`, und
die Regel dazu (v23.69) blendet die Leiste aus. **Die Tour versteckte den
Knopf, auf den sie zeigte.** Dazu: kein Zurueck, keine Tastatur, keine
Hervorhebung, null Uebersetzungsschluessel.

> **Eine Tour, die nur erzaehlt, ist ein Text. Eine Tour, die ZEIGT, ist eine
> Tour.** Und was sie zeigt, muss sichtbar sein — sonst zeigt sie auf nichts.

Seit v32.39 nennt jede Karte ein `ziel` (echter CSS-Selektor), ein Ring hebt
es hervor, und die Karte weicht nach oben aus, wenn das Ziel unten steht.
**Gegenprobe mit der alten Fassung: vier von sieben Fragen rot.**

Drei Dinge aus dem Bau, alle allgemein:

- **Der Scheinwerfer GLEITET** (CSS-Uebergang). Die erste Fassung mass 90 ms
  nach dem Rendern und meldete drei von vier Karten als „passt nicht" — der
  Ring sass 300 ms spaeter genau. Dieselbe Falle wie in v32.32.
- **Eine Ueberdeckungs-Frage muss zuerst pruefen, dass es etwas zu ueberdecken
  GIBT.** In der Gegenprobe war die Tab-Leiste 0x0, und „kein Ueberlapp mit
  einem unsichtbaren Ziel" meldete gruen — die Frage konnte im Fehlerfall gar
  nicht rot werden.
- **Berechnete Schluessel entziehen sich `i18n_check`.** Die Karten bauen
  `t + '_title'` / `t + '_body'`; eine Textsuche nach `_t('…')` sieht davon
  nichts. `i18n_check` hat deshalb eine Frage bekommen, die DATENLISTEN
  ausdruecklich eintraegt — dieselbe Antwort wie bei `MENU_ITEMS` und
  `GS_NOTIF_ZIELE` in `wiring_check`. **Wer eine weitere solche Liste baut,
  traegt sie dort ein.**

**`einstellungen_check.js` (seit v32.33) faehrt die Versprechen der Schalter
wirklich durch.** Anlass war ein Audit des Einstellungs-Bildschirms aus sechs
Blickwinkeln: 48 Stellen, 20 davon haben eine gegnerische Gegenpruefung
ueberstanden. Der rote Faden war derselbe wie im ganzen Repo — **ein Schalter,
der etwas behauptet, das niemand nachgesehen hat.** Die drei schwersten:

| Schalter | sagte | war |
|---|---|---|
| Push-Master | „🔔 Push-Notifications aktiv!" | Browser-Abonnement da, Serverzeile nie geprueft — ohne sie kommt nie ein Push |
| GPS | „✅ GPS aktiv — Standort wird automatisch erkannt" | Browser hatte die Freigabe entzogen, die App wusste es und las den falschen Speicher |
| „Kamera immer neu abfragen" | „jede Anfrage bestaetigen" | genau EINE Bestaetigung, beim ersten Scan; zwoelf weitere Kamera-Wege kannten den Schalter nie |

Drei Regeln daraus, alle allgemein:

- **Zwei Speicher fuer dieselbe Frage sind ein Fehler, der auf sein Datum
  wartet.** `gs_gps_perm` (App) und `gs_perm_location` / `gsPermState`
  (Browser) beantworteten beide „darf ich orten?", und niemand glich sie ab.
  Wo zwei Speicher dieselbe Frage beantworten, gewinnt der, der sie
  beantworten DARF — hier der Browser.
- **Dasselbe beim Zuruecksetzen: wer einen Zustand raeumt, raeumt ALLE
  Kopien.** Der Kamera-Schalter loeschte `gs_cam_perm` und liess
  `gs_perm_camera` und `gsPermState.camera` stehen — und `gsRequestCamera`
  liest genau die.
- **Dreizehn Aufrufstellen brauchen EINE Nachruestung, nicht dreizehn
  Pflaster** (dieselbe Entscheidung wie bei der Tastatur in v32.16). Das Tor
  fuer „jede Anfrage bestaetigen" sitzt an `navigator.mediaDevices
  .getUserMedia` selbst — der einzigen Stelle, durch die alle muessen. Die
  naechste Kamera-Stelle bringt den Fehler damit nicht wieder mit.

**v32.35 hat ihn auf 13 Fragen erweitert** — Einstellungs-Suche, Namen,
Kopfzeile, Klebeverhalten. Drei Lehren aus dem Bau, alle allgemein:

- **Eine Suche darf nicht davon abhaengen, wie der Inhalt AUSGEZEICHNET ist.**
  Die Einstellungs-Suche kannte nur `.settings-row`. Die 18 Bedienelemente des
  Push-Panels waren damit gar nicht auffindbar (8 von 8 Suchwoertern:
  „Keine Einstellung gefunden.", waehrend das Wort sichtbar dastand), und
  Karten mit Zeilen blieben umgekehrt bedingungslos stehen. Jetzt gibt es EINE
  Regel fuer jeden Rumpf, und sie fragt den Text ausserhalb der Zeilen mit.
- **Ein Name ist nicht `aria-label`.** Er entsteht auch aus einem
  umschliessenden `<label>` mit Text, aus `for`, aus `title`. Die erste
  Fassung dieser Frage suchte nach `aria-label` und haette neun korrekt
  benannte Kaestchen als namenlos gemeldet. Gemessen wird der ECHTE
  Barrierefreiheits-Baum ueber CDP (`Accessibility.getPartialAXTree`).
- **Und sie mass im ZUGEKLAPPTEN Zustand** — neun Elemente statt
  einunddreissig, und meldete „alle benannt". Aufgefallen ist das nur, weil
  die Gegenprobe (Nachruestung ausgebaut) **gruen blieb**.

  > **Eine Gegenprobe, die gruen bleibt, ist der Beweis, dass die Frage nichts
  > misst — nicht dass alles in Ordnung ist.**

Dazu zwei Fundstuecke, die ueber die Einstellungen hinausgehen:

- **Ein `overflow`, das nie etwas abschneidet, ist kein harmloses Beiwerk.**
  `#settings-scroll` trug `overflow-y:auto` und hat NIE gescrollt
  (`scrollHeight === clientHeight`) — war damit aber der Scrollport, gegen den
  das `position:sticky` der Suche rechnet. Die Suche bewegte sich 1:1 mit dem
  Scrollweg.
- **`--accent` gibt es in dieser Datei nicht** (0 Definitionen, 3 Nutzungen).
  Ein `var(--X, fallback)` mit einem Namen, den niemand definiert, ist eine
  feste Farbe mit Tarnkappe: sie kippt nicht mit dem Modus und faellt keinem
  auf, der nach Farbnamen sucht.

**v32.36 kam der Cloud-Abgleich der Einstellungen dazu** (16 Fragen). Drei
Fehler, die einander verstaerkt haben — und zwei Regeln daraus:

> **Ein Pull, der ERSETZT statt zu mergen, ist kein Abgleich, sondern ein
> Rueckschnitt auf das, was der Server zufaellig kennt.** `gsPrefsPull`
> schrieb die Serverzeile als neuen `gs_prefs`-Block; gemessen wurden aus 19
> Einstellungen sechs. Zusammen mit „drei Schalter pushen nie" heisst das:
> Kompakt- und Senioren-Modus wurden nie hochgeladen UND beim naechsten Pull
> geloescht — auch auf dem Geraet, auf dem sie gesetzt wurden. Und der Pull
> laeuft alle 120 Sekunden.

> **Ein Automatismus, den zwanzig Stellen von Hand umgehen, ist keiner mehr.**
> Der Auto-Track fuer `STATE_KEYS` patcht `Storage.prototype.setItem` — dieses
> Repo hat seit v30.98 eine EIGENE `localStorage.setItem`-Eigenschaft, die den
> Prototyp vollstaendig verdeckt. Zwanzig Stellen rufen `markDirty('state')`
> deshalb ausdruecklich auf, mit Kommentaren wie „Auto-Track ist geshadowed".
> Wer eine neue Stelle baut, die einen STATE_KEY schreibt, ruft ihn ebenso —
> sonst reist der Wert nur zufaellig.

Dazu ein drittes Muster: **ein Pull muss WIRKEN, nicht nur schreiben.**
`gsPrefsPull` schrieb Speicher und Variable und rief keine `apply*`-Funktion;
der Bildschirm sagte danach etwas anderes als der Speicher, und beim naechsten
`loadPrefs()` sprang die Oberflaeche ohne erkennbaren Anlass um.

**v32.37 kamen die zerstoerenden Aktionen dazu** (19 Fragen). Drei Regeln:

> **Eine Loeschung nach PRAEFIX ist eine Wette darauf, dass niemand je einen
> Schluessel anders benannt hat.** „Alle Daten loeschen" raeumte `gs_` und
> `ps_`; von 36 Schluesseln blieben zwei — `greenscan_markers` (Fundorte mit
> GPS) und `userLocation`. Genau die Daten, wegen denen jemand den Knopf
> drueckt.

> **Die zerstoerende Antwort darf nie die bequemste sein.** `gsConfirmModal`
> fokussierte den OK-Knopf und liess Enter bestaetigen — bei JEDEM
> `kind:'danger'`-Dialog. Escape auf „Abbrechen" war schon richtig; die
> Vorauswahl war die falsche Haelfte.

> **Die Rueckfrage gehoert in die FUNKTION, nicht an den Aufrufort.** Vier
> Wege fuehrten zum Sperren und zum Lifetime-Abo, drei ohne Rueckfrage. Wer
> die Frage am Aufrufort platziert, laesst jede neue Aufrufstelle neu
> entscheiden — hier haben sich drei von vier falsch entschieden.

Zwei Messfallen aus derselben Sitzung, beide allgemein:

- **`location.reload` laesst sich nicht zuverlaessig ersetzen.**
  `Object.defineProperty(location,'reload',…)` sah gestellt aus und
  navigierte trotzdem. Abfangen laesst sich statt dessen der TIMER — der
  geplante Neustart ist damit sogar besser belegt als ein abgewarteter.
- **`Object.keys(localStorage)` zaehlt in diesem Repo nicht nur Eintraege.**
  Die eigenen `setItem`/`getItem`/`removeItem`-Eigenschaften am
  localStorage-Objekt tauchen dort auf. Ueber `localStorage.length` /
  `key(i)` zaehlen.

**v32.38 schloss das Audit ab** (21 Fragen, alle 24 bestaetigten Meldungen
behoben). Drei Regeln aus der letzten Welle:

> **Eine Wahl, die bestaetigt und nicht umgesetzt wird, ist schlimmer als
> keine Wahl.** `gsGetLocationFor('weather')` gab es seit v28.03 und
> funktionierte — es rief nur niemand auf (zwei Treffer im Repo: Definition
> und `window`-Zuweisung). Die Zeile „Wetter-Standort" setzte einen Haken,
> zeigte einen Toast, und alle fuenf Wetter-Verbraucher loesten den Ort selbst
> auf. Niemand meldet so etwas, weil das Ergebnis plausibel aussieht.

> **Wer einen Schalter entfernt, entfernt auch seinen Wert.** Neun Felder in
> `DEFAULT_PREFS` ueberlebten das Entfernen ihrer Schalter (v29.21) und ihrer
> `toggleMap`-Eintraege (v31.11). `safetyWarnings: true` stand damit in der
> Datenbank und liess auf abschaltbare Giftwarnungen schliessen, die es nicht
> gibt.

> **Gemessen wird der VERTRAG einer Funktion, nicht das, was sie zufaellig
> zurueckgibt.** `gsGetWeatherLocation()` gibt nichts zurueck — sie setzt
> `_gsWeatherLat`/`_gsWeatherLon`/`_gsWeatherCity`. Mein erster Anlauf gab
> dort ein Objekt zurueck und haette die drei Variablen nie gesetzt. Die
> erste Fassung der Pruefstands-Frage las den Rueckgabewert und haette den
> Umbau durchgewinkt.

Dazu, aus derselben Stelle: **ein Pruefstand, der abstuerzt, hat nichts
gemessen.** Eine Frage muss auch dann MELDEN, wenn die Funktion dahinter
kaputt ist — sonst ist die Gegenprobe weder rot noch gruen.

**v32.40 hat die elf ungeprueften Meldungen des Audits selbst nachgemessen**
(29 Fragen; zehn bestaetigt und behoben, eine nicht nachstellbar). Vier
Messfallen dabei, alle vier haben ZUERST FALSCH gemeldet — und alle vier
gelten fuer jeden Pruefstand mit mehreren Fragen in EINEM Lauf:

- **Eine Frage, die nach einer Loeschung misst, misst die Loeschung.** Eine
  fruehere Frage faehrt `clearAllData()`; die spaeteren massen „Regler 0 px"
  und „Backup liefert immer null".
- **Wer einen Zustand braucht, stellt ihn HER — er schaltet ihn nicht um.**
  `gsSettingsToggleAll()` kippt; nach vorherigen Fragen war der Zustand
  unbekannt.
- **Eine Attrappe, die mehr ersetzt als noetig, misst die Attrappe.** Ein
  `gsStore.get`-Stub, der fuer alles ausser einem Schluessel den Vorgabewert
  zurueckgibt, hungert jede Funktion aus, die den Speicher liest.
- **Eine Zaehlung im Quelltext zaehlt auch Kommentare und Aufraeumlisten.**
  Die Frage nach `gs_perm_geolocation` meldete rot fuer eine Reparatur, die
  schon da war. Gezaehlt wird der SCHREIBER (`setItem('…')`), nicht die
  Erwaehnung.

**Und eine Frage, die es ohne v32.34 nicht gaebe:** geht die Kamera-Anfrage
bei AUSGESCHALTETEM Schalter unveraendert durch? Das Tor lief als
`async function`, also mit einem `await` vor dem Durchreichen. Gemessen wird
mit einer Attrappe UNTER dem Tor (im `addInitScript`, bevor die App ihr Tor
baut), die vermerkt, ob eine vom Aufrufer gesetzte Marke noch steht.

> **Ein Riegel, der nur fuer wenige gilt, darf den Weg der vielen nicht
> anfassen.**

**Zwei Sperren stellt er ausdruecklich, statt sie zu umgehen:**
`Notification.requestPermission` (ohne Antwort bricht der Push-Weg ab, bevor
irgendetwas passiert) und `location.reload` (der Sprachwechsel laedt die Seite
neu und nimmt den Pruefstand mit).

**Gegenprobe gemacht** — alle Reparaturen einzeln zurueckgebaut: der
Pruefstand meldete jede davon rot, mit den echten Zahlen daneben
(`{"abgelehnt":true,"leer":true,"ok":true,"abgemeldet":true}`).

**Grenze:** es gibt hier weder eine echte Kamera noch einen echten
Supabase-Server. Geprueft ist die RECHNUNG und die AUSSAGE — was die App aus
einer Antwort macht, nicht ob die Antwort echt ist.

**`versprechen_check.js` (seit v32.28) stellt `save_check`s Frage STATISCH
ueber alle.** `save_check` faehrt einzelne Wege wirklich zu Ende — genauer,
aber Handarbeit je Weg (7 Eintraege). Die App hat **103 Schreibvorgaenge**.

Und er stellt sie schaerfer, denn **nicht jeder fehlende Blick ist ein
Fehler**: ein stiller Hintergrund-Schreibvorgang darf scheitern, er verspricht
ja nichts. Zum Fehler wird es erst, wenn die App dem Nutzer sagt
„gespeichert", ohne nachgesehen zu haben. Drei Klassen: **rot** (Versprechen
ohne Pruefung) · **gruen** (Antwort angesehen) · **still** (kein Versprechen,
wird nur gezaehlt).

Erster Lauf: **vier rot, alle vier echt.** Doktor-Rueckmeldung,
Schaedling-Eintrag, Duengungs-Eintrag und die Bio-Auszeichnung eines Inserats
— Letztere nannte „🌱 Bio" in der Bestaetigung, auch wenn genau der PATCH,
der dieses Feld schreibt, abgelehnt worden war.

**Die Regel dahinter, und sie gilt fuer jeden Schreibvorgang:** `sbFetch`
WIRFT NICHT. Ein `try/catch` faengt nur Netz- und JS-Fehler; eine Ablehnung
laeuft mitten hindurch. Und PostgREST liefert bei einer von RLS abgewiesenen
Zeile **0 Datensaetze und keinen Fehler**. Seit v32.28 gibt es dafuer
`_gsSchreibOk(r)` — beides in einer Zeile, damit die naechste Stelle es nicht
wieder einzeln macht. Wer `Prefer: return=minimal` schickt, macht die
Ablehnung uebrigens UNSICHTBAR; fuer geprueftes Schreiben gehoert dort
`return=representation` hin.

Drei Fallen aus dem Bau, alle allgemein:

- **Eine Absage ist kein Versprechen.** Nach der Reparatur meldete der
  Pruefstand meine eigenen Fehlermeldungen — „Eintrag NICHT gespeichert"
  enthaelt „gespeichert". Wer nach Wortstaemmen sucht, braucht die
  Verneinung.
- **Ein Zeichen, das zwei Dinge bedeuten kann, taugt nicht als Merkmal.** 🚫
  stand in meiner Absage-Liste und heisst in dieser App „Pestizid-frei" — es
  hat den einen echten Fund verschluckt.
- **Reparatur und Pruefung brauchen dieselbe Regel** (schon v32.16): der neue
  Helfer `_gsSchreibOk` musste in die Erkennung, sonst meldet der Pruefstand
  jede Stelle rot, die ihn benutzt.

`--alle` zeigt auch gruen und still. **Ein Pruefstand, der nur Fehler druckt,
laesst offen, WARUM eine Stelle nicht auffaellt** — daran habe ich beim Bau
zweimal falsch geraten.

**Grenze:** rein statisch. Wer die Antwort in einem HELFER prueft, den die
Funktion aufruft, wird rot gemeldet. Ein Treffer ist ein Verdacht, kein
Urteil — wie bei `field_check.py`.

> **Und die Grenze hat eine zweite Haelfte, die teurer ist** (v33.03): er sucht
> eine Meldung neben einem **`sbFetch`-Aufruf**. Geht der Aufruf ueber einen
> HELFER (`sbSaveProfile`), sieht er ihn nicht — und gilt der Schreibvorgang
> gar nicht dem Server, sondern dem **Geraetespeicher**, stellt er die Frage
> ueberhaupt nicht. Gemessen am 08.09.2026: drei Stellen sagten „gespeichert",
> ohne nachzusehen — `toggleRecipeFav` (Meldung VOR dem Schreiben, Rueckgabe in
> einem toten `catch`), `profEditName` (zwei ungeprueffte Schreibvorgaenge
> hintereinander) und `profSetAvatar` (Meldung vor dem Serveraufruf, Antwort
> nie angesehen). **Eine Frage, die nur eine Bauform kennt, ist blind fuer
> dieselbe Sache in einer anderen.** Die vier Faelle dazu stehen in
> `speicher_check` (voller Speicher) und `save_check` SERVER_WEGE.

> **Und ein `.error` ist bei einem PATCH nur die halbe Prüfung** (v33.52).
> Ein UPDATE, das RLS abweist, filtert still auf 0 Zeilen — PostgREST
> antwortet OHNE Fehler. Ein abgewiesenes INSERT wirft dagegen einen Fehler
> (auch ein Upsert mit `merge-duplicates`), und ein DELETE mit 0 Zeilen heisst
> „war schon weg" (v32.69). Gemessen: von 99 Schreibvorgängen ohne RPC sind
> 20 PATCH, und vier davon sagten „gespeichert" nach nur `.error`, alle vier
> mit `return=minimal` (Profilfeld, Freundschaft annehmen, zwei Foto-Wege).
> Seither ist in `versprechen_check` ein PATCH mit Versprechen rot, wenn er
> die Zeilen nicht ansieht (`_gsSchreibOk`, `data.length`) oder sie mit
> `return=minimal` abbestellt. **`_gsSchreibOk` erkennt 0 Zeilen nur an einem
> Array** — wer ihn nimmt, schickt `return=representation` mit, sonst ist die
> Prüfung wieder halb.
>
> **Und die Zahl davor war keine Messung.** v33.50 schrieb „gemessen — rund
> 176 Stellen"; es war eine Schätzung über alle `if (r.error)`. Gemessen an
> der eigentlichen Klasse waren es vier. **Ein Wort wie „gemessen" gehört nur
> vor eine Zahl, die eine Rechnung hinter sich hat.**

**`sync_check.js` (seit v32.23) fragt die Umkehrung zu `save_check`:** dieser
prueft, ob das Gespeicherte im Geraet ankommt — jener, ob es aus der Cloud
auch **zurueckkommt**.

Die App schiebt drei Blobs hinaus (`user_plants` · `user_gardens` ·
`user_app_state`), gebaut aus **47** localStorage-Schluesseln. Der Rueckweg
(`stateMap` im Pull) ist eine **andere**, von Hand gepflegte Liste. Erster
Lauf: **46 von 47.** Der fehlende war `gs_reminder_prefs` — seit v24.26 im
Blob, in keiner Zeile des Rueckwegs, und vom Server-Cron gelesen. Die
abgeschaltete Erinnerung war serverseitig wirksam und nur EINEM Geraet
bekannt; das zweite schickte sein leeres `{}` hoch und schaltete sie wieder
ein.

**Die Schluesselliste liest er aus dem QUELLTEXT** (aus den drei Blob-Bauern),
nicht aus einer eigenen Tabelle. Wer dem Blob ein Feld hinzufuegt, ist damit
automatisch geprueft — und Frage 7 meldet ihn, solange er keinen Probewert
hinterlegt hat. Eine Liste, die man pflegen muesste, veraltet; eine, die sich
aus dem Code speist, nicht.

Zwei Fallen aus dem Bau, beide allgemein:

- **`gsCloudSync.flushNow()` ist nicht der Weg.** Das ist der Beacon-Pfad
  (`sync = true`) und geht mit rohem `fetch` an `sbFetch` vorbei — die
  Attrappe sieht nichts. Der erste Lauf meldete „0 Tabellen gepusht" und
  haette damit ALLE 47 Felder als fehlend gemeldet. Der echte Weg im Betrieb
  ist `markDirty(scope)` → `flushDebounced` (500 ms). **Ein Pruefstand, der
  nichts sieht, sieht auch keinen Fehler** — erst pruefen, ob er ueberhaupt
  etwas misst.
- **Falsche Probewerte ERFINDEN Befunde.** Mit `gs_streak = '{"n":7}'` meldete
  der Lauf vier Fehler, die keine waren: `_gsStreakApplyCloud` macht
  `parseInt` daraus und steigt bei `NaN` richtigerweise aus; mit einem Tag von
  vorgestern greift die Lueckenpruefung. In v31.98 haben falsche
  Beispieldaten einen echten Fehler VERDECKT — hier haetten sie drei
  erfunden. Beide Richtungen kosten dieselbe halbe Stunde.

**Und eine Regel fuer den Pull-Schutz:** der Guard aus v28.97 („ein leeres
Cloud-Array darf keine gefuellte lokale Liste ersetzen") prueft seit v32.23
auch **Objekte**. `ps_votes`, `gs_wissen_read`, `gs_dq_stats` und
`gs_reminder_prefs` sind keine Listen — fuer sie galt der Schutz nie.
**Derselbe Verlust, andere Klammern.** Wer einen Schutz fuer eine Datenform
baut, sieht nach, welche anderen Formen dieselbe Stelle passieren.

**Grenze:** geprueft wird der Weg localStorage → Blob → localStorage. Ob die
Cloud den Blob wirklich annimmt (RLS, Spaltentypen), sagt nur ein echter
Server; dafuer ist `save_check` mit seinen SERVER_WEGEN zustaendig.

**`storage_check.js` (seit v32.21) fragt, was auf dem Geraet LIEGEN BLEIBT,
wenn sich jemand abmeldet.** Keiner der vierzehn anderen fragte das — und
genau dort lag eine Klasse, die seit v29.10 **sechsmal** einzeln repariert
wurde (v29.10, v29.19, v29.44, v30.94, v30.97, v31.12): jedes Mal ein Fund,
jedes Mal ein Nachtrag in `GS_USER_KEYS`, nie eine Pruefung dahinter.

Erster Lauf: von 209 gesetzten Schluesseln ueberlebten **130** das Abmelden,
**123 davon standen in keiner Liste** — darunter `ps_api_key` (der persoenlich
hinterlegte Anthropic-Schluessel), `gs_global_api_key`, `gs_auth_db` (lokale
Anmelde-Ablage mit E-Mail-Adressen) und `gs_admin_pw_hash`. Dazu die zweite
Haelfte, die den Fund erst teuer macht: `getApiConfig()` las beide Schluessel
**ohne jede Anmelde-Pruefung** — auf einem geteilten Geraet scannte der
naechste Nutzer auf Rechnung des vorigen.

**Die Regel, die seither gilt und die der Pruefstand durchsetzt:**

> Jeder Schluessel, der das Abmelden ueberlebt, muss **namentlich** in
> `GS_KEEP_ON_LOGOUT` (oder `GS_KEEP_PREFIXES`) stehen.

`GS_KEEP_ON_LOGOUT` gab es seit v26.69 — mit neun Eintraegen und der Ansage im
eigenen Kopf: *„Dient als Doku."* **Eine Doku, die nichts erzwingt, waechst
nicht mit.** Wer einen neuen Schluessel anlegt, traegt ihn in eine der beiden
Listen ein, sonst meldet der Pruefstand ihn.

Fuenf Fragen (A ueberlebt/unbenannt · B in `GS_USER_KEYS` und ueberlebt
trotzdem · C als bleibend gefuehrt, aber weg · D in beiden Listen · E in einer
Liste, im Quelltext unbekannt). **Zwei Gegenproben, beide stellen den Fall
wirklich her** — ohne die zweite waere eine Pruefung, die C gar nicht mehr
rechnet, ebenfalls gruen.

Drei Dinge aus dem Bau, die allgemein gelten:

- **Ein Praefix ist kein Schluessel.** Der erste Bericht meldete
  `gs_aicalls_` als unklassifiziert — diesen Schluessel gibt es nie, nur
  `gs_aicalls_<datum>`. Praefix-Familien brauchen eigene Listen
  (`GS_USER_PREFIXES` / `GS_KEEP_PREFIXES`) und eigene Probewerte.
- **Ein sauberer Speicher ist kein sauberer Bildschirm.** `marketListings`,
  `farmState` und `_gsDev.registry` spiegeln geloeschte Schluessel im
  Arbeitsspeicher; ohne Ruecksetzen zeigt die Oberflaeche bis zum naechsten
  Neuladen die Inserate des vorigen Kontos. Und: bei `let` **wirft** ein
  `typeof` in der zeitlichen Totzone — jede Zuweisung braucht ihr eigenes
  `try/catch`.
- **Eine Schranke ist nicht dasselbe wie eine Loeschung.** Auf
  Bestandsgeraeten liegt der Schluessel schon; ihn bei einer bloss
  ABGELAUFENEN Sitzung zu vernichten waere Datenverlust an etwas, das der
  Nutzer selbst eingetippt hat. Deshalb gibt `getApiConfig()` ohne Anmeldung
  nichts heraus, statt zu loeschen — und der User-Wechsel-Zweig raeumt auf,
  sobald wirklich jemand anderes kommt.

**Grenze, ehrlich benannt:** geprueft wird der `localStorage`. IndexedDB und
die Cache-API prueft er **nicht** — dafuer ist `offline_check` zustaendig
(seit v32.22 mit den Eigentums-Fragen, siehe unten). Ein Foto in der
Warteschlange ueberlebt das Abmelden weiterhin; es geht seither aber nur noch
an das Konto, das es aufgenommen hat.

**Seit v32.25 oeffnet `contrast_check` JEDES Fenster selbst.** Bis dahin mass
er SECHS — die App hat rund vierzig. Fuer alles andere galt die Ansage aus
diesem Abschnitt: „wer Farbe in einem Modal setzt, das der Pruefstand nicht
oeffnet, rechnet selbst nach". **Niemand rechnet selbst nach.**

Die Liste von Hand zu verlaengern waere der falsche Weg gewesen — sie
veraltet, wie jede gepflegte Liste. Stattdessen dieselbe Entdeckung wie in
`wiring_check` Richtung 3: jeder Oeffner ohne Parameter, dessen Rumpf
`openModal(` enthaelt, wird wirklich aufgerufen und vermessen. **Neue Fenster
sind damit ab dem Tag ihrer Entstehung vermessen.** Die sechs von Hand
gestellten bleiben — sie brauchen Daten, die kein Oeffner allein herbeiruft
(Musterplan, Scan-Ergebnis).

Der erste Lauf fand **44 Stellen im Hellmodus und 56 im Dunkelmodus**, in
Fenstern, die noch nie jemand gemessen hatte. Vier Ursachen, und alle vier
sind allgemeine Regeln:

| Ursache | Regel |
|---|---|
| Text aus einem KIPPENDEN Merkmal auf FEST heller Flaeche | Eine feste Flaeche braucht eine FESTE Schrift. `--g-dark` wird im Dunkelmodus `#a5d6a7` — auf einem festen Pastellton sind das 1,0:1. |
| Fest dunkelgruene Schrift (`#1a3d1a`) auf einer Flaeche, die im Dunkelmodus dunkel wird | Umgekehrt: eine Schrift auf einer THEMEN-Flaeche nimmt ein Merkmal, keine feste Farbe. |
| FLAECHE aus `--g-main` / `--g-dark` / `--c-success` mit weisser Schrift | Fuellungen nehmen `--fill-brand` (hell `#1f6b2f`, dunkel `#2b7530` — beide tragen Weiss). Die Grün-Merkmale sind MARKEN-Toene und kippen. |
| `opacity` auf TEXT, um einen Zustand zu zeigen | Deckkraft senkt den Kontrast BLIND — sie fragt nicht, worauf der Text steht. „Gesperrt" zeigt man mit `filter:grayscale(1)` oder einer anderen Textfarbe. |

**Eine Lehre aus dem Aufraeumen selbst, und sie ist teuer:** ich habe
`background:#2e7d32;color:#fff;` global durch `var(--fill-brand)` ersetzt und
damit **21 nie gemessene Stellen** mitgenommen; die Ruecknahme traf dann 122
Stellen, weil die Gegenrichtung auch die urspruenglichen `--fill-brand`-Nutzer
erwischte. Die Datei war beschaedigt und musste aus dem letzten Commit
zurueckgeholt werden. **Eine Suchen-und-Ersetzen-Aktion ueber eine 5-MB-Datei
ist keine Aufraeumarbeit, sondern ein Eingriff** — jede Ersetzung braucht eine
erwartete Trefferzahl, gegen die sie prueft (`viele(alt, neu, name, 7)`), und
Farben werden nur geaendert, wo ein Messwert vorliegt.

> **Ein fester Kasten ueber allem macht jede Schicht darueber unmessbar**
> (v33.55). Die neue Teilen-Vorschau mass in `contrast_check` **0 Textstellen**,
> obwohl sie offen war. `verdeckt()` sammelt jeden festen, deckenden Kasten —
> und `#app` IST einer, ueber den ganzen Bildschirm. Gefragt wurde nur, ob er
> den Text ueberlappt, nicht, ob er UNTER ihm liegt: damit galt jeder Text in
> einem Dialog, der direkt am `<body>` haengt, als verdeckt. **Keiner dieser
> Dialoge war je vermessen.** Seither ordnet die Pruefung zwei feste Schichten
> auf oberster Ebene nach `z-index` (bei Gleichstand nach Dokument-Reihenfolge);
> in JEDEM Fenster kamen rund sechs Stellen dazu (`gsShowMushroomSeason` 0 → 14),
> und es blieb bei 0 unter AA. Dieselbe Klasse wie v31.78 („ein Fenster, das
> gar nicht aufging, sieht aus wie eines ohne Fehler") — gefunden, weil der
> Bericht die Zahl je Fenster nennt.

> **Ein Prüfstand, der etwas ENTFERNT, das die App in einer Variablen hält, misst es danach nie wieder** (Scheibe 5,
> CI zu #370). `contrast_check` räumte beim Start jedes Element mit „toast“ im Namen ab. Die App legt ihren einen
> Toast nur einmal an und merkt ihn sich (`_gsToastEl`): stand beim Start einer da — und vor Scheibe 5 stand immer einer
> da, „Sprache: Deutsch“ —, hing er danach ausserhalb des Dokuments, und jeder spätere Toast des Laufs blieb
> unsichtbar. Die Warn-Fläche trug weisse Schrift mit 4,07:1, die Unterzeile mit 3,51:1, in keinem Bericht. Gefunden
> hat es die Reparatur des Start-Toasts: ohne ihn wurde der Toast des Markt-Tabs sichtbar, mitten im Einblenden, und
> der Lauf war je nach Last rot. Seither blendet der Prüfstand Toasts während der Tabs und Fenster per Stil aus
> (sie kommen nach der Uhr und überdecken, was gemessen werden soll) und zeigt am Ende jeden Typ gezielt: nach dem
> Übergang vermessen, in zwei Formen (einzeilig, mit Unterzeile) und auf Weiss nachgerechnet — die Fläche ist
> halbdurchsichtig, Weiss darunter ist der ungünstigste Fall (ungerundet gerechnet: eine Rundung je Kanal höbe den
> gerechneten Wert um rund 0,04 über den gezeichneten). Ein Typ, der sich nicht zeigen lässt, ist rot, nicht
> still. **Wer im Prüfstand aufräumt, blendet aus oder ruft die Schliess-Funktion der App — er hängt nichts ab,
> worauf die App noch zeigt.** Und was nach der Uhr erscheint, wird gezielt gemessen, nicht zufällig.

**Seit v31.78 misst `contrast_check` in ZWEI Fenstern** — KI-Planer und
Blühkalender — und der Bericht nennt **je Fenster die Zahl der vermessenen
Textstellen**. Ohne diese Zahl sieht ein Fenster, das gar nicht aufging,
genauso aus wie eines ohne Fehler; genau das ist beim Einbau passiert (das
Aufräumen nach dem ersten Fenster blendete `#modal-content` mit aus). Zwei
weitere Regeln stecken drin: was von etwas **Festem oder Klebendem**
überlappt wird und was ein **scrollender Vorfahre abschneidet**, wird nicht
vermessen — `elementFromPoint` hilft im zweiten Fall nicht, weil es dort den
Vorfahren liefert und der das Element *enthält*, die Prüfung es also
durchwinkt.

**Und zwei Grenzen, die v32.12 gezeigt hat — beide gelten fuer jeden
Pruefstand, nicht nur fuer diesen:**

1. **Ein Pruefstand misst, was er ERREICHT.** Die neue Vorauswahl-Zeile machte
   die Scan-Karte hoeher; dadurch rutschte der Knopf „Gegenprobe starten"
   erstmals in den vermessenen Bereich — und meldete **2,15:1**. Der Fehler
   war seit v32.10 da. Ein neuer Fund heisst also nicht, dass die letzte
   Aenderung ihn verursacht hat; vor dem Beheben nachsehen, **seit wann** die
   Stelle so aussieht (`git stash` + denselben Pruefstand laufen lassen).
2. **Was keine Textstelle ist, sieht er nie.** Der Haken der Schrittliste ist
   ein `background-image` mit weissem SVG-Strich — im Dunkelmodus weiss auf
   `#a5d6a7`, also 1,64:1 und damit ein leerer Kreis. Kein Pruefstand hat das
   gemeldet, gefunden wurde es beim Nachsehen eine Zeile hoeher. Dasselbe gilt
   fuer `::before`-Inhalte und SVG-Fuellungen.

Und die Ursache in beiden Faellen war dieselbe wie in v31.20: **ein
`-d`-Token ist eine TEXTfarbe, keine Fuellung.** `--c-danger-d` ist hell
`#b71c1c` und dunkel `#ef9a9a`; als Hintergrund mit `color:#fff` ist das
einmal 6,6:1 und einmal 2,15:1. Wer eine Flaeche faerbt, nimmt eine feste
dunkle Farbe oder schreibt eine `body.dark`-Regel dazu.

**Seit v31.77 misst `contrast_check` auch im Planer-Fenster.** Er rendert den
KI-Planer mit dem Musterplan aus `scripts/_seed.js` (`MUSTERPLAN` +
`AGRONOMIE`), **ungefaltet** — ohne `gsPPTabify`, weil verborgene Abschnitte
nicht gemessen werden — und scrollt ihn in Bildschirmhöhen durch. Der erste
Lauf fand **24 Stellen hell und 19 dunkel**, darunter „Vorbeugen:" mit 1,08:1
(heller Text auf fest weissem Kasten) und den Knopf „Plan speichern" mit
2,70:1. Wer ein weiteres Fenster prüfen will: dieselbe Stelle in
`contrast_check.js` erweitern, nicht einen zweiten Prüfstand bauen.

**Seit v32.07 fragt `touch_check` zweierlei:** zu kleine Antippflaechen *und*
Bedienelemente, die **seitlich aus dem Bildschirm ragen**. Ein Knopf halb
draussen ist so unerreichbar wie einer mit 8×8 px. Gemeldet wird nur, was im
NORMALEN FLUSS liegt — `position:absolute` ist ausgenommen, sonst meldet er die
grossen Emoji-Wasserzeichen hinter den Ueberschriften (Wissen, Rezepte,
Heilmittel, Community), die absichtlich ueber den Rand ragen.

Zwei Dinge aus dem Bau, die allgemein gelten:

- **Eine Gegenprobe, die den Fall nicht herstellt, beweist nichts.** Der erste
  Versuch (`width:600px`) wurde vom Flex-Container auf 380 px gestaucht und ragte
  gar nicht hinaus. Erst `min-width:600px` erzeugt den Fall.
- **Ein ad-hoc-Skript ist kein Gegenbeweis zu einem gegengeprueften Pruefstand.**
  Zwei Debug-Skripte massen den Marktplatz-Knopf „innerhalb" und brachten mich
  dazu, den Fix zurueckzunehmen — der Pruefstand meldete ihn danach sofort
  wieder. Wer widersprechende Messungen hat, misst beide Staende mit
  **demselben** Werkzeug.

> **Ein Quiz ist eine Auskunft, und auch die falschen Antworten lehren** (v33.182). Das Schnell-Quiz der Startseite wertete „Nur gekocht“ bei allen 362 Speisepilzen als falsch und „Ja, essbar“
> als richtig, auch bei der roh giftigen Morchel. Beim Bärlauch stand „Ja, essbar“, und seine Warnung „LEBENSGEFAHR: Verwechslung mit Herbstzeitlose“ kam nicht vor. Bei 802 giftigen Arten galt
> „Nicht essbar“ als falsch, weil „Giftig“ richtig war. Zwei Fälle waren grün: Sie prüften, ob die richtige Antwort zur Art passt, nie die falschen. Jetzt sagt `_gsQuizFrage`, was richtig und was
> sicher falsch ist, für das Schnell-Quiz und die Ersatzfrage des Tagesquiz. „Essbar“ ohne Zusatz gilt nur bei Stufe 0, ohne Warnung, ohne gefährlichen Doppelgänger und mit einer Speise im
> Eintrag (188 von 3'135). Ein Speisepilz heisst immer „Nur gut durchgegart, nach Pilzkontrolle“. Gibt der Eintrag keine sichere Antwort her, fragt das Quiz etwas anderes.
>
> **Eine Zusage braucht jeden Eintrag der Art, eine Warnung nur einen.** Die erste Fassung las den einen Eintrag, nach dem gefragt wird. Eine Gegenlese fand den Rest: Vor grossen Mengen Ackersenf warnt nur
> einer von vier Einträgen, „Nur als Tee“ galt bei Arten als falsch, deren zweiter Eintrag einen Tee nennt, und „Nur für Tiere giftig“ stand als falsche Antwort neben einem Text über Weidevieh.
>
> **Die Frage des Tages ist auf jedem Gerät dieselbe.** Die Antwort hing an `_gsSammelSicher`, und das kennt die eigenen, vom Scanner gelernten Arten und die Vorlagen, die zwei Sekunden nach dem Start dazukommen. Zwei
> Leute hätten am selben Tag Verschiedenes gelesen. Jetzt zählen nur Einträge der Liste.
>
> **Stufe 0 ist nur eine Angabe, wenn der Eintrag etwas zu Risiken sagt.** 38 Einträge trugen sie ohne ein Wort dazu, darunter „Rainweide“ (Liguster) und Geissblatt; 26 davon gelten seit v33.172 als
> ungeprüft, zwölf bleiben (Artischocke, Weissfichte). Gefunden hat es das Lesen der fertigen Antwortliste gegen bekannte Giftgattungen, kein Fall.
>
> **Die Sperre gehört in die Rechnung.** Alle Vorräte des Quiz liessen ungeprüfte Einträge weg. `dqBuildQuestion` selbst entwarnte, sobald man ihm einen gab: 1'475 von 9'863 erzwungenen Fragen hatten
> „Nicht giftig“ oder „Essbar“ als richtige Antwort (gemessen auf v33.175 von einer anderen Sitzung; auf v33.176 sind es 1'357 von 9'037). „Üben“ wäre der Weg dorthin gewesen; nachgestellt fragte es solche Karten schon bisher nicht.
> Jetzt fragt die Rechnung selbst zuerst `_gsQuizArt`.
>
> **Eine Antwort, der eine Bedingung fehlt, ist eine falsche Antwort.** „Nur gut durchgegart, nach Pilzkontrolle“ stimmt beim Steinpilz. Beim Grauen Tintling fehlt „kein Alkohol“, und dagegen hilft kein Garen. Die
> Regel dafür gab es schon bei den Rezepten (`_gsPilzOhneAlkohol`); das Quiz ruft sie jetzt, statt eine eigene Liste zu führen. Und derselbe Pilz stand unter zwei lateinischen Namen einmal essbar und einmal
> giftig in der Liste: Wer eine Art fragt, sucht sie auch unter ihrem anderen Namen.
>
> **Was niemand gesehen hat, ist nicht geübt.** „Üben“ legte Karten zu Gift und Essbarkeit an, zeigte sie nie und buchte sie als richtig: Nach blossem Öffnen stand „1 heute geübt“ da (12 von 40 Versuchen). Ein Zähler
> hängt an der Antwort der Person, nicht an der Funktion, die bucht.
>
> **„Nie leiser“ gilt gegen JEDE Stelle, die etwas sagte.** Zwei Fragen nannten dieselbe Stufe verschieden: Stufe 2 hiess im Schnell-Quiz „Mässig giftig“ und in der Ersatzfrage „Leicht giftig“,
> Stufe 3 „Giftig“ und „Stark giftig“. Wer zwei Fassungen zusammenlegt, nimmt je das stärkere Wort. Gemessen wurde mit einer Matrix: jede Art, vier Fragen, vorher und nachher, mit dem Code der
> Seite.
>
> **Ein `>>` rechnet mit 32 Bit und Vorzeichen.** Die Tageszahl der Ersatzfrage ist ab dem 1. Januar 2028 jeden Tag grösser als 2^31. Der Fragetyp wurde an 342 von 366 Tagen negativ, und die Frage brach ab. Der Fall stellt jetzt auch
> 60 Tage von 2028. (60 Gegenproben.)

**`touch_check` misst seit v32.25 ZWEI Breiten** — 412 px und 320 px (iPhone SE,
aeltere Android-Geraete). Eine Antippflaeche, die bei 412 passt und bei 320 aus
dem Bild laeuft, faellt sonst niemandem auf; der Bericht nennt die Breite bei
jedem Fund. **Seine andere Grenze bleibt** — es misst nur die elf
Bildschirme. Und für Farbe gilt unverändert: **wer Farbe in einem Modal setzt,
das der Prüfstand nicht öffnet, rechnet selbst nach.**

**Drei Fallen beim Kontrast-Messen**, alle in v31.77 durchgemacht:

1. **Ein Verlauf macht `backgroundColor` durchsichtig.** Wer die Elternkette
   hochsteigt, misst einen Grund, der gar nicht dort ist.
2. **Verlaufsstufen sind oft `rgba(…, 0.08)`.** Deckkraft ignorieren heisst
   mit sattem Dunkelgrün rechnen, wo fast Weiss steht — 13 Fehler, die es
   nicht gibt.
3. **Was von etwas Festem oder Klebendem überlappt wird, darf nicht vermessen
   werden.** Hit-Testing allein reicht nicht: eine Kopfleiste mit
   `pointer-events:none` fängt keinen Treffer ab und verdeckt trotzdem.

Das ist kein akademischer Hinweis. In v31.76 habe ich wegen Falle 1 zwölf
Stellen von `#88a888` auf `var(--muted)` geändert — auf dem dunklen 3D-Feld
sind das **6,87:1 vorher und 1,83:1 nachher**. Eine gute Stelle kaputt gemacht,
um eine Falschmeldung zu bedienen. In v31.77 zurückgenommen. **Eine Farbe erst
ändern, wenn der Messwert reproduzierbar ist.**

**Und: eine feste Farbe kann selten beide Modi bedienen.** `#bf360c` ist hell
richtig (5,6:1) und dunkel falsch (2,8:1). Für Text auf Themenflächen die
Variablen nehmen (`--c-warn-d`, `--c-success-d`, `--text`); umgekehrt braucht
eine **fest helle** Fläche eine **fest dunkle** Schrift — dort wird
`var(--c-success-d)` im Dunkelmodus zu Hellgrün auf Hellgrün.

**Seit v33.59 ist `contrast_check` ein Tor** (Exit 1 unter AA) — in dieser
Reihenfolge: erst die Sitzung und die Daten aus `_seed.js`, dann der Exit-Code.
Ein Tor über einer abgemeldeten App hiesse „der Anmeldebildschirm ist lesbar“.
`render_check` und `field_check` urteilen weiter nicht (Brett ec73).

Beide sollen **0** melden. Wenn nicht, ist es entweder ein echter Fund oder
eine Falschmeldung des Prüfstands — und die zweite Möglichkeit ist schon
dreimal eingetreten (Chip-Leisten, die absichtlich hinausragen; Emoji, deren
`color` nichts über die Darstellung sagt; ein rotierender Ladekreisel, dessen
gemessene Grösse vom Winkel abhing). Erst nachsehen, dann ändern.
