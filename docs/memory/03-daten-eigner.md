# 03 · Daten-Eigner — wem welcher Zustand gehoert

Fuer jede Frage gibt es EINEN Ort, der sie beantworten darf, und EINE
Funktion, die dort liest oder schreibt. Wer daneben einen zweiten Ort anlegt,
baut die Falle aus `05-fallen.md` A nach. Die Tabelle ist `CLAUDE.md` §3.3 in
Kurzform; dort steht zu jeder Zeile die Geschichte.

| Frage | Eigner (Quelle) | Lesen / schreiben ueber | Nie |
|---|---|---|---|
| Wo ist die Person? | `localStorage.gs_user_location` | — | die globale `userLocation` (Alias) |
| Ist sie angemeldet? | `localStorage.gs_sb_token` | `sbIsLoggedIn()` | den Token im Code zwischenspeichern |
| Welcher Plan/Tier? | Supabase `v_user_entitlements` | Server | `localStorage` fuer Server-Entscheidungen |
| Ist sie Admin? | Server, `rpc/is_admin_user` | `gsIsAdmin()`, Spiegel `gs_is_admin` | eine E-Mail-Liste oder ein Hash im HTML |
| Welche Pflanzen hat sie? | `ps_myplants` (→ `myPlants`) UND `gs_plantings` (→ `plantings`) | `_gsPflanzeFinden(id)` sagt Liste + Speicherfunktion; Zahl ueber `gsPflanzenZahl()` | `myPlants.find` an einer neuen Stelle — die Haelfte fehlt |
| Was ist heute faellig? | `p.tasks[key] = {active, intervalDays, lastDone, snoozedUntil?, vorgezogenAuf?}` | `gsGetDueTasks()` (beide Listen, heute + 2 Tage) / `_gsTaskDays(t)` | `getDaysUntilDue` mit drei Argumenten (rechnet ohne Sensor) |
| Was ist an einem Tag? | dieselben Quellen + Tagebuch, Pflanzungen, Ernte, Wetter, Messwerte, Plaene, Kulturdaten | `gsKalenderEreignisse(von, bis)` — EINE Antwort, 9 Ereignisarten | eine eigene Schleife in einer neuen Anzeige |
| Was steht im Tagebuch? | Gartentagebuch + `p.diary` + Cloud-Spiegel `gs_garden_diary_cache` | `gsTagebuchAlle()`; loeschen `gsTagebuchDelete` (mit `_gsSchreibOk`) | eine vierte Quelle ohne den Fall „ohne Daten" in `kalender_check` |
| Wie wird abgehakt, und was gilt als abgehakt? | `p.tasks[key].lastDone` + ein Eintrag in `p.diary` mit `source` (`quick_done` oder `done_all_due`) | abhaken: `gsQuickDone(id, key)` (auch `doneTask` und der Kalender gehen dorthin), alle auf einmal: `gsDoneAllDue()`; lesen: `_gsTbAbgehakt(e)`, Titel `_gsTbTitel(e)` | `lastDone` setzen ohne Verlaufseintrag; `e.source === 'quick_done'` an einer neuen Stelle; `e.title` roh anzeigen |
| Wen ruft man bei einer Vergiftung an? | `GS_NOTFALL_NUMMERN` (145 · Ausland · 144 · 112, mit Pruefdatum; Quelle Tox Info Suisse) | Fenster `gsNotfallOeffnen()`; Menue-Suche `_gsMenuNotfallTrifft(q, tags)`; im Chat `_gsNotfallStufe(t)` | eine Nummer an einer neuen Stelle als Literal; ein Erste-Hilfe-Satz ohne Quelle |
| Was wurde gescannt? | `gs_scan_history` (`SCAN_HISTORY_KEY`), Deckel 200, Fotos nur auf 24 | Liste `_gsBuildScanHistList()`; Zeit `_gsScanZeit(h)` | ein Zeitfeld direkt (`ts`/`timestamp`/`createdAt` je nach Schreiber) |
| Was sagt Lina, was weiss sie? | Supabase `coach_conversations` / `coach_messages` (geraeteuebergreifend) | `gsOpenLina` (neueste 100), `gsLinaSend`; Kontext `gsLinaContext()` | `gsBrain` (entfernt), ein zweiter Chat |
| Was soll Lina ueber die Person wissen? (seit L1, v33.116) | `gs_lina_profil` (state-Blob, geht beim Abmelden), drei Felder aus `GS_LINA_PROFIL_WERTE`, mit uid | lesen `_gsLinaProfil()` (nur die eigene uid), schreiben `_gsLinaProfilSchreiben()` (Rueckgabe von setItem, `markDirty('state')`), Kontextzeile `_gsLinaProfilZeile()` nur mit Einblick, Rueckweg `_gsLinaProfilEingang` | Freitext; ein Wert ausserhalb des Vokabulars; ein leeres Objekt als Loeschen (reist nicht); das Profil in der Gift-Gegenprobe oder in einer Warnung |
| Welche Geraete, welche Messwerte? | `gs_geraete`, `gs_messwerte`, `gs_geraete_regeln`; gekoppelte Geraete: Supabase `devices` ist die Instanz | `gsGeraete()`, `_gsMesswerteAnhaengen` / `gsMesswertEintragen`, `gsRegelnPruefen(id)` (3 Zustaende) | `push` auf die Messwerte; Status eines gekoppelten Geraets lokal raten; `if (metric === …)` |
| Wie heisst eine Messgroesse? | Supabase `metric_catalog` → `gs_metric_catalog`, Rueckfall `GS_METRIC_KATALOG_START` | `_gsMetricLabel(k)` | `k.label_de` |
| Ist eine Art giftig / essbar? | die ART (alle Eintraege desselben Binomens), nicht der Eintrag | `_gsArtAnzeige(sp)`; `_gsVorsichtigste(_gsArtGruppe(hit))`; essbar: `gsIstEssbar(sp)`; giftig als Liste oder Zahl: `gsIstGiftig(sp)` (= Filter „☠️ Giftig", seit v33.71) | `DB.find`, `sp.tox` direkt, `tox === 0` als „essbar", eine eigene Zaehlregel neben dem Filter (das Lexikon zaehlte 598 statt 675) |
| Welche Giftstufe nennt die KI — und wie wird sie weitergegeben? (seit v33.109) | die Antwort der KI (`r.toxicity`, `r.toxic`) | lesen `_gsScanKiStufe(t)`, Plakette `_gsScanKarteTox`, Marke `_gsAltTox`; was die KI SELBST sagte und was weitergeht: `_gsScanKiAngabe(r)` (ganze Zahl oder null, „giftig“ als `toxic`; nach dem Prüfwerk nie die eingesetzte Stufe der Liste); eine gewählte Alternative, eine Korrektur und der Weg zurück tragen die Angabe der KI (`_gsScanNeueArt`), das Prüfwerk nimmt die höhere Stufe, neben „giftig“ der KI nie „Essbar“ — auch beim direkten Scan mit Stufe UND „essbar“ der KI, mit und ohne Eintrag der Liste; die Essbarkeit bleibt dann offen (null), nie false: das läse `_gsScanKiWarnung` als „nicht essbar“ der KI —, der Verlauf speichert und zeigt die höhere (seit v33.115) | `toxInfo(r.toxicity \|\| 0)`, `Number(r.toxicity)`, `r.toxicity \|\| 0`; eine erfundene Stufe; die eingesetzte Stufe der Liste als Angabe der KI; die Stufe der Liste über die der KI legen, bevor das Prüfwerk sie sieht |
| Welche eigenen Arten (Scan, KI-Steckbrief) stehen in der Artenliste? (seit S2, v33.99, 08.12.2026) | `gs_confirmed_species` (geht beim Abmelden) und `gs_user_species_db` (bleibt auf dem Geraet, je Eintrag mit `uid`) | `gsEigeneArtenLaden(anlass)` beim Start, Anmelden, Nachladen und nach jedem neuen Eintrag, Abmelden raeumt; ein eigener Eintrag ist „nicht geprueft" (`_gsEigeneArt`: tox null bei einer Entwarnung, nie essbar); Anzeige `_gsToxInfo`, Quiz `_gsQuizArt`; jeder Zwischenspeicher an der Laenge der Liste in `_gsArtenListeNeu`; ein Abgleich gegen die Liste fragt `_gsListenEintrag(sp)` (eine eigene Art ist kein Eintrag der Liste); seit S1 (v33.100) speichern beide Schreiber nur den Beleg (`_gsBelegAusScan`, keine KI), KI-Texte stehen in `ki_alt` (eine Warnung nur als EXAKTE Entwarnung, `gsWarnungLeer`), das Detail zeigt `_gsBelegeHtml` (Gattungssatz ohne giftige Art: Stufe 1 genannt, sonst nur die Zahl), entfernt wird über `gsEigeneArtEntfernen`; seit der Nachlese: unveraendert bleibt die Liste unberuehrt (`_gsEigeneArtenSig`), eine eigene Art mit Warnung bleibt neben einer Community-Art (seit A0 auch eine Warnung als Text: `_gsEigeneArtWarnt`, auch in `_gsArtSchonDa`), eine abgeloeste Kennung fuehrt zum abloesenden Eintrag (`_gsArtUmleitungZiel`, `_gsFavHat`), die Stufe der KI ab 1 steht unter „Belege“, kein `ki_essbar`; seit den Lesefunden zu S1: Wikipedia nur bei genau diesem Titel, eine spaete Antwort nur in ihren Kasten, „Gattung sp.“ ist keine Art (`_gsLatTeile`), ein eigener KI-Text ist beim Sammeln und im Ueben eine Warnung, wenn er keine exakte Entwarnung ist | ein `DB.push` eines eigenen Eintrags am Lader vorbei; `toxInfo(sp.tox \|\| 0)`; ein neuer Laengen-Speicher ausserhalb von `_gsArtenListeNeu`; ein Scan-Abgleich ohne `_gsListenEintrag`; eine Warnung über das Praefix „Kein…“ als Entwarnung lesen; „keine davon giftig“ über eine Gattung; ein Woerterbuch fuer fremde Namen mit `{}` statt `Object.create(null)`; `(r.toxicity || 0) + '/5'` fuer die KI (`_gsScanChatGift`); ein „essbar“ der KI an die KI, wo die Liste die Art nicht geprueft kennt (`_gsListeZumEssen`); nach einem `await` in einen Kasten mit derselben id schreiben, ohne zu fragen, ob es derselbe ist; `_gsWarnungEcht` auf Text aus fremder Hand |
| Welche Art steht in einem Text? | Artenliste | `_gsArtenTreffer(text)` (ganzer Name/Binomen; Familie des Umgangsnamens; bei mehreren KEINE waehlen) | den Vergleich aus `getSmartAnswer` nachbauen |
| Welche Arten NENNT Linas Antwort — als Karten darunter? (seit A2a, v33.110) | Artenliste | `_gsLinaArtKarten(text)` (nur ganzer Name oder Binomen, nie ein Teil eines Bindestrich-Worts (`_gsLinaBindestriche`, auch Halbgeviertstrich ohne Leerzeichen und weiches Trennzeichen), der laengste Name gewinnt, nur Eintraege der Liste, Stufe ueber `_gsArtAnzeige`, eine Karte je Name); antippen `gsLinaArtKarteOeffnen` (ueber Lina, `_gsUeberLina`) | den Familien-Zug von `_gsArtenTreffer` als „genannt“; Name oder Stufe aus dem Text der KI; beim Zeichnen etwas laden |
| Welches Quiz heute, welche Serie? | `dqDayKey()` (UTC, wie der Server); `gs_dq_stats` | `dqStatsBuchen(correct)`, `dqSerie()` (die LEBENDE Serie), `dqNaechsteFrage()` | `stats.streak++`, lokale Mitternacht |
| Welche Lernkarten? | `gs_dq_training` | `gsTrainingLaden()` / `gsTrainingBuchen(schluessel, richtig)` | direkt schreiben; `gs_dq_stats` mitzaehlen |
| Welche Quiz-Kategorie? | `_shared/quiz_gen_regeln.mjs` (`QUIZ_KATEGORIEN` + Alias), gespiegelt `GS_QUIZ_KATEGORIEN` | `_gsQuizKatLabel(slug)` (unbekannt → leer) | den Slug roh anzeigen |
| Der Garten-Zwilling? | `gs_garden_twin` | `gsTwinGet` / `gsTwinSave`; `gsTwinNormalize` klemmt | direkt parsen; Meter (`x_m`) aufs Foto (`ix`) legen |
| Mischkultur? | Supabase `plant_companion_matrix` / `v_companion_lookup` | Planer (`_gsZuNah` ist die eine Abstandsregel) | eine Nachbarschaftstabelle im Code |
| Darf getrackt werden? | `gs_consent.analytics` (Opt-in) | `_gsAnalyticsErlaubt()`; Ereignisse nur aus `GS_EVENTS` | `analytics_events` ohne Ja; Fotos, Standort, Namen, Eingabetext |
| Der KI-Schluessel? | Server (`ai-proxy`); persoenlich `ps_api_key` | `_gsAiTarget`, `_gsAiAnfrage`; `getApiConfig()` gibt ohne Anmeldung nichts; „ist die KI da?" → `gsKiVerfuegbar()` | ein globaler Schluessel im `localStorage` |
| Wie viel KI darf sie heute? (seit v33.59) | `KI_GRENZEN` in `_shared/ki_tor.mjs`, gebucht ueber `fn_ai_kontingent_reservieren` (Migration nicht angewandt) | `kiTor` / `kiFreigeben` in jeder KI-Function; Plan mit dem TOKEN der Person | eine Zahl in einer `index.ts`; den Plan mit Service-Role lesen (sieht keine Zeile → still `free`) |
| Welche Pilzarten kennt das Modell, ab wann gilt ein Pilz als bestimmt? (seit v33.64) | `pilzWissenAuswahl` / `PILZ_SICHER_AB` in `_shared/pilz_wissen.mjs`, App `GS_PILZ_SICHER_AB` | `edge_check` 80_pilz, `scan_check` PZ1–PZ7 | ein `.limit(N)` auf `mushroom_register`; eine eigene Schwelle; die Essbarkeit aus der Artenliste statt aus dem Register; ein Ergebnis unter einem anderen Foto (`gsPilzAbbrechen`: neues Foto, Öffnen, Schliessen lösen die laufende Bestimmung ab — auch durch das Warten der Anzeige auf Übersetzungen hindurch, `gsMushroomRenderResult(j, gilt)`) |
| Welchen Satz zeigt die App bei einer Ablehnung des KI-Proxys? | `KI_SAETZE` in `ki_tor.mjs`; Typen in der App `GS_KI_PROXY_SAETZE` | `_gsAiProxySatz` (der Satz des Servers gewinnt) | einen Satz aus dem HTTP-Status raten |
| Preis, Rueckkehr-Adresse, Startangebot, Lifetime-Entzug? (seit v33.59) — und seit v33.63 der ganze Ablauf: was darf gekauft werden (`checkoutPlan`), welche Checkout-Parameter (`CHECKOUT_PARAMETER`), welcher Kunde (`kundeFinden`), welches Abo kuendigen (`portalZiel`), welche Ereignisse (`STRIPE_EREIGNISSE`) | `_shared/zahlung_regeln.mjs` — EIN Modul (ein zweites `stripe_regeln.mjs` gibt es nicht) | die Stripe-Functions; `stripe-admin-extend-webhook` abonniert aus `STRIPE_EREIGNISSE` | ein zweites Modul fuer dieselbe Frage; einen Preis, eine Adresse oder ein Flag aus dem Rumpf der Anfrage |
| Ist die Zahlung angekommen? | Server, `v_user_entitlements` | `_gsBillingPruefen()` | `?billing=success` als Beleg |
| An welche Push-Dienste wird gesendet? (seit v33.59) | `PUSH_HOSTS` in `_shared/push_helfer.mjs` = CHECK `push_subscriptions_endpoint_push_dienst`; Abos je Nutzer `ABOS_JE_NUTZER` = `fn_push_subs_deckel` | `pushEndpunktOk`, `abosAuswaehlen` | einen Endpunkt, den die Person selbst geschrieben hat, ungeprueft; eine der zwei Zahlen allein aendern |
| Welche gespeicherten Plaene? (seit v33.59) | `gs_plans_v2` (`GS_USER_KEYS`); nur lokal gespeicherte gestempelt in `gs_plans_wartend` (`GS_KEEP_ON_LOGOUT`, 20 je Konto, 90 Tage ab dem Parken) | `gsPlans` (`parken` je Konto, −1 = `gs_plans_v2` bleibt; `parkGrund`, `nurLokalBehalten`) | einen Plan ohne Eigentuemer einem anderen Konto zeigen; einen nur lokalen Plan beim Kuerzen opfern |
| Bild eines anderen Nutzers? | eigener Supabase-Speicher (`SB_URL_DEFAULT`); serverseitig `fn_gs_bild_url_ok` (Migration nicht angewandt) | `_gsFremdBild(u)` | `_gsSafeUrl` fuer fremde Bilder (prueft nur das Schema) |
| Referenzbild einer Art? (seit v33.74) | Community-Fotos (eigener Speicher) vor Wikipedia (`upload.wikimedia.org`); beim Pilz Name, Latein und Essbarkeit aus dem Register (`_gsPilzVerwechsler`), nie aus der Artenliste | `_gsCommunityBilderHolen(spId)` / `_gsWikiBildHolen(lat)`; gezeichnet von `gsLoadSpeciesImage` und `gsScanVergleichOeffnen` | Wikipedia ohne Antippen fragen; ein Bild ohne Nachweis (`_gsWikiDateiSeite`); einen Netzfehler als „kein Bild" merken |
| Wie heisst sie oeffentlich? | `profiles.display_name` bzw. ein gewaehlter Name | `_gsOeffentlicherName(gewaehlt, opts)` | die E-Mail oder ihr lokaler Teil, auch nicht als Vorgabe |
| Woher kommt die Backend-Adresse? | fest im Code (`SB_URL_DEFAULT`) | — | `gs_sb_url` / `gs_sb_key` aus dem Speicher (seit v33.59 nie gelesen, beim Aufraeumen entfernt) |
| Was „sagt“ eine Pflanze? (Pflanzen-Stimme) | die Messwerte und Regeln ihrer Geraete (`gsRegelnPruefen`), der Pflegeverlauf `p.diary`; der Verlauf des Gesagten in `gs_pflanzen_stimme` (nur auf dem Geraet, geht beim Abmelden) | `gsPflanzenStimmeAntwort(p, frage)` — der eine Leser, Befunde aus `gsPflanzenStimmeBefunde(p)`; Verlauf ueber `_gsStimmeVerlauf` / `_gsStimmeSchreiben` / `_gsStimmeRaeumen`; neue Werte nur ueber `gsGeraeteCloudAbgleich`. Schutzziel: kein Urteil ohne einen Wert von heute, dessen Zeit nicht nach jetzt liegt (`_gsStimmeBisJetzt`, Toleranz 5 Minuten), an einem Geraet, das meldet; kein Satz ueber alle oder keine Messwerte, den nicht alle Geraete der Pflanze tragen; kein Befehl — was sich nicht entscheiden laesst, sagt weniger. Zeiten als Zeit (`_gsStimmeMs`), nie als Text. Ob eine Reihe heute gemessen hat, fragt EINE Funktion fuer Schnellfrage und Stand (`_gsStimmeHeuteGemessen`): „ich habe keinen aktuellen …“ steht nicht da, wenn ein Geraet, das meldet, heute einen Wert hat; ein brauchbarer Wert, der keine Zahl ist, nimmt seiner Reihe „alle“ und „jeder“. Keine Entwarnung („Nach deiner Regel nicht“, beim Licht „liegt nicht unter deiner Untergrenze“), solange an der Rolle ein Wert von heute an einer Untergrenze haengt, die sich nicht pruefen laesst (Befund `unklar` oder `unlesbar`): dann „deine Regel dazu lässt sich nicht prüfen“; „Nach deiner Regel ja“ bleibt. Pruefstand `stimme_check`: 260 Faelle und 220 Mutationen bei jedem Lauf, fuenf benannt gleichwertige mit Differenzlauf, die Schutzziele als Invarianten ueber 4'000 Zufallswelten — eine Liste und ein Zufallslauf, kein Beweis fuer „jeder Teil“ (gemessen 22.12.2026: zweite Liste, 44 Mutationen, 41 rot und 3 gleichwertig; dritte Liste, 73 Mutationen, nach der vierten Runde 70 rot und 3 gruen, alle drei benannt; das Orakel der dritten Pruefung mit zwoelf Startwerten ueber 288'000 Antworten: Schutzziel 1 samt Richtungs-Zusatz und 3 null, Schutzziel 2 null ausser 145 Treffern der benannten Grenze „Zeit spaeter am selben Tag“); wer die Rechnung aendert, schreibt die Mutation dazu | ein Satz ohne Wert, Zeit und Quelle; ein Befehl oder „gerade“; ein Urteil aus einem Wert, der nicht von heute ist oder dessen Zeit nach jetzt liegt; zwei Zeiten als Text vergleichen; ein „alle“/„jeder“/„kein“, das nur die gezeigten Zeilen zaehlt; eine zweite Rechnung neben `_gsStimmeHeuteGemessen`; eine Entwarnung neben einer Untergrenze von heute, die sich nicht pruefen laesst; `lastDone` als Giesszeit; `last_seen_at` als Alter des Werts; eine Rolle ausserhalb von `GS_STIMME_GROESSEN`; der Schluessel direkt (CLAUDE.md §3.3) |

