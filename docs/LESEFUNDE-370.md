# Lese-Prüfung PR #370 ((ki) Scheibe 5, v33.104) — 08.12.2026

Kopf `7772acb`, gestapelt auf `6f8dbbe` (Nachlese v33.103, seit 20:41 auf main als `21d1576`). Drei unabhängige Leser
(Datenverlust · zwei Geräte · Normalfall), echte Funktionen in Chromium mit gestelltem Server, NEU gegen ALT (Basis).
Gefahren u. a.: Konto A → B und A → A, Warteschlangen-Rennen, Uhr zurück, 5 h Hintergrund, Handänderung ohne Stempel,
zwei Seiten gegen einen gemeinsamen Server (Postgres-Format mit Mikrosekunden), alle 37 Hunks von `index.html` einzeln.

**Ergebnis: kein Blocker, nichts „wichtig“ — es wurden keine Skeptiker gebraucht.**

- **Daten:** in jedem gefahrenen Fall gleich oder besser als ALT. Ruhiger Takt 5 Anfragen, 0 Blobs (ALT 11–14); 12 Blob-Lesungen
  je sichtbarer Stunde; 211 statt 514 Anfragen je Stunde. Ein ungesendeter lokaler Stand nimmt immer den vollen Weg (gleicher Merge wie ALT).
- **Warteschlange:** das Rennen ist behoben und bestätigt — ALT verliert eine zweite Ernte und ein Löschen, die während eines laufenden
  Uploads eingereiht werden, NEU liefert alles aus.
- **Konto-/Abmelde-Wechsel:** kein Stempel, Merker, Schlüssel-Memo, Push oder Sitzungsstand von A wirkt für B; `gsEigeneArtenLaden('anmelden')`
  läuft in jedem Tick synchron, ohne Anfrage, nach der Personen-Prüfung und außerhalb von `_neben`; eigene Arten von A erscheinen nicht bei B
  (damit ist die „nicht gemessene“ Stelle aus dem Bericht der (ki)-Sitzung gemessen). Admin-Marke P1: ALT leckt, NEU nicht.
- **Zwei Geräte:** ein einzelner, mehrere und gleichzeitige Änderungen kommen binnen eines Taktes; fremder Push zwischen eigenem Push und Takt
  wird erkannt; Ping-Pong endet im selben Endstand wie ALT; Löschmarken kommen an.
- **contrast_check** ist strenger geworden, nicht lockerer (altes Orange: altes Skript grün, neues rot).

## Kleine Funde (alle nicht vor dem Merge; an (ki) als Nachträge gemeldet)

| # | Fund | Schwere |
|---|---|---|
| Z1 | Release-Text v33.104 („was du auf einem anderen Gerät änderst, kommt **wie bisher** an“): eine Ernte, die auf einem anderen Gerät NUR in `garden_harvests` / `user_scans` entsteht, ändert keinen Blob-Stempel und kommt im ruhigen Takt erst bei der nächsten Rückkehr in den Vordergrund (≥ 25 s) oder mit dem vollen Durchgang (bis ~17 min). Nichts geht verloren (zeilenweise geschrieben), aber „wie bisher“ ist zu stark. Vorschlag: „meist binnen Minuten, spätestens nach einer Viertelstunde oder wenn du die App wieder öffnest“. | klein |
| Z2 | `docs/SPEICHER-V2.md`: der Absatz „Stand Scheibe 5“ steht mitten in der Tabelle und zerreißt sie (Zahlen darin stimmen, nachgemessen). | klein |
| Z3 | Rollen-/Admin-Spiegel, Alt-Sensoren und Schlüssel-Refresh laufen nur im vollen Lauf (≤ 15 min + Takt); ein entzogenes Admin-Recht bleibt bei scheiterndem `is_admin_user` und Profil-„nein“ im UI-Spiegel stehen (bewusst: „ein Fehler ist keine Antwort“; Server lehnt jede Aktion ab). Vorschlag: ein lesbares Profil-„nein“ ist eine Antwort und setzt den Spiegel auf 0; sonst einen Satz im Kommentar. | klein |
| Z4 | Vorbestehend / info: Handänderung in einer Blob-Zeile ohne neues `updated_at` bis ~16 min unsichtbar (Betriebsregel in SPEICHER-V2 §3); eine Ernte aus dem alten Warteschlangen-Rennen, die schon verloren ist, wird nicht nachgeschoben; die Sprache wird nicht mehr bei jedem Tick nachgeschoben (kein Server-Leser von `user_preferences.language` gefunden); vier direkte Garten-Schreiber setzen `_gsEigenerPush` nicht (ein Tick mehr nach Plan-Speichern); `window._gsNebenLesen` ist global statt je Lauf; ein `console.warn` je Tick bei scheiternden Stempeln; offline läuft `gsSyncPullNow` nicht los (WebViews mit falschem `onLine`: Hülle treibt es aus NetworkCallback). | info |
| Z5 | `contrast_check` (jetzt ein Tor): ein ungeklärter Exit 1 in 9 Läufen auf dem Kopf (vermutlich Speicherdruck im geteilten Lauf: zweimal „Target crashed“ bei render_check, eine Kernel-OOM-Meldung), Wiederholungen grün. Wird er in CI rot: Toast erst nach der Eintrittsanimation messen (CLAUDE.md §7.1). | info, beobachten |

**Nicht prüfbar von hier:** echtes PostgREST, ein echtes zweites Gerät, Safari/Firefox, gedrosselte Hintergrund-Timer, alte Clients bei `updated_at`.