## Die vier Speicherlisten — jeder neue Schluessel steht in genau einer

| Liste | Bedeutung | wo |
|---|---|---|
| `GS_USER_KEYS` | wird beim Abmelden geraeumt | `grep -n 'var GS_USER_KEYS' index.html` |
| `GS_KEEP_ON_LOGOUT` | ueberlebt das Abmelden — namentlich, mit Grund | `grep -n 'var GS_KEEP_ON_LOGOUT' index.html` |
| `GS_USER_PREFIXES` / `GS_KEEP_PREFIXES` | Familien wie `gs_aicalls_<datum>` | daneben |
| `GS_LISTEN_EINGANG` | die Listen, die aus Cloud, Snapshot oder Backup zurueckkommen — geschrieben NUR ueber `_gsListeEinspielen` (Sieb, Speicher, Variable) | `grep -n 'GS_LISTEN_EINGANG' index.html` |
| Form statt Praefix | wenn ein Praefix Nachbarn mitnaehme (`GS_DQ_ALT = /^gs_dq_\d{4}-\d{2}-\d{2}$/`) | `gsClearUserDataKeys` |

`storage_check` meldet jeden Schluessel, der das Abmelden ueberlebt und in
keiner Liste steht. **Ein Schluessel aus Literal + `+` erklaert eine Familie**
— sie muss in eine Liste passen.

**Und ein Schluessel, dessen Inhalt eine FORM hat, hat GENAU EINEN
Schreiber** (v33.34). `gs_weather_cache` hatte zwei: der Wetter-Lader
schreibt `{ts, data, lat, lon}`, der Planer eine Karte
`{"lat,lon": {ts, data}}` — gelesen EINMAL beim Start, spaeter ganz
zurueckgeschrieben. Wer den Planer benutzte, warf den frischen Wetterstand
weg; Frost- und Regenzeilen im Kalender verschwanden, ohne dass etwas
meldet. Wer eine zweite Form braucht, braucht einen zweiten Schluessel
(`gs_weather_cache_planer`) — und der gehoert in eine der vier Listen.
Pruefstand: `robust_check` „Wetter-Zwischenspeicher · ein Schluessel, ein
Schreiber".

## Was zwischen Geraeten reist — und wie

Drei Blobs: `user_plants` · `user_gardens` · `user_app_state`, gebaut aus
`_gsBuildStateBlob` (Hinweg) und gelesen ueber `stateMap` im Pull (Rueckweg).
**Beide Wege pflegen** — ein Feld, das nur im Hinweg steht, reist nur zufaellig
(`gs_reminder_prefs`, v32.23); eines nur im Rueckweg nie. Der Schreiber ruft
`markDirty('state')` selbst (der Auto-Track ist durch den eigenen
`setItem`-Wrapper verdeckt). Der Pull MERGT, er ersetzt nicht (v32.36), und
ein leeres Cloud-Array oder -Objekt ersetzt keine gefuellte lokale Liste.
Dazu der Snapshot (Backup) — ein Zustand muss in BEIDE Blobs (v33.28).
`sync_check` liest die Schluesselliste aus dem Quelltext und meldet jeden ohne
Probewert.

## Was bewusst NICHT reist

Messwerte (`gs_messwerte`) — dafuer ist die Tabelle `device_readings` da.
Das Changelog-Archiv wird nicht vorgeladen. Die Warteschlangen in IndexedDB
(`pending_*`) tragen die `uid` des Einreichers; der Flush ueberspringt Fremdes,
loescht es nicht (v32.22).
