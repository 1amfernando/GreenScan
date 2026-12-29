# CLAUDE.md — Onboarding für AI-Agenten in GreenScan

> Dieses Dokument ist die Eintritts-Datei für **jede AI-Session** (Claude Code,
> Cursor, externe Agenten) in diesem Repo. **Lies es zuerst, bevor du Code
> editierst.** Es gehört zusammen mit `STATUS.md` (operativer Snapshot) und
> `ROADMAP.md` (Meilensteine).
>
> **Kurz mit Absicht** (seit 22.12.2026): jede Sitzung liest diese Datei bei
> JEDEM Schritt mit, vorher waren das 245'000 Token. Hier steht nur, was jede
> Sitzung immer braucht. **Neue Lehren, Messungen und Begruendungen kommen ins
> Tagebuch `docs/CLAUDE-TAGEBUCH.md`** (dieselben Abschnittsnummern: §3.3, §4a
> bis §4f, §7.1), nicht hierher — `robust_check` „Memory" deckelt diese Datei.
> Kurzform fuer JEDE KI: `docs/memory/`, neun Dateien. Wer eine Regel aendert,
> aendert sie an beiden Stellen.

> **Sparsam arbeiten — gilt für jede Sitzung und jeden Agenten** (Fernando, 08.12.2026). Am 07. und
> 08.12. brachen die zwei geplanten Läufe nach drei Sekunden ab: Nutzungslimit erreicht. Jeder Aufruf,
> den eine Sitzung spart, bleibt für die Arbeit einer anderen übrig. Darum:
> 1. **Bündeln:** unabhängige Befehle in EINEM Aufruf; gezielt lesen (`grep -n`, `sed -n`), nie
>    `index.html` oder diese Datei ganz.
> 2. **Unteragenten und Workflows nur für Arbeit, die wirklich breit und parallel ist** — nie für eine
>    Prüfung aus drei Befehlen, nie „zur Sicherheit“ eine zweite Meinung.
> 3. **Lokal die Prüfstände, die die Änderung berühren;** die volle Suite beim Bump (die Läufe danach,
>    §4d) und bei Änderungen über viele Bereiche — alle fährt die CI ohnehin an jedem PR.
> 4. **Warten statt abfragen:** kein Polling; ein Kontroll-Termin höchstens alle vier Stunden, nach drei
>    leeren hintereinander aufhören. Was zwischen den Sitzungen liegen bleibt, sammelt die Austausch-Runde
>    ein (`docs/AGENTEN-NETZ.md` §2); dafür braucht niemand einen eigenen Termin.
> 5. **Gegnerische Prüfung mit Schutzziel (§5):** eine Runde; eine weitere nur, wenn die vorige etwas an
>    der Sicherheitslinie gefunden hat.
> 6. **Kurz berichten:** Ergebnis, Offenes, was Fernando entscheiden muss — nichts doppelt.
> 7. **Konstant im Austausch, und zwar beim Ereignis** (Fernando, 22.12.2026: „Die Agenten sollen konstant
>    kommunizieren.“): Wer etwas findet, das eine andere Sitzung trifft, an derselben Stelle arbeitet, fertig
>    ist oder auf jemanden wartet, sagt es ihr sofort und direkt (`node scripts/austausch.mjs wer <Stelle>`
>    nennt die Adresse). Eine Nachricht, wenige Sätze, mit dem, was sie tun oder wissen muss; keine Antwort,
>    die nur „gelesen“ sagt. Eine schlafende Sitzung zu wecken kostet ihren ganzen Kontext, oft 400'000 Token.
> 8. **Nichts überbauen** (Fernando, 22.12.2026: „effizienter sein und das overingeneering im Blut haben“): die
>    kleinste Änderung, die den gemessenen Fehler schliesst. Vor einem neuen Werkzeug, Prüfstand, Helfer oder
>    Dokument zwei Fragen: Gibt es das schon? Wie oft hätte es geholfen (zählen)? Im Zweifel weglassen.
>
> **Sparsam heisst nicht ungeprüft:** was behauptet wird, ist gemessen — nur nicht zweimal.

## 1 · Was ist GreenScan?

Schweizer PWA für Naturbestimmung — **3'369 Arten in 4'570 Einträgen**
(Pflanzen, Pilze, Bäume, Kräuter, Moose, Flechten, Algen). Jede Zeile der
Liste trägt EINEN deutschen Namen; 660 Arten haben mehr als eine, der
Bärlauch vier. Wer eine der beiden Zahlen anzeigt, nimmt `gsArtenZahlen()`
und schreibt das passende Wort daneben — `nutzersicht_check` E9 misst es
(v33.04). Live unter `https://green-scan.ch/` (kanonisch MIT Bindestrich; `greenscan.ch` ohne Bindestrich ist nur die Mail-Domain). Hosting:
**Cloudflare Pages** (`greenscan-app`) — und **zusätzlich Netlify**
(`green-scanswitzerland`), siehe §2.1. Backend: **Supabase** (Auth, Storage,
Postgres mit RLS).
KI: **Claude (Anthropic)** — User bringt eigenen API-Key oder Admin hinterlegt
einen globalen Key in Supabase (`fn_get_global_api_key` RPC).

Keine Build-Pipeline, kein npm. Reine statische Files. Editieren = direkt
deployen, sobald der Hoster den Branch zieht. Ausgeliefert wird, was
`scripts/bau.py` nach `dist/` legt: Kopien, nur `index.html` ohne Kommentare
und Einrueckung (§2.1).

### 2.1 · Zwei Hoster — was das bedeutet (Stand v31.08)

An jedem PR bauen **beide**: Cloudflare Pages (`greenscan-app`) und Netlify
(`green-scanswitzerland`). Das war bis v31.08 nirgends dokumentiert, obwohl es
für jede Änderung an Auslieferungs-Dateien wichtig ist.

**Konsistent, weil bewusst so gebaut** — geprüft, nicht vermutet:

- **Ausgeliefert wird `dist/`** (`scripts/bau.py`, Positivliste): Netlify ueber
  `netlify.toml`, Cloudflare Pages ueber Build command und Ausgabeordner in den
  Projekteinstellungen (**erst nach den Klicks des Betreibers**,
  `docs/status/2026-12-22-schlanke-auslieferung.md`;
  bis dahin liefert Cloudflare das Repo-Wurzelverzeichnis). `dist/index.html`
  ist die schlanke Fassung (`scripts/schlank.py`): gleiches Programm, gleiche
  Zeilennummern, keine Kommentare; bearbeitet wird nur die Quelle. Neue Datei, die die
  App laedt: in `scripts/bau.py` UND in den Fall „Web-Root“ eintragen.
  Rote Cloudflare-Vorschau mit „can't open file … scripts/bau.py“: der Branch hat
  die Datei noch nicht — `main` hineinholen, kein Befund am Code.
- **`_headers` gilt auf beiden.** Netlify wertet dieselbe Datei aus — CSP,
  HSTS, COOP und Permissions-Policy greifen also überall gleich.
- **`_redirects` gilt auf beiden.** Die Datei sagt es sogar selbst:
  „Format identisch zu Netlify".
- **`<link rel="canonical" href="https://green-scan.ch/">`** steht in
  `index.html:11` (seit v29.23). Suchmaschinen bekommen dadurch unabhängig vom
  ausliefernden Host dieselbe kanonische Adresse — kein Duplicate-Content.

**Was beim Arbeiten zu beachten ist:**

- Eine Änderung an `_headers` oder `_redirects` wirkt auf **beiden** Hostern.
  Nie annehmen, es gebe nur Cloudflare-Semantik.
- `manifest.json` nutzt relative `start_url`/`scope` (`/?source=pwa`, `/`).
  Wer die PWA von der Netlify-Adresse installiert, bekommt eine **eigene**
  Instanz mit **eigenem** localStorage — andere Herkunft, andere Daten. Für
  Support-Fälle relevant: „meine Pflanzen sind weg" kann schlicht die falsche
  Adresse sein.
- Der Anon-Key ist öffentlich by design und die Daten sind über RLS geschützt;
  eine zweite Auslieferung ist deshalb **kein** Datenrisiko.
- **Seit v33.59 kennt die Zahlung nur EINEN Ursprung als Rückkehr.**
  `EIGENE_URSPRUENGE` / `eigenerUrsprung` in
  `supabase/functions/_shared/zahlung_regeln.mjs` nimmt die Netlify-Adresse
  bewusst nicht auf: eine Stripe-Rückkehr von dort endet auf `green-scan.ch`.
  Soll die Netlify-Produktion bleiben, gehört sie dort hinein — sonst
  abschalten (Entscheidung, STATUS §2).

  > **COOP `same-origin-allow-popups` heisst: auf der Rückkehrseite ist
  > `window.opener` `null`** (v33.59, Gegenprüfung r2, in Chromium
  > nachgestellt). Ein Fenster, das über einen fremden Ursprung (Stripe) auf eine
  > Seite des eigenen Ursprungs zurückkehrt, hat danach keinen Opener mehr — für
  > den eigenen Ursprung wie für die Netlify-Adresse; ohne COOP ist er da. Der
  > Rückkehr-Handler in `index.html` verlangte `popup=1` UND `window.opener` —
  > damit schloss sich das Stripe-Fenster nie, es lud die ganze App. Seit v33.59
  > erkennt er das Fenster an `popup=1` allein (die App setzt es nur, wenn sie
  > wirklich ein Fenster geöffnet hat; kehrt das Hauptfenster selbst zurück, sagt
  > es die Marke `gs_billing_selbes_fenster` in `sessionStorage`), meldet über
  > `BroadcastChannel('gs-billing')` an das Hauptfenster (`_gsBillingMeldung`) und
  > schliesst sich. Ein `BroadcastChannel` gilt nur innerhalb EINES Ursprungs —
  > von der Netlify-Adresse aus erfährt das Hauptfenster die Rückkehr erst, wenn
  > das Fenster zu ist. Wer einen Ablauf über ein zweites Fenster baut, prüft ihn
  > mit der COOP aus `_headers`, nicht ohne — und wer eine Kopfzeile setzt, sucht
  > die Stellen im Code, die von ihr abhängen. **Gemessen ist das seit dem
  > Nachzug unter der ECHTEN Kopfzeile** (`sicherheit_check` 98_schluss_d, zwei
  > Prüfserver, einer spielt Stripe; `scripts/sicherheit/_kopfzeilen.js` liefert
  > das Repo mit allen Kopfzeilen aus `_headers` aus): der Opener ist null — ohne
  > die Kopfzeile nicht —, die Meldung über den `BroadcastChannel` kommt genau
  > einmal an, das Fenster schliesst sich. Der erste Fall spielte die Folge mit
  > `noopener` auf EINEM Ursprung nach: er mass die Rechnung, nicht die
  > Kopfzeile. Gemessen ist Chromium; Safari und Firefox von hier nicht.

**Teilweise beantwortet (01.09.2026).** Der Netlify-Bot kommentiert an jedem PR
mit einer Deploy-Preview-Adresse der Form
`https://deploy-preview-<PR>--green-scanswitzerland.netlify.app`, zuletzt an
PR #83 mit dem Vermerk „Deploy Preview … ready". **Belegt ist damit:** Netlify
baut pro PR eine eigene Vorschau, und diese Vorschauen sind erreichbare
Adressen. Das ist nützlich — sie sind der einzige Weg, einen Stand vor dem
Merge auf einem echten Telefon anzusehen (den QR-Code hängt der Bot an).

**Weiterhin nicht verifiziert:** ob die nackte Adresse
`green-scanswitzerland.netlify.app` eine öffentliche Produktions-Auslieferung
bedient oder nur die Vorschauen existieren. Die Netzwerk-Richtlinie der
Claude-Cloud-Umgebung blockiert ausgehende Verbindungen dorthin
(`CONNECT … 403`), der Bot-Kommentar sagt dazu nichts. Wer es prüfen kann:
einmal aufrufen und hier eintragen — und dann entscheiden, ob die zweite
Auslieferung bleiben soll.

**Gemessen am 22.12.2026 (Netlify-Schnittstelle, nur lesend):** Netlify liefert `main` als
Produktion aus (Deploy `c07a35a`, „ready“), und die Hauptadresse des Projekts ist dort `green-scan.ch`.
Wer die Domain im DNS wirklich bedient, ist von hier nicht messbar. Und **eine rote Netlify-Vorschau
mit „git ref pull/N/head does not exist“ ist kein Befund am Code**: Netlify fragt Sekunden nach dem
Öffnen, bevor GitHub die PR-Adresse angelegt hat (5 von 5 PRs am 22.12.); der nächste Push baut sie neu.

**Warum das nicht egal ist:** existiert sie öffentlich, ist sie eine zweite
PWA-Installationsquelle mit **eigenem** localStorage (siehe oben) — und damit
eine wiederkehrende Support-Frage.

**Überholt (gemessen 23.12.2026): `https://green-scan.ch` ist aus der Cloud-Sitzung erreichbar**
(`curl -s https://green-scan.ch/sw.js | grep -m1 VERSION`); `*.pages.dev` und `*.netlify.app` weiter nicht.
Davor galt: **`green-scan.ch` selbst ist von hier aus nicht erreichbar** (geprüft
01.09.2026, ebenfalls `CONNECT … 403`). Eine Claude-Cloud-Session kann die
**Live-Seite also nicht abrufen** — weder um ein Deployment zu bestätigen noch
um einen Nutzer-Report nachzustellen. Was von hier aus geht:

- die App **lokal** aus dem Repo rendern (`scripts/render_check.js` und die
  drei anderen Prüfstände, §7.1),
- die Deploy-Meldung der Cloudflare-Pages-Bot-Kommentare am PR lesen.

**Und die Vorschau-Adressen ebenfalls nicht** (geprüft 01.09.2026). Der
Cloudflare-Bot hängt an jeden PR zwei Adressen an — eine pro Deploy
(`<hash>.greenscan-app.pages.dev`) und eine pro Branch
(`<branch>.greenscan-app.pages.dev`). Beide sehen aus wie der naheliegende
Ausweg. Beide liefern dasselbe `CONNECT … 403`:

```
curl -sS https://54e6aba1.greenscan-app.pages.dev
curl: (56) CONNECT tunnel failed, response 403
```

Der Proxy-Status nennt es beim Namen: `connect_rejected · gateway answered
403 to CONNECT (policy denial)`. Dasselbe gilt für die Netlify-Vorschauen.
**Nicht noch einmal probieren** — die Sperre gilt für alles ausserhalb der
Freigabeliste, nicht für einzelne Hostnamen.

Wer schreibt „live verifiziert", muss also sagen, **womit** — sonst ist es
geraten. Für echte Live-Prüfungen braucht es Fernando oder eine Umgebung ohne
diese Sperre.

## 2 · Repo-Struktur

```
GreenScan/
├── index.html           # Monolith (HTML + CSS + JS, rund 6,3 MB; Zeilenzahl: STATUS.md §1) — DIE App
├── data/plants.v1.js    # Artenliste mit teils mehreren Einträgen je Art (§1) — separat gecacht
├── assets/              # Bibliotheken, SELBST gehostet (§3.8): Leaflet, Three.js,
│                        assets/pdfjs/4.0.379/ (pdf.js, Version im Pfad, seit v33.59 — vorher cdnjs),
│                        assets/fonts/ (DM Sans + Playfair Display als woff2, seit v33.59 — vorher Google Fonts);
│                        assets/atelier/1/ (Pflanze und Pilz von innen in 3D, eigener Code, seit v33.170; Version im Pfad, Bauplan docs/ATELIER.md);
│                        Lizenztexte liegen daneben (LICENSE-*.txt, OFL 1.1 bzw. Apache-2.0)
├── sw.js                # Service Worker (Cache-Version gs-vXX: Cache, Teilen-Ziel POST /teilen seit v33.55, Push) — sein altes Changelog liegt in docs/_archiv/SW-CHANGELOG.md
├── supabase/functions/  # Edge-Function-Verzeichnisse + _shared (Scan/Pilz/Schädling/Stripe/Push/i18n …)
│                        _shared/ = zwölf reine ESM-Module, von Deno UND Node importierbar (§7.1 edge_check):
│                        auth_vergleich · ingest_regeln · loeschung_regeln · push_helfer · quiz_gen_regeln ·
│                        sensor_push_regeln · modelle (v33.58) · ki_tor · zahlung_regeln · markt_regeln ·
│                        plan_antwort (die vier v33.59) · pilz_wissen (v33.64) — AUSLIEFERUNG.json: was ausgeliefert wird
├── supabase/migrations/ # SQL-Migrationen (alle idempotent; von den 20261110_* sind zwei live — §3.6, FUER-FERNANDO §30) — Zahlen: STATUS.md §1
├── manifest.json        # PWA-Manifest (share_target fuer FOTOS seit v33.55 — vorher nur Text/Link per GET; kein file_handlers, das stand hier bis v33.54 falsch)
├── _headers             # Cloudflare Edge: CSP, HSTS, COOP, Permissions-Policy
├── _redirects           # Weiterleitungen (/app, /datenschutz, /teilen). Seit v33.126 KEINE Regel „/x → /x.html" (Cloudflare leitet zurueck: Schleife) und kein SPA-Rueckfall
├── 404.html             # Falsche Adresse → Status 404 (seit v33.126; ohne diese Datei liefert Cloudflare fuer alles die App)
├── install.html         # Marketing-Landingpage für PWA-Installation
├── offline.html         # SW-Fallback bei kompletter Offline-Situation
├── sitemap.xml, robots.txt
├── netlify.toml         # Netlify baut dist/ (python3 scripts/bau.py) und liefert nur das aus
├── scripts/bau.py       # Positivliste → dist/ (nicht eingecheckt); Pruefstand: auslieferung_check
├── scripts/schlank.py   # nimmt dist/index.html Kommentare und Einrueckung, Zeile bleibt Zeile (GS_BAU_ROH=1: ohne)
├── icons/               # PWA-Icons (192/512, maskable, svg)
├── android/             # Android-Huelle (seit v33.49): nackte WebView, liefert die App AUS DEM PAKET
│                        unter https://green-scan.ch aus (die Quelle selbst, nicht die schlanke Fassung) · `bash android/build.sh` → APK · README.md
├── scripts/             # Prüfstände (§7.1) + pruefstaende.sh (fährt alle, seit v32.94 mit perf; wie viele: STATUS.md §1) + package.json
│                        UND package-lock.json (Playwright + ESLint, NICHT im Root; das Lockfile ist seit v33.59 eingecheckt — CI fährt `npm ci`)
│                        scripts/apk/ = drei Java-Fahrer fuer apk_check (ExportFahrer, KanalFahrer — seit v33.53; GeteiltFahrer seit v33.56)
│                        scripts/sicherheit/, scripts/edge/, scripts/rls/ = die Fall-Dateien von sicherheit_check,
│                        edge_check und rls_check (seit v33.59; eine Datei mit `_` vorn ist ein Helfer, kein Fall)
├── .github/workflows/   # pruefstaende.yml (alle Prüfstände auf jedem PR) · weekly-cleanup.yml — seit v33.59
│                        Fremd-Actions auf vollen Commit-SHAs (nicht Tags); `pruefstaende.yml`: `persist-credentials: false`,
│                        `npm ci` gegen das Lockfile, nur `contents: read`; `weekly-cleanup.yml` ohne Rechte auf
│                        Workflow-Ebene (nur am Job) — es BEHÄLT die Zugangsdaten bewusst (`git push --delete`)
├── .claude/             # workflows/greenscan-audit.js (acht Audit-Blickwinkel, jeder Fund gegengeprüft — seit v33.72) · workflows/austausch-runde.js (§5) ·
│                        agents/gs-auditor.md + gs-gegenpruefer.md (nur lesend) ·
│                        skills/orchester (`/orchester <Auftrag>`: Opus dirigiert) mit agents/gs-autor.md (Fable), gs-bauer.md (Sonnet), gs-helfer.md (Haiku) · launch.json
├── docs/austausch/      # das Brett: ein Eintrag je Datei, über das sich alle KI-Sitzungen austauschen (§5) · Werkzeug scripts/austausch.mjs
├── docs/status/         # die Routine-Einträge: ein Eintrag je Datei, neueste zuletzt (seit 22.12.2026; ältere: STATUS.md §0)
├── docs/                # lebende Doku · docs/_archiv/ = 55 historische Aufträge/Audits (seit v32.69 aus dem Root) · docs/AUDIT-2026-11-11.md = 70 gegengeprüfte Funde aus zwei Läufen; die offenen stehen mit Anker auf dem Brett
├── AGENTS.md            # Zeiger für Werkzeuge, die CLAUDE.md nicht von selbst laden
├── CLAUDE.md            # ← diese Datei (kurz; das Ausführliche: docs/CLAUDE-TAGEBUCH.md)
├── STATUS.md            # Aktueller Stand (was läuft, was nicht)
└── ROADMAP.md           # Priorisierte Meilensteine
```

Solange ein Hoster noch das Repo-Wurzelverzeichnis ausliefert (§2.1), sind `docs/`,
`supabase/`, `scripts/` dort abrufbar. Seit v32.69 tragen diese Pfade
`X-Robots-Tag: noindex` (`_headers`) und stehen in `robots.txt` — ein 404
lässt sich auf Cloudflare Pages per `_redirects` nicht erzwingen. Neue
interne Dateien gehören nach `docs/`, nie in den Root.

Aus demselben Grund stehen seit v33.59 `.env`, `.env.*`, `*.key`,
`supabase/.env` und `**/service-account*.json` in `.gitignore`: eine Datei mit
Zugangsdaten im Wurzelverzeichnis wäre nach einem `git add -A` nicht nur im
öffentlichen Repo, sondern auch unter `https://green-scan.ch/.env` abrufbar.

> **`.gitignore` kann eine Pflichtdatei verschlucken — und `git add -A`
> schweigt dazu** (v33.59). Der Workflow fuhr ab v33.59 `npm ci`, das ein
> Lockfile verlangt; `/scripts/package-lock.json` stand aber in
> `.gitignore` (gleich unter dem Eintrag für `node_modules`), und das Lockfile kam deshalb nie im Repo an — ohne Warnung,
> ohne Fehler beim Commit. Erst der Lauf ohne Datei zeigte es. **Wer eine Datei
> zur Pflicht macht, sieht nach, ob sie wirklich eingecheckt ist**
> (`git ls-files <pfad>`), nicht nur, ob sie lokal daliegt. Und wer eine Zeile
> in `.gitignore` schreibt, fragt, ob je eine Pflichtdatei darunter fallen kann.

## 3 · Konventionen

### 3.1 · Versionierung
- Versions-Format: `vMAJOR.MINOR` (z.B. `v30.79`). Aktuell: siehe `GS_VERSION`
  in `index.html` und `CACHE_VERSION` in `sw.js`. Bei Bumps **immer beide
  syncen** + `meta name="app-version"` im `<head>`. Seit v33.72 ein Skript:
  `node scripts/_bump.js --von vA.B --nach vC.D` setzt alle vier Marker, hält
  den Changelog-Deckel und prüft das Ergebnis — sein Kopf sagt, was beim
  Stapeln auf einen noch nicht gemergten Vorgänger gilt (`--basis` = dessen
  Kopf, erst umnummerieren, dann einziehen). `_headers` Zeile 1 steht seit
  v33.59 fest und ist kein Marker mehr.
- **Welche Nummer frei ist, sagt `node scripts/austausch.mjs naechste`** — Version
  UND STATUS-Kürzel, gerechnet über main und die frischen Branches. „Die nächste
  nach main" ist es nicht: am 16.11.2026 trugen vier Branches zugleich v33.59 und
  sechs das Kürzel (je); wer als Zweiter merged, nummeriert alle fünf Marken um.
  Gezählt werden LINIEN (Vorfahren und Kopien desselben Release-Titels sind eine), und
  „überholt" heisst: main trägt deine Nummer schon für etwas anderes (17.11.: sieben Branches).
  **Vergeben wird die Version vom Koordinator:** `naechste` nennt seine Adresse und überspringt, was er in
  `docs/WARTESCHLANGE.md` schon versprochen hat (22.12.: zwei neue Sitzungen nahmen zwei versprochene Nummern,
  weil kein Branch sie trug). Vor dem Bump fragen; das Kürzel nimmt jede Sitzung selbst.
- Commit-Message-Format: `vXX.YY: <kurze Aussage>` + Markdown-Body mit
  Bullets pro Bereich (Sicherheit / UX / Feature). Beispiel siehe letzte
  Commits auf `main`.
- **Pflicht bei jedem Bump: ein neuer Eintrag ganz oben in `GS_RELEASES`**
  (`index.html`, gesucht mit `grep -n "window.GS_RELEASES = \["`). Der
  „Was ist neu"-Dialog und der Über-Modal-Changelog lesen ausschliesslich
  diese Liste. Seit v31.13 prüft der Dialog, ob `GS_RELEASES[0].v` der
  laufenden `GS_VERSION` entspricht, und **bleibt sonst aus** — vergisst
  du den Eintrag, sehen die Nutzer gar keine Release-Notizen mehr.
  *Warum die Prüfung existiert:* zwischen v30.04 und v31.12 wurde die
  Liste nicht gepflegt. Über hundert Updates lang zeigte der Dialog die
  Notizen von v30.03 unter der jeweils neuen Versionsnummer.
  Felder: `v`, `date`, `headline`, `summary`, optional `user_summary` /
  `user_items` (werden bevorzugt gerendert). **Reiner Fliesstext** — die
  Werte werden beim Rendern escaped, Markup in den Strings wirkt nicht.
- > **Ein Eintrag in `user_items` ist ein OBJEKT `{emoji, bold, text}`, keine
> Zeichenkette** (v33.00). Ein roher String kommt im Renderer an, der `it.bold`
> liest — und an einem String ist das `String.prototype.bold`, eine FUNKTION
> und damit wahr: auf dem Bildschirm stand dreimal
> `function bold() { [native code] }`, `it.text` war `undefined`. Vierzehn
> Auslieferungen lang, bis Fernando es fotografiert hat. `gsAutoUserItems`
> normalisiert das jetzt (`_gsRelItem`), aber die Hausform bleibt das Objekt.
>
> **Und ein Emoji ist ein ZEICHEN, kein Escape** (v33.29). `'\U0001f4da'` ist
> **kein** JavaScript-Escape — JS kennt nur `\uXXXX` und `\u{…}`; aus der
> Zeichenkette wird woertlich `"U0001f4da"`. Genau das stand in **elf**
> Eintraegen aus v33.27 und v33.28 auf dem Bildschirm, zwei Auslieferungen
> lang. Entstanden ist es beim Schreiben mit einem Python-Skript, das seine
> eigenen Escapes durchgereicht hat. **Emoji werden als Zeichen geschrieben**
> (`'📚'`), nie als Escape; `nutzersicht_check` E4b prueft es seither, beide
> Schreibweisen.
>
> **Und der Pruefstand dafuer war gruen.** `nutzersicht_check` E4 ersetzt
> `GS_RELEASES` durch eine EIGENE, korrekt geformte Attrappe und sieht die
> echten Daten nie. **Ein Fall, der nur eine Attrappe rendert, prueft die
> Vorlage — nicht die Ware.** E4b rendert seit v33.00 die zwanzig neuesten
> ECHTEN Eintraege.

**Seit v31.36 ist die Liste zweigeteilt.** In `index.html` stehen nur noch
  die **neuesten ~12** Einträge (vorher alle 383 — 787 KB, 14 % der Datei,
  bei jedem Kaltstart geparst). Alles Ältere liegt in
  `data/releases.v1.js` (`window.GS_RELEASES_ARCHIVE`) und wird erst geladen,
  wenn jemand den Changelog im Über-Modal öffnet.
  - Neue Einträge kommen weiterhin **oben in `index.html`** dazu — daran
    ändert sich nichts.
  - Wer die **vollständige** Liste braucht: `gsAllReleases()`, nie
    `GS_RELEASES` direkt. Letzteres sind nur die inline vorhandenen.
  - Wird die Inline-Liste zu lang, wandern die ältesten Einträge an den
    **Anfang** von `data/releases.v1.js` — die Reihenfolge ist überall neu → alt.
  - Das Archiv ist bewusst **nicht** in `SHELL_URLS` vor-gecacht: sonst lädt
    jeder gut 1 MB (536 Einträge, Stand v33.01) für einen Bildschirm, den die
    meisten nie öffnen. Der Kopf von `data/releases.v1.js` behauptete bis
    v33.01 das Gegenteil — **zwei Dateien beschrieben denselben Mechanismus
    gegensätzlich, und die falsche Hälfte klang plausibel.**

> **„Zu lang" braucht einen Auslöser** (v33.01). Aus den 12 waren **100**
> geworden — 138 KB, bei jedem Kaltstart geparst, also genau der Zustand,
> gegen den die Teilung gebaut wurde. Niemand hat etwas falsch gemacht: jede
> Sitzung hat oben brav ihren Eintrag angehängt, und „wenn die Liste zu lang
> wird" stand nur in einem Kommentar. **Eine Regel ohne Auslöser ist eine
> Bitte.** `robust_check` „Changelog“ deckelt jetzt bei 20 und misst im selben Zug
> die zweite Pflicht dieses Abschnitts, die bis dahin ebenfalls kein Prüfstand
> kannte: **`GS_RELEASES[0].v === GS_VERSION`** — wird der Eintrag vergessen,
> bleibt „Was ist neu" bei *allen* Nutzern still aus (das ist die Sperre aus
> v31.13, und sie schweigt bewusst).
>
> Und die Messung dazu, weil sie gegen die Erwartung ausfiel: **die Startzeit
> hat sich nicht messbar geändert.** 5+5 Läufe `perf_check` unter 4×-Drosselung,
> DCL-Median 1'704 vs 1'748 ms, Mittelwerte 1'716 vs 1'713 ms bei einer
> Streuung von 190 bzw. 300 ms je Gruppe. Sicher ist nur das Kleinere: 138 KB
> weniger Datei, 42 KB weniger nach gzip — bei jedem Update, für jeden.
> **Der Umzug bleibt richtig; die Begründung ist die Übertragung und die
> wiederhergestellte Bauform, nicht ein Tempogewinn, den ich nicht belegen
> kann.**

### 3.2 · Branches
- `main` ist Produktion. NIE direkt darauf pushen.
- Feature/Audit-Branches: `claude/<thema>-<id>` (von Claude-Cloud-Sessions
  automatisch vergeben). Lokale Sessions: bitte gleichnamiges Schema.
- PR-basierter Merge ist Pflicht.

### 3.3 · Single Source of Truth pro Domäne

**Ein Zustand, ein Schreiber; eine Frage, eine Funktion.** Bevor du einen Wert liest, speicherst, zählst oder
abgleichst, schlag nach, wem er gehört: kurz in `docs/memory/03-daten-eigner.md`, vollständig in
`docs/CLAUDE-TAGEBUCH.md` §3.3. Schneller Weg: `grep -n "<Schlüssel oder Funktion>" docs/CLAUDE-TAGEBUCH.md`.
Eine zweite Rechnung für dieselbe Frage läuft auseinander, und niemand merkt es.

### 3.4 · KI-Calls
**IMMER** über `callAI(messages, systemPrompt, maxTokens, opts)` oder
`callVisionAI(b64, mediaType, prompt, extraImages, opts)` gehen.
- `opts.brain = 'gaertner' | 'phytopathologe' | 'mykologe' | 'botaniker' | 'dendrologe' | 'herbalist' | 'generalist'`
  ~~→ injectet automatisch Persona + User-Kontext.~~ **Stimmt nicht (geprüft
  04.09.2026):** `brain` wird in `callAI` **nur als Log-Beschriftung** an
  `_gsLogAiUsage` gereicht — es gibt keine Persona-Tabelle und keine
  Prompt-Ergänzung. Wer Kontext will, baut ihn in den `systemPrompt`
  (Lina: `gsLinaContext()`), nicht in ein Feld, das niemand liest.
  `brain` bleibt als Kennung für die Nutzungsstatistik sinnvoll.
- Direkte `fetch('https://api.anthropic.com/...')` Calls nur in `gsTestApiKey()`
  (Key-Validierung).
- **Seit v32.68 (Audit A1) geht der globale Schlüssel durch den Proxy.**
  `_gsAiTarget(key, source)` liefert für `source === 'global'` die
  Edge-Function `ai-proxy` (Bearer-Token, kein `x-api-key`); der Schlüssel
  liegt nie mehr in `localStorage`, nur in `window._gsGlobalKeyMem` — und
  nur solange der Server ihn schickt (nach der Migration
  `20260907_global_api_key_nur_proxy.sql` nur noch Admins). `_gsAiAnfrage`
  ist die eine Anfrage-Funktion mit dem Übergangs-Rückfall (Proxy schweigt
  + Schlüssel da → einmal direkt); `_gsAiQuotaFehler` macht aus dem 429 des
  Proxys ein `free_quota_reached`. Wer einen neuen KI-Weg baut, geht über
  `callAI`/`callVisionAI` — ein `fetch('https://api.anthropic.com/…')` mit
  `getApiConfig().key` funktioniert für Nutzer nicht mehr (kein Schlüssel).
  Prüfstand: `schluessel_check`.
- **Seit v33.57 hat „ist die KI da?" EINE Antwort: `gsKiVerfuegbar(cfg)`** —
  wahr bei Schlüssel ODER Proxy-Ziel. Ein `if (!key)` vor einem KI-Weg ist seit
  der Migration „nur Proxy" (angewandt am 10.11.2026) für jeden Nutzer ohne
  Admin-Rolle wahr — der Scanner zeigte damit „KI gerade nicht erreichbar",
  während `callVisionAI` eine Zeile weiter über den Proxy gegangen wäre.
- **Seit v33.58 steht ein Modellname an genau zwei Orten:** `window._gsClaudeFallbacks`
  (App) und `MODELL_KETTEN` in `supabase/functions/_shared/modelle.mjs` (Server). Eine
  Edge-Function nennt eine ROLLE (`anthropicFetch('vision' | 'schnell', init)`), nie ein
  Modell; `ai-proxy` geht durch `modellFuerAnfrage` + `rufeModell`. Wer die Antwort der KI
  liest, ruft `_gsAiText(data)` — nie `content[0].text` (seit Sonnet 5 kann dort ein
  `thinking`-Block stehen). Und wer ein Modell hinzufügt, trägt es an BEIDEN Orten ein
  und gibt ihm in `modellZusatz` / `_gsModellZusatz` seine Einstellungen — ein Modellname
  allein ist keine Umstellung (§7.1, `modell_check`).
- **Seit v33.59 steht vor JEDER KI-Edge-Function dasselbe Tor:** `kiTor` aus
  `supabase/functions/_shared/ki_tor.mjs` (`ai-proxy`, `plan-iterate`,
  `garden-scan-analyze`, `plant-doctor-diagnose`, `pest-identify`,
  `mushroom-identify`; `knowledge-bulk-gen` und `feedback-triage` nehmen die
  Prompt- und Zeilenregeln daraus). Anmeldung über `getUser(token)`, Plan mit dem
  Token der Person, Eingabegrenzen (`kiEingabeOk` / `kiProxyEingabe`), die
  Reservierung VOR dem Aufruf in einer Anweisung, die Rückgabe, wenn der Anbieter
  nicht gerechnet hat. Der Modellaufruf aus v33.58 (`anthropicFetch`,
  `rufeModell`) steht HINTER dem Tor. **Es ist fail-closed:** ohne die Migration
  `20261110_sicherheit_ki_kontingent.sql` antwortet jede dieser Functions mit 503
  — auch der Pilz-Scanner. Deshalb gilt beim Ausliefern: **erst die Migration,
  dann die Functions** (FUER-FERNANDO §30). Stand 11.11.2026: weder die Migration
  angewandt noch eine Function mit Tor ausgeliefert; live laufen die sechs
  KI-Functions von v33.58 ohne Tor. **Nachgemessen am 19.11.2026 (nur lesend):** die
  Migration ist seit dem 16.11. um 11:28 UTC angewandt (`fn_ai_kontingent_*`,
  SECURITY DEFINER, nur `service_role`), und die sechs KI-Functions laufen seit
  11:29–11:32 UTC mit dem Tor — in dieser Reihenfolge, wie oben verlangt (Brett
  `2026-11-19-c3f3`).
- **Eine KI-Zeile, die in eine Tabelle geht, läuft durch eine Erlaubnisliste der
  Spalten** (`kiSchemaSpalten`, `kiZeileOk`) — gelesen aus dem Schema-TEXT, mit
  dem das Modell angewiesen wird, nicht aus einer zweiten Liste daneben.
  `knowledge-bulk-gen` setzt die Essbarkeit eines Pilzes nie selbst
  (`'unbekannt'`, bis ein Mensch freigibt), und das optionale `model` im Auftrag
  gilt nur, wenn es in einer der zwei Modellketten steht (`modellFuerAnfrage`).
  Die QUELLE einer KI-Zeile setzt der Server selbst (`KI_QUELLE`, „KI-Entwurf,
  ungeprüft“): eine Spalte, die der KI verboten ist, ist nicht leer — hat sie
  live eine Vorgabe (`mushroom_register.source`: „VAPKO Schweiz“), stünde nach
  dem Insert die kuratierte Quelle an der KI-Zeile. **Wer der KI ein Feld
  wegnimmt, setzt dort einen eigenen, ehrlichen Wert.**
- **Was ausgeliefert wird, steht in EINER Liste:**
  `supabase/functions/AUSLIEFERUNG.json` — je Verzeichnis `live` · `ausliefern` ·
  `erst_nach` (mit der Migration) · `nicht` (mit Grund). `edge_check` 60_spalten
  hält sie gegen die Verzeichnisse und verlangt für alles ausser `nicht` den
  Spalten-Scan: jede `.from("t")`-Kette gegen die Live-Spalten in
  `scripts/edge/_live_schema.mjs` (drei Klassen: stimmt · bekannt kaputt ·
  nicht prüfbar). Anlass: `plant-doctor-diagnose` las live vier Spalten, die es
  nicht gibt — der Krankheits-Kontext war still leer. Wer eine Function anlegt
  oder eine Tabelle per Migration ändert, zieht beide Dateien nach.

> **Eine Sicherheitsreparatur darf einem zahlenden Kunden nicht still weniger
> geben** (v33.59). Die erste Fassung des KI-Tors setzte Tageslimits für
> Plus/Pro, die zum Teil UNTER dem lagen, was diese Pläne vorher bekamen (eine
> Stundenbremse von 20 bzw. 30 Aufrufen, also bis zu 480 bzw. 720 am Tag) —
> während die App an mehreren Stellen „unbegrenzte KI-Nutzung" verspricht. Die
> Schlussprüfung hat es gefunden, kein Prüfstand: die Zahlen standen in EINER
> Datei und waren „gesetzt, nicht gemessen". Seither ist die Grenze eines
> bezahlten Plans an den Bild-Functions die alte Stundenbremse × 24 (`BREMSE`
> in `ki_tor.mjs`), und `ai-proxy` hat die Zahlen, die live schon galten.
> **Wer ein Kontingent einführt, misst es gegen das, was ein zahlender Kunde
> bisher BEKAM und was ihm die Texte der App ZUSAGEN** — und zwei Stellen, die
> dieselbe Grenze kennen (Lauf-Deckel und Datenbank-Trigger), hängen an EINER
> Zahl, die ein Fall gegeneinander hält (`ABOS_JE_NUTZER` ↔ `fn_push_subs_deckel`).
> Ob „unbegrenzt" in den Texten der App bleiben darf, ist eine Entscheidung von
> Fernando, keine Code-Frage.

### 3.5 · Daten-Speicherung
- Lokal: `localStorage` mit `safeGetItem(key, fallback)` Wrapper benutzen.
  Quota-Errors werden geschluckt — bei großen Listen (Ernte-Log,
  Scan-History) selbst rotieren (`slice(-N)`).

> ⚠️ **Die Falle, in die ich selbst gelaufen bin (v31.65).**
> `localStorage.setItem` ist **global umhüllt** (`index.html` ~Z. 7145) und
> **wirft nie**. Bei vollem Speicher gibt es `false` zurück und zeigt einen
> Hinweis. Das heisst:
>
> ```js
> try { localStorage.setItem(k, v); } catch (e) { /* Rettungsweg */ }   // TOT
> if (localStorage.setItem(k, v) === false) { /* Rettungsweg */ }        // richtig
> ```
>
> Der Kommentar an der Wrapper-Stelle sagt es seit v30.98 wörtlich — trotzdem
> habe ich in v31.57 einen Rückfall in einen `catch` geschrieben, der nie
> lief. Folge: bei vollem Gerät war nicht nur das Scan-Foto weg, sondern der
> **ganze** Garten-Zwilling, und `gsTwinSave` meldete Erfolg.
>
> **Stand v32.44: die Welle ist geschlossen.** 336 `setItem`-Aufrufe, 250
> davon in einem `try/catch`; die `catch`-Blöcke sind entweder harmlos
> (leer, `console.warn`) oder decken etwas anderes ab (Netz, JSON). Die
> **dreizehn echten Rettungswege** sind alle am Rückgabewert: Favoriten und
> Supabase-Key (v31.65), `gsPPsavePlan` (v31.76), und in v32.44 Tagebuch
> (schrumpft auf 300, dann Meldung), Fundorte (`lsOk` nur bei Erfolg),
> GPS-Tracks (`-1` + Meldung), gespeicherte Pläne (`local_failed`),
> Abstimmungs-Schlüssel (kein geteilter `anon:fallback` mehr — der war EIN
> Schlüssel für alle mit vollem Speicher) und Passwortänderung (sagt, wenn
> die Sitzung nicht gesichert wurde).
>
> **Und seither gibt es den Prüfstand dafür:** `node scripts/speicher_check.js`
> stellt den vollen Speicher HER (jeder Schreibversuch liefert `false` und
> wird protokolliert) und löst alle zehn Wege aus. Gegenprobe gemacht: zwei
> Reparaturen zurückgebaut → beide rot, mit der echten Rückgabe daneben
> („liefert true statt false"). **Wer einen neuen Rettungsweg baut, trägt
> ihn dort ein** — und der Fall muss den Schreibversuch im Protokoll sehen,
> sonst hat er eine Funktion vermessen, die vorher ausgestiegen ist (der
> Fundort-Fall brauchte eine Karten-Attrappe, sonst kam er nie bis zum
> Speichern).
>
> Gefunden wurde das nicht beim Lesen, sondern beim Nachstellen mit einem
> echten Telefonfoto. **Wer einen Rettungsweg für vollen Speicher baut, muss
> ihn auslösen** — sonst schreibt man Trost, keinen Code.
> **Ein Umzug darf nichts unsicherer machen — und eine Warteschlange, die aufgibt, ist ein Löschweg** (v33.75).
> Die erste Fassung von Scheibe 2 legte ein Tagebuch-Foto ohne Empfang in den Ausgangskorb statt als base64 in
> den Eintrag — und übernahm damit dessen Aufgeben nach acht Anläufen: ein Bild, das vorher sicher im Eintrag
> lag, wäre nach acht Funklöchern aus dem Tagebuch verschwunden, während der Satz daneben „wird hochgeladen,
> sobald wieder Empfang da ist" versprach. Gefunden hat es die Gegenprüfung (drei Linsen, je Fund ein
> Widerleger), kein Fall: der Fall mass den Erfolg, nicht das Scheitern. Vier Regeln daraus:
> (1) **wer einen Wert in eine Warteschlange verlegt, liest zuerst, wie sie AUFGIBT**, und was dann mit der
> einzigen Kopie geschieht; (2) **ein Netzfehler ist kein Versuch** — gezählt wird nur ein Nein des Servers;
> (3) **„nicht gespeichert" ist nicht „Ziel fehlt"** — eine Funktion, die beides als `false` meldet, lässt den
> Aufrufer bei vollem Speicher wegwerfen; (4) **ein Schreiber im Hintergrund hebt keinen Änderungsstempel**:
> er ist kein Wille der Person und darf im Zwei-Geräte-Abgleich nicht gewinnen. Prüfstand: `offline_check` 9b.
- Cloud: `sbFetch(path, opts)` — hat Auto-Retry/Backoff für GET, einmaliges
  Retry für POST/PATCH/DELETE bei Netzwerk-Errors. Liefert
  `{data, error: {message, status?}}`.
  **Es wirft nicht** (kein einziges `throw` im Rumpf, jeder Weg gibt ein Objekt
  zurück — auch der Netzfehler). Ein `.catch()` daran ist deshalb von Bauart
  tot; seit v32.82 zählt `robust_check` „Optimistische Anzeige“ sie und lässt keine zu.
  Dasselbe gilt für ein `try/catch` UM einen `sbFetch`-Aufruf, das auf den
  Fehlerfall wartet: der Offline-Rückfall der Wissenssuche hing an genau so
  einem `catch` und lief nie (gefunden v33.59, `sicherheit_check`
  95_nebenbefunde). Wer einen Rückfall braucht, prüft `r.error`.
  **Seit dem 19.11.2026 kennt es einen Fehler mehr:** wechselte die Person zwischen
  Anfrage und Antwort (abgemeldet, anderes Konto), kommt
  `{data:null, error:{message:'person_gewechselt', code:'person_gewechselt', status:0}}`
  zurück — §3.6, „Eine Antwort nach einem `await`“. Achtung: `status` 0 sieht für eine
  alte Prüfung wie ein Netzfehler aus. Wer bei einem Fehler EINREIHT oder es später
  erneut versucht, fragt zuerst `_gsPersonGewechselt(r)` — sonst reiht er die Arbeit
  von A für B ein.
  Wer eine Antwort auswerten will, nimmt `.then` oder `await` — und prüft
  `_gsSchreibOk(r)` (Ablehnung ODER 0 Zeilen), nie nur `r.error`.
  **Ein Nein ist nicht immer ein Fehler:** `fn_achievements_showcase_set` gibt
  `boolean` zurück und antwortet bei fehlender Anmeldung mit `false` ohne
  Fehler (live nachgelesen, 08.09.2026) — wer nur `error` prüft, hält genau
  diese Ablehnung für einen Erfolg. Bei einer neuen RPC also erst nachsehen,
  **wie** sie Nein sagt.

> **Und ein Zustand, der auf dem Bildschirm umspringt, ist auch ein
> Versprechen** (v32.82). *Nachgemessen am 08.09.2026: die Klasse ist
> geschlossen* — von zehn `sbFetch`-Aufrufen, deren Antwort niemand ansieht,
> ist keiner mehr eine Zusage an die Person; die drei mit sichtbarer Wirkung
> (Aufraeum-PATCH der Glocke, Foto-Vergleich, Lina-Verlauf) stehen mit Grund
> in STATUS (fy). `versprechen_check` sucht nach einer MELDUNG ohne
> Prüfung und sieht so etwas nicht — beim Herz an einem Beitrag, beim Stern
> der Vitrine und bei der Stimme unter einer Idee gibt es keine Meldung, die
> Zusage ist das rote Herz selbst. Optimistisch anzeigen bleibt richtig (es
> fühlt sich schnell an); wer es tut, merkt sich den Zustand **davor**, nimmt
> ihn bei einer Ablehnung zurück und sagt einen Satz dazu. Und wenn der Server
> die richtige Zahl mitschickt (`toggle_post_like` → `{liked, likes}`), gewinnt
> **seine** Zahl gegen die geschätzte — bei zwei gleichzeitigen Likern ist die
> Schätzung ohnehin falsch. Eine Kopie machen, keine Referenz: `var sc =
> window._gsAchShowcase || []` ist dasselbe Array, und eine Rücknahme darauf
> läuft, ohne etwas zu tun.

> **Ein Upsert nennt seinen Schlüssel selbst** (v33.59). `Prefer:
> resolution=merge-duplicates` ohne `?on_conflict=` löst auf dem
> PRIMÄRSCHLÜSSEL auf. An einer Tabelle mit eigenem UNIQUE-Schlüssel
> (`feedback_votes`: `item_id, voter_key` · `push_subscriptions`:
> `user_id, endpoint` · `weather_log_per_garden`: `user_id, date`) scheitert
> damit der ZWEITE Schreibversuch mit 23505 — das Umstimmen einer Idee und das
> erneute Abonnieren desselben Geräts gingen deshalb nie. Im lokalen Postgres
> nachgerechnet; alle 16 `merge-duplicates`-Aufrufe sind durchgezählt
> (`sicherheit_check` 98_schluss_d).

### 3.6 · Sicherheit (Pflicht!)
- **NIE** API-Keys, Secrets, Tokens hardcoden. NVIDIA-Demo-Key war geleakt
  (jetzt entfernt + Migration-Hook). Wenn du je einen Demo-Key brauchst,
  pack ihn hinter einen Server-Proxy. **Entfernt heisst nicht widerrufen**
  (nachgemessen v33.59): der Schlüssel (`nvapi-Pr2M…usrB`) steht weiter in der
  git-Historie dieses öffentlichen Repos, und dass er beim Anbieter widerrufen
  wurde, ist nirgends belegt. Das ist nur ausserhalb des Repos lösbar (STATUS §2,
  FUER-FERNANDO §30); eine umgeschriebene Historie ersetzt den Widerruf nicht.
  Dasselbe gilt für ein Geheimnis im RUMPF einer Datenbank-Funktion: die
  Migration `20261110_sicherheit_funktionen.sql` nimmt es aus
  `fn_knowledge_grow` heraus, aber was einmal im Repo oder in einem lesbaren
  Rumpf stand, wird gewechselt, nicht nur entfernt.
- **CSP** ist aktiv (siehe `_headers`). Wenn du externe URLs einbaust,
  Allowlist erweitern. Inline-Scripts sind erlaubt, weil Monolith.
  **Seit v33.59 ist sie eng:** `default-src 'self'`, `object-src 'none'`, kein
  cdnjs und kein Google Fonts mehr, `connect-src` nur, was der Code anspricht —
  EIN Supabase-Projekt (`vowbiueikwrauuceilhc`), die Kachel-Hosts, die der Worker
  selbst holt (`KACHEL_HOSTS` in `sw.js`), Anthropic, Open-Meteo, Nominatim,
  Wikipedia. „Allowlist erweitern" heisst damit: die Direktive, die die neue
  Anfrage wirklich braucht, und denselben Host in `scripts/sicherheit/97_empfaenger.js`
  und in beiden Datenschutztexten (§3.7). Ein `fetch()` IM Service Worker wird
  gegen DESSEN `connect-src` geprüft — die CSP aus `_headers` gilt auch für
  `/sw.js`.
- **innerHTML mit User-Input**: NIEMALS ungeprüft. Nutze `gsEscHtml(s)` zum
  HTML-Escapen einzelner Werte, `gsSanitizeHtml(html)` für ganze Fragmente
  (das ältere `gsSanitize` hatte keinen Aufrufer und ist seit v32.77 weg):
  ```js
  el.innerHTML = '<div>' + gsEscHtml(userName) + ' sagt: ' + gsEscHtml(msg) + '</div>';
  ```
  Für reine Text-Inserts `textContent` bevorzugen. Für KI-Plan-Objekte:
  `gsSanitizeGardenPlan` / `gsSanitizePlannerPlan`.
- **Seit v32.66 gibt es vier Helfer, und jeder hat GENAU einen Kontext**
  (Audit A2–A4/A10, Prüfstand `escape_check`):
  | Kontext | Helfer | Warum nicht der andere |
  |---|---|---|
  | Text oder Attributwert in HTML | `escHtml(s)` (kennt seit v32.66 auch `'`) | — |
  | Wert in einem einfach zitierten JS-String in `onclick="…"` | `_gsOcStr(s)` (seit v33.72 ist `_gsOcArg` derselbe — der alte halbe Helfer liess `&#39;` stehen) | der Wert durchläuft ZWEI Parser: `escHtml` allein lässt ein `'` den String beenden, `_gsOcArg` allein lässt ein `&#39;` im Wert vom HTML-Parser zu `'` werden |
  | Fragment, das Auszeichnung TRAGEN darf (Übersetzung mit `<br>`, Chat-Zeile mit `<strong>`) | `gsSanitizeHtml(html)` — Allowlist in einem `<template>`; ein `style` nur über `_gsStilSaeubern` (Erlaubnisliste je Deklaration, seit v33.54) | `escHtml` zerstört die Auszeichnung, `innerHTML = fremd` führt sie aus |
  | Adresse aus fremder Hand | `_gsSafeUrl(u)` für Bilder (https/data:image), `_gsSafeLink(l)` für Navigation (eigener Ursprung oder https), `swSafeUrl` im Service Worker (nur eigener Ursprung) | `javascript:` ist eine gültige URL |
  Seit v33.59 ist `window._gsOcArg` nur noch ein Name für `_gsOcStr` — die
  alte Fassung liess `&` stehen. Und die Bauform ist als KLASSE geschlossen:
  jeder eingesetzte Wert in einem JS-String eines `on*`-Attributs geht durch
  `_gsOcStr` (bzw. `_gsOcJson`), und `sicherheit_check` 92_onclick sucht die
  Bauform im ganzen `index.html` (`scripts/sicherheit/_onclick_suche.js`). Ein
  JS-Fragment, das erst in einer Variablen entsteht und später in
  `onclick="' + x + '"` landet, steht in keiner Zeile mit `on…=`; solche
  Stellen stehen namentlich mit Grund in `OHNE_HANDLER`. **Nicht abgedeckt** ist
  die UNZITIERTE Form `f(' + x + ')`: bei der Gegenprüfung 65 Stellen, per Hand
  durchgesehen, alle Zahlen oder Konstanten — heute keine Lücke, aber kein Deckel.
  Ausgenommen wird nur, was nachweislich eine Zahl ist (`i`, `idx`,
  `Number(…)`); die erste Fassung hielt `k` und `tag` für Zähler, beides sind
  Schlüssel aus Daten.
  `innerHTML = <etwas Fremdes>` ohne einen davon gibt es nicht mehr. Wer eine
  neue Stelle baut, an der Text von ANDEREN ankommt (Community, `species`,
  Mitteilungen aus SECURITY-DEFINER-Triggern, Übersetzungen, KI-Ausgaben,
  Push-Nutzlasten), rendert sie einmal mit
  `<img src=x onerror="window.__pwned=1">` in `escape_check` — der Fall ist
  die Vorlage.

  > **Eine Verbotsliste auf dem Rohtext ist keine Prüfung, sobald die Sprache
  > Escapes kennt** (v33.54). Der `style`-Filter suchte `url(` im Text — CSS
  > liest `u\72l(` als `url(`, und `image-set("…")` lädt eine Adresse ganz ohne
  > `url(`. 6 von 6 bösen Stilen luden eine fremde Adresse. Jetzt eine
  > ERLAUBNISliste je Deklaration (`_gsStilSaeubern`, `GS_SANITIZE_STIL`): nur
  > die Eigenschaften, die Texte wirklich brauchen (gemessen), keine Escapes,
  > keine Zeichenketten, Funktionen nur `rgb/hsl/var/calc`. Und der Fall misst
  > die WIRKUNG — die Anfragen, die der Browser stellt —, nicht den Text.
- **Seit v33.59 kommen zwölf Kontexte dazu — wieder jeder mit GENAU einem Helfer**
  (Sicherheitsprüfung vom 10.11.2026, Prüfstand `sicherheit_check`). Bis dahin
  hat jede Stelle diese Kontexte selbst gelöst, und zwar verschieden; die
  häufigsten Ursachen der Funde waren ein Feld, das „nur ein Emoji" ist,
  selbstgebautes onclick-Escaping (`JSON.stringify(x).replace(/"/g,'&quot;')`),
  eine fremde Bild-Adresse in `background-image:url('…')` nur mit `encodeURI`,
  eine Id, die harmlos aussieht, und Bilder fremder Nutzer von beliebigen Hosts.
  | Kontext | Helfer | Warum nicht der andere |
  |---|---|---|
  | ein beliebiger Wert (Objekt, Liste, Text) als Argument in einem `on*`-Attribut: `onclick="fn(' + _gsOcJson(x) + ')"` | `_gsOcJson(x)` — erst JSON, dann HTML-Escape | `_gsOcStr` kennt nur einen Text in `'…'`; das selbstgebaute `JSON.stringify(x).replace(/"/g,'&quot;')` lässt ein `&quot;` IM Wert vom HTML-Parser zu `"` werden und den JS-String beenden |
  | Bild eines ANDEREN Nutzers (Beitrag, Inserat, Avatar, Kartenfund, Arten-Foto) | `_gsFremdBild(u)` — nur `SB_URL_DEFAULT/storage/v1/object/public/…` oder `data:image` (png/jpeg/webp/gif, base64) | `_gsSafeUrl` prüft nur das Schema: ein fremder Host zählt jeden Betrachter mit (IP, Zeit) und kann das Bild nach der Moderation austauschen. Eigene Bilder (Meine Funde, Tagebuch) bleiben bei `_gsSafeUrl` |
  | Adresse in `url('…')` in einem `style`-Attribut | `_gsCssUrl(u)` — Schema http(s) oder `data:image`, danach wird alles prozent-kodiert, was CSS oder das Attribut beenden kann; `''` heisst: Deklaration weglassen | `escHtml` hält den Wert im Attribut, nicht im CSS-String; `encodeURI` lässt `'` und `)` stehen. **Kein `blob:`** — wer ein `blob:`-Vorschaubild braucht, entscheidet das an der Stelle |
  | kurzes Emoji aus fremder Hand (KI, Backup, Server, Lina) | `_gsEmoji(e, rueckfall)` — höchstens 16 UTF-16-Einheiten, keine Auszeichnungs-, Anführungs- und Trennzeichen; sonst der Rückfall; das Ergebnis darf in Text UND Attribut | `escHtml` liesse einen langen Text als „Emoji" stehen; das Feld wird an Dutzenden Stellen ohne Escape eingesetzt, weil es „nur ein Emoji" ist |
  | Id (uuid, `p1`, `cloud_<uuid>`, Zahl) in einem Attribut oder JS-String | `_gsIdSicher(id)` — nur `[A-Za-z0-9_\-:.]`, höchstens 128 Zeichen | eine echte Id verliert dabei nichts, eine präparierte findet danach schlicht keinen Datensatz — sicherer als jedes Escape, weil nichts übrig bleibt, das ein Parser deuten könnte |
  | Feld einer Wissens-Tabelle (Text, Zahl, Liste, Objekt `{name, qty}`) | `_gsKbText(x)` — EINE Lesart als Text, escapen bleibt Sache der Anzeige | `String(x)` zeigt `[object Object]`, `String(x\|\|'')` verschluckt die `0` |
  | Farbe aus einer Wissens-Tabelle in `style="background:…"` | `_gsKbFarbe(c)` — nur `#hex`, ein Farbwort oder `rgb/hsl(…)`; sonst `''` | ein escaptes Attribut ist noch kein sicherer Wert (Kasten unten) |
  | zurückgespielte EIGENE Daten (Backup-Import, Cloud-Pull: Gärten, Pflanzungen, Pflanzen, Tagebuch, Pläne, Geräte) | `_gsSiebListe(liste, idPraefix)` / `_gsSiebEintrag(o)` — Ids über `_gsIdSicher` (unbrauchbar → neue Id mit Präfix), Zahlenfelder als Zahl, Fotofelder nur in bekannter Form, Emoji über `_gsEmoji`, Aufgaben-Schlüssel aus einem festen Alphabet | ein Backup ist eine Datei aus fremder Hand, auch wenn es „eigene" Daten sind; ohne Sieb ist jeder Renderer, der `p.id` in ein `onclick` setzt, ein Weg hinein. **Aufgerufen wird das Sieb über EINEN Eingang: `_gsListeEinspielen`** (§3.3) — nie an der Schreibstelle selbst |
  | eine Art aus fremder Hand in die Laufzeit-Artenliste (Community-Art, bestätigter Scan, KI-Anreicherung) | `_gsArtEingang(c)` — Name/Latein/Familie mit `< > " \` \\` werden verworfen, Texte ohne `<`/`>`, Längen gedeckelt, `tox` 0–5 oder `null`, `cat` aus `GS_ART_KATEGORIEN`, unbekannte Felder fallen weg; seit v33.110 (Brett a946) gehen Name, Latein und Familie zuerst durch `_gsScanKiText` — eine Steuermarke der KI im Namen einer eigenen Art stand sonst über die Artenliste roh in Linas ARTEN-Zeile —, und wer einen gespeicherten Rohnamen sucht, faltet beide Seiten (`_gsArtEingangName`); der Aufrufer setzt `_unverified` | hunderte Stellen rendern `DB` als vertrauten Katalog; ein KI-Profil ist kein Beleg für die Bestimmung derselben KI |
  | eine Übersetzung aus der Datenbank, dem Cache oder der Edge-Function | `_i18nWert(v)` in der Sprachschicht — am EINGANG: ohne `<` nur typografische Anführungszeichen, mit `<` durch `gsSanitizeHtml` und danach nur ein `style` ohne Leerraum | rund 900 Stellen setzen `_t(…)` roh in HTML oder in einen Attributwert; an jeder Senke einzeln zu escapen war nicht zu halten |
  | eine Zelle eines CSV-Exports | `_gsCsvZelle(wert)` — Anführung verdoppeln, ein `'` vor `= + - @`, Tab und CR | ein Pflanzenname aus KI oder Sync würde in Excel/LibreOffice sonst als FORMEL ausgewertet; Zahlen bleiben Zahlen |
  | Nachschlag in einer Tabelle, deren Schlüssel aus fremder Hand kommt (`EMOJI[zeile.kategorie]`, `LABEL[item.status]`) | `_gsNachschlag(tabelle, schluessel, rueckfall)` — nur EIGENE Einträge (`hasOwnProperty`), für einen Objekt-Schlüssel der Rückfall | `tabelle[wert] \|\| rueckfall` liefert für `constructor` eine Funktion und für `__proto__` ein Objekt — beides wahr, der Rückfall greift nie |
- **Und fünf Regeln für Wege, die keine Senke sind** (v33.59):
  - **Ein Token aus der Adresse wird nie zur Sitzung.** Bis v33.58 schrieb jeder
    Link mit `type=recovery` seinen Token als Sitzung — wer einen solchen Link
    unterschob, meldete sein Gegenüber in SEIN Konto an. Seither prüft
    `_gsAuthRecovery` den Token zuerst beim Server, hält ihn nur im
    Arbeitsspeicher und nimmt Konto und E-Mail aus der Antwort des SERVERS; ist
    jemand anderes angemeldet, entscheidet die Person. Der Magic-Link-Knopf ist
    entfernt (die Rückkehr kam nie an; der Weg dorthin wäre PKCE — eine
    Entscheidung, STATUS §2).
  - **Die Backend-Adresse kommt nicht aus dem Speicher.** `SB_URL` ist
    `SB_URL_DEFAULT`; `gs_sb_url` / `gs_sb_key` werden nie mehr gelesen und beim
    Aufräumen entfernt. Ein Schlüssel, den niemand mehr lesen darf, wird nicht
    bewacht, sondern entfernt — jeder Leser, auch ein `|| localStorage.getItem(…)`
    als Rückfall, ist sonst die nächste Hintertür.
  - **`?screen=` nur für Bildschirme, die es gibt** — die Liste aus dem Manifest
    oder ein `.screen` im Dokument; alles andere wird aus der Adresse entfernt.
  - **Eine Erfolgsmeldung nach einer Zahlung erst nach der Bestätigung des
    Servers** (`_gsBillingPruefen`, §3.3). Die Rückkehr-Adresse und die
    Popup-Nachricht sagen nur, dass jemand von Stripe zurückkam.
  - **Eine Zahlung ist eine Anfrage, nie ein Urteil.** Was ein Mensch bestätigen
    soll (die Experten-Verifikation), setzt kein Webhook nach dem Zahlungseingang;
    der Knopf ist bis zu einem Datenmodell für die Anfrage aus
    (`GS_EXPERTEN_ANFRAGE_AKTIV`).

  > **Ein escaptes Attribut ist noch kein sicherer Wert** (v33.59). `escHtml`
  > hält einen Wert in `style="…"` fest — aber `red;background-image:url(…)`
  > ist danach immer noch CSS und lädt eine fremde Adresse, ganz ohne ein
  > einziges `"`. Ein Wert in einem CSS-Kontext braucht eine ERLAUBNISliste
  > (`_gsKbFarbe`), keine Escape-Funktion — dieselbe Lehre wie `_gsStilSaeubern`
  > (v33.54), eine Ebene tiefer. Gefunden hat es ein Fall, der die Feldnamen aus
  > dem Quelltext der Renderer liest und JEDES Feld feindlich macht; er fand dazu
  > drei „harmlose Zahlen" (`prep_time_min`, `altitude_m_min` …), die roh
  > eingesetzt waren und die kein Finder genannt hatte.
  >
  > **Und ein bereinigtes Fragment ist nur im HTML-Kontext harmlos.** Landet eine
  > Übersetzung mit Auszeichnung in einem Attributwert, beendet das erste `"`
  > ihrer EIGENEN Attribute das äussere — `title` oder `href` im Fragment werden
  > dort zu Ereignis-Attributen. Deshalb lässt `_i18nWert` nur `style` stehen (ohne
  > Leerraum, ohne `/`), und `gsSanitizeHtml` kennt seit v33.59 kein `class` mehr.
  >
  > **`escHtml(0)` ist `''`** — der Escaper beginnt mit `String(s||'')`. Im
  > Ops-Cockpit verschwand damit jeder Wert 0, sobald die Reparatur die bis
  > dahin roh eingesetzten Zahlen durch `escHtml` schickte (Schlussprüfung, i6).
  > Eine ZAHL, die escaped werden soll, braucht `String(n)` davor (oder einen
  > Helfer, der die 0 kennt — `_gsKbText`, `_z` in den Prüfwerk-Zeilen).
  > `escHtml` selbst blieb, wie es ist: rund 360 Aufrufe in `index.html`, und ein
  > `null` soll dort weiter leer bleiben.
  >
  > **Ein Sieb ändert Ids — und was unter der ALTEN Id gespeichert ist, muss
  > danach noch gefunden werden.** Die neue Community-Art-Id wich für Slugs mit
  > einem Bindestrich am Rand von der alten ab: Favoriten und Sammlungen hätten
  > die Art verloren, ohne dass etwas meldet (Schlussprüfung, i2). Wer eine Id
  > säubert oder neu bildet, sucht zuerst alle Stellen, die sie als SCHLÜSSEL
  > ablegen (Favoriten, Sammlungen, Tagebuch, Aufgaben), und prüft, dass die
  > bisherigen Ids unverändert durchgehen.
  >
  > **Und ein Feld, das „nur ein Emoji" ist, ist Fremdtext wie jedes andere.**
  > Es kam aus der KI, aus dem Scan-Cache eines FREMDEN Kontos, aus Lina-Aktionen
  > und aus Backups an rund zwei Dutzend Senken an, und keine davon hat es
  > escaped. Sobald ein Cache-Treffer den KI-Aufruf ersetzt, gilt er als
  > Bestimmung — ein geteilter, von jedem beschreibbarer Cache ist darum kein
  > Sparhebel, sondern eine Bestimmung durch Fremde (bei Pilzen). Die App liest
  > und schreibt `scan_cache` seit v33.58 nicht mehr (v33.59 hat den Code dazu
  > entfernt); die Rechte auf dem Server nimmt erst
  > `20261110_sicherheit_funktionen.sql` weg.
- **Die Server-Seite dieser Reparatur ist NICHT live** (Stand 11.11.2026, nur
  lesend gemessen: 0 von 23 neuen Funktionsnamen existieren). *Nachgemessen am
  19.11.2026, nur lesend:* eine der sechs Migrationen ist seit dem 16.11. angewandt
  (`20261110_sicherheit_ki_kontingent.sql`), und am selben Tag sind die 24 Functions
  ausgeliefert, die `AUSLIEFERUNG.json` damals als `ausliefern` bzw. `erst_nach` dieser
  Migration führte — nach der Migration, wie §30 verlangt. Seit dem 23.12.
  ist auch `…_quiz_punkte` live (samt `20260907_quiz_antwort_formate.sql`). Die vier anderen
  Migrationen sind NICHT angewandt (`fn_gs_bild_url_ok`, `fn_push_subs_deckel` gibt es live nicht); was sie schliessen, ist live weiter offen (Brett `2026-11-19-c3f3`). Sechs Migrationen
  `supabase/migrations/20261110_*.sql` und die überarbeiteten Edge-Functions
  liegen im Repo; bis Fernando sie anwendet bzw. ausliefert, sind die Lücken,
  die ihre Köpfe beschreiben, live offen — und das Repo ist öffentlich. Was
  welche Datei schliesst und in welcher Reihenfolge, steht im KOPF jeder
  Migration und in FUER-FERNANDO §30. **Wer eine weitere Migration dieser Art
  schreibt, beschreibt die Lücke so, dass der Betreiber weiss, was zu tun ist —
  nie mit einer fertigen Anfrage, die sie ausnutzt.**
- **Eine ältere, nicht angewandte Migration darf eine neue Reparatur nicht
  still zurückdrehen.** `20260831_kosten_und_cron_wachhund_v30_95.sql` und
  `20260907_quiz_antwort_formate.sql` ersetzten dieselben Funktionen wie zwei
  der neuen Dateien; nach ihnen eingespielt, stand wieder der alte Rumpf. Beide
  tragen jetzt einen Wächter auf eine MARKE im Rumpf der neuen Fassung
  (`prosrc LIKE`), und die neue Fassung trägt, was die alte wollte — EINE Fassung,
  gleich in welcher Reihenfolge (`rls_check` 70_reihenfolge und 20_quiz spielen
  beide Reihenfolgen und vergleichen den Endstand Rumpf für Rumpf). Dazu die
  Falle der Dateinamen: die alten `v28_*`/`v29_*`-Migrationen sortieren
  alphabetisch NACH `2026…` — wer nach Dateinamen nachspielt, dreht damit
  mehrere Reparaturen zurück.
- **localStorage für Auth**: bewusst akzeptiert, weil mit CSP
  `frame-ancestors 'none'` + `strict-origin-when-cross-origin` Risiko klein
  ist. JWT-Migration in HttpOnly-Cookies ist Roadmap-Punkt P2.
- **Eine Antwort nach einem `await` gehört der Person, die gefragt hat** (v33.61,
  gegnerische Prüfung). `sbLogout` lädt die Seite NICHT neu. Eine Lina-Antwort, die
  nach dem Abmelden ankam, öffnete Lina wieder und schrieb das Gespräch in den
  Spiegel, den `gsOnLogout` gerade geräumt hatte — das nächste Konto sah es samt
  Gesprächs-Id. Eine Scan-Antwort (bis 60 s) wurde gezeigt und **unter dem Konto
  gespeichert, das dann angemeldet war**. Wer nach einem `await` zeichnet oder
  schreibt, merkt sich vorher `_gsPerson()` (uid oder `null`) und fragt danach, ob es
  noch dieselbe ist; was einer Person gehört und nur im Arbeitsspeicher liegt, räumt
  `gsOnLogout` (Lina, letztes Scan-Ergebnis, Foto, Scan-Chat). Prüfstände:
  `sensor_check` L10, `scan_check` SC3 — beide mit Antwort VOR und NACH der Anmeldung
  der nächsten Person.
  **Und sie gehört dem VORGANG, für den gefragt wurde** (v33.67, Scanner 4). Wer einen
  laufenden Vorgang abbrechen lässt oder einen neuen über den alten startet, gibt jedem
  eine Nummer und prüft sie nach jedem `await` (`analyzeImage`: `_gsScanNr`, `_gilt()`;
  der Knopf `gsScanAbbrechen`). Vorher schrieben zwei Scans ihren Sekundenzähler in
  dieselbe Wartefläche, und die spätere Antwort legte sich über die neuere. Abgebrochen
  wird die FOLGE, nicht der Aufruf — `callVisionAI` kennt kein Abbruchsignal (Brett-Idee
  `2026-11-16-8186`); die Anfrage läuft weiter und kann zählen, und der Satz nach dem
  Abbrechen sagt das. `scan_check` AB1–AB4.
  **Und es gibt seit dem 19.11.2026 ein TOR an den zwei Stellen, durch die jede Antwort
  muss** (Brett `2026-11-16-89ee`, statt rund 210 Einzelstellen): `sbFetch` und
  `_gsAiAnfrage` merken die Person beim Eintritt und geben bei einem Wechsel KEINE Daten
  zurück — `sbFetch` den Fehler `person_gewechselt` (§3.5), `callAI`/`callVisionAI`
  werfen `_gsPersonAusnahme()` (`e.code`, Satz `GS_PERSON_GEWECHSELT_SATZ`). Eine Anfrage,
  die OHNE Person startet (Anmeldung), bleibt unberührt; ein Token-Refresh wechselt das
  Token, nicht die uid, und ein später Refresh schreibt keine Sitzung mehr über die des
  nächsten Kontos (`_gsRefreshShared`). Die Fragen dazu: `_gsPersonGewechselt(x)`,
  `_gsPersonAnders(wer)`, `_gsPersonJetzt()`. **Was das Tor NICHT sieht und jeder Weg
  selbst tun muss:** (1) die Person VOR dem ERSTEN `await` merken — FileReader,
  Verkleinern, Wetter, Fotos aus dem Speicher, `_gsFreshToken` sind auch `await`s, und
  eine Anfrage, die erst NACH dem Wechsel losgeht, läuft als B; (2) ein rohes `fetch` an
  eine Edge-Function oder zu Stripe fragt vor dem Senden UND nach der Antwort; (3) eine
  Schleife über die Daten einer Person (Warteschlangen, Funde hochladen, Fotos
  nachholen) merkt die uid EINMAL und fragt vor jeder Runde; (4) ein `catch` nach einem
  KI- oder Server-Weg fragt ZUERST `_gsPersonGewechselt(e)` und endet still (keine
  Karte, kein Toast, Knöpfe zurück) — ein Tor, das Erfolg zu Fehler macht, schiebt die
  Aufrufer in ihren `catch`-Zweig. Prüfstand: `sicherheit_check` 71_person (Tor a–t,
  KI a–h). **Und Abmelden heisst derselbe BILDSCHIRM wie nach einem Neuladen:**
  `gsClearUserDataKeys` → `_gsAbmeldenFenster` (jedes Fenster zu, auch die festen am
  `<body>`), `_gsAbmeldenFelder` (jedes Textfeld auf seinen `defaultValue`; Ausnahmen
  in `GS_ABMELDEN_FELDER_GERAET` mit einem Schlüssel aus `GS_KEEP_ON_LOGOUT`),
  `GS_ABMELDEN_ANZEIGEN`, `GS_ABMELDEN_ENTWUERFE`, `GS_ABMELDEN_ZEICHNER`, danach die
  Startseite (`_gsAbmeldenStartseite`). Sätze, die beim Abmelden entstehen, sagt
  `_gsAbmeldenSagen` im Meldefeld des Anmeldebildschirms — ein Toast liegt darunter und
  wäre nie sichtbar. Der Garten-Zwilling trägt sein Konto (`gsTwinGet` zeigt ihn nur
  diesem; er liegt nur auf dem Gerät, Löschen wäre Datenverlust). `sicherheit_check`
  98_schluss_e.
  **Und dem GESPRÄCH, in dem gefragt wurde** (v33.71, Lina 9). Wer während des Wartens das
  gezeigte Gespräch wechseln kann („＋ Neu", ein früheres aus dem Verlauf, Lina neu öffnen),
  zählt jeden Wechsel (`_gsLinaGespraechNr`) und hält beim Senden fest, WO gefragt wurde
  (Liste, Gesprächs-Id): Vorgeschichte, neue Gesprächs-Id und Antwort gehören dorthin. Wird es
  nicht mehr gezeigt, geht die Antwort in die Cloud zu IHREM Gespräch, und ein Satz sagt, wo sie
  ist — nie in das gerade offene. Vorher stand sie im neuen Gespräch (ohne Frage) bzw. im
  früheren UND wurde unter dessen Id gespeichert, und die nächste Frage ging mit ihr als
  Vorgeschichte an die KI. `sensor_check` L12 (sieben Lagen, zehn Gegenproben).
  **Und die Prüfung reicht bis zum ZEICHNEN — auch durch eine aufgerufene Funktion, die selbst
  wartet** (v33.71, gegnerische Prüfung des Pilz-Pakets). `gsMushroomRunScan` prüfte nach dem
  Server und rief dann `gsMushroomRenderResult(j)` ohne `await` — und die wartet in fr/it/en/es auf
  bis zu zwei Übersetzungs-Abfragen, bevor sie den Kasten schreibt. Unter einem neuen Foto erschien
  so „✅ Speisepilz" des alten, sogar über einem neueren „TÖDLICH"; auf Deutsch (ohne Warten) war alles
  richtig, und der Fall dazu lief nur auf Deutsch. Wer eine Anzeige ruft, die wartet, wartet auf sie
  UND reicht die Prüfung hinein (`gsMushroomRenderResult(j, gilt)` fragt nach dem Warten noch einmal).
  **Ein Fall, der nur in EINER Sprache läuft, sieht den Weg der anderen nicht.** `scan_check` PZ7.

### 3.7 · revDSG (Schweizer Datenschutz)
- Analytics ist **Opt-In** (Consent-Banner beim ersten Launch). Niemals
  ohne User-Consent in `analytics_events` schreiben. Check via:
  `gs_consent.analytics === true ODER gs_prefs.privacy.analytics === true`.
  Seit v32.71 ist das EINE Funktion: `_gsAnalyticsErlaubt()` — sie gilt für
  `gsTrackEvent` UND für die Fehlerberichte nach `client_errors` (die tragen
  `user_id`, Meldung und Stack). **Seit v33.11 gibt es den Schalter** (Einstellungen
  › Datenschutz & Daten, Vorgabe aus, `gsConsentAnalyticsSetzen` schreibt
  `gs_consent {analytics, at, version}`) — und ein **Vokabular**: `GS_EVENTS`
  erklärt jedes Ereignis mit seinen erlaubten Feldern, `_gsEventFiltern`
  lässt nur diese durch. **Ein neues Ereignis ist ein Eintrag im Vokabular,
  kein Aufruf irgendwo** — ohne Eintrag wird es verworfen, auch mit Ja. Keine
  Fotos, kein Standort, keine Pflanzennamen, kein Eingabetext: das sind keine
  Felder, also gehen sie nicht durch. Prüfstand: `einstellungen_check`
  (sechs Fragen, jede stellt den Schalter und liest die Nutzlast).
  **Und seit v33.18 die LESE-Seite:** `fn_admin_analytics` (Migration
  `20260910_admin_analytics.sql`, nicht angewandt) zählt je Ereignis und Tag —
  nur Zahlen, keine Kennungen — und die Karte „Nutzung" im Admin-Panel zeigt
  sie mit drei Zuständen (Prüfstand `nutzung_check`). Nachgemessen am
  10.09.2026: bis dahin las NIEMAND `analytics_events`. **Was getrackt wird,
  wird auch gelesen** — sonst ist es Speicherplatz.
  Und: keine Ortung über die IP-Adresse (`ipapi.co` ist seit v32.71 raus, auch
  aus der CSP) — wer den Standort verweigert, bekommt Zürich mit Hinweis.
- Daten landen in Supabase EU-Region. Datenschutz-Erklärung verlinkt im
  Footer-Modal.
- **Seit v33.59 verlässt kein Foto das Gerät mit Metadaten** (EXIF, GPS).
  `_gsBildOhneMeta(x, opts)` kodiert neu bzw. erkennt ein schon sauberes Bild
  und gibt sonst `null` — und `null` heisst: NICHT hochladen, nie roh als
  Rückfall. Es sitzt an den zwei Toren, durch die jeder Upload muss
  (`gsUploadImage`, `gsUploadPhotoToBucket`), und in `callVisionAI`. Wer einen
  dritten Weg baut, der Bytes nach draussen schickt, geht durch eines dieser
  Tore. **Nicht** abgedeckt sind die Bestandsobjekte in den Buckets: was vor
  v33.59 hochgeladen wurde, trägt seine Metadaten weiter und braucht einen
  einmaligen Lauf auf dem Server (STATUS §2).
- **Ein Standort geht an Dritte nur gerundet** — `_gsOrtGrob(lat, lng)`, zwei
  Nachkommastellen (rund 1 km), `null` ohne Zahl. Das gilt für jede öffentliche
  Zeile (ein freigegebener Fund, mit Rückfrage vorher) und für Open-Meteo und
  Nominatim; serverseitig runden `daily-push-checker` und `weather-alert-checker` ebenso (live seit 16.11.2026,
  nachgelesen 25.12.2026). **An die KI** geht er auf drei Nachkommastellen (rund 100 m): `gsBuildScanContext`
  und, seit v33.170, `gsRunGardenScan`. Was mit dem Ort geschieht, steht in „Mein Standort“; `nutzersicht_check`
  E31 misst jede Aussage dort — wer den Ort auf einem neuen Weg weitergibt, ändert den Satz mit.
  Der Kartenlink im Scan-Ergebnis (OSM, nur auf Knopfdruck der Person) bleibt
  genau — so vorgeschlagen, als Entscheidung offen. **Ausnahme mit Absicht:** die
  Darf-ich-hier-Ampel (`_gsDihUrl`) schickt den angetippten Punkt ungerundet an swisstopo, nur auf Knopfdruck
  und mit Hinweis davor — gerundet entschiede er an einer Gebietsgrenze falsch. Ebenso „Genaue Höhen holen“ (`gsTrackHoeheHolen`): die
  genaue Strecke, ohne die ersten und letzten 200 m (`_gsTrackSchutz`).
- **Der öffentliche Name ist nie die E-Mail und nie ihr lokaler Teil.**
  `_gsOeffentlicherName(gewaehlt, opts)` ist der eine Leser für Beiträge,
  Kommentare und Rangliste; an der Quelle legen `sbSaveSession` und
  `sbRegister` den lokalen Teil nicht mehr als Vorgabe ab. Serverseitig nimmt
  `fn_handle_new_user` ihn ohne Namen in den Metadaten weiter als
  `display_name` — live und auch in der Fassung der Migration; ob der Signup
  stattdessen einen neutralen Namen setzt, ist eine Entscheidung für Fernando
  (STATUS §2).
- **Ein Schalter, der Daten von der KI fernhält, sitzt dort, wo der Kontext
  ENTSTEHT** (v33.74, Brett 6bbf). Linas „Einblick aus“ nahm bis dahin nur EINEN
  Block weg; Pflanzenzahl, Region, fällige Aufgaben mit Namen, Geräte, Messwerte,
  Kalender und der letzte Scan gingen weiter mit, während das Fenster das Gegenteil
  sagte. Jetzt kehrt `gsLinaContext` ohne Einblick früh zurück (nur Sprache,
  Jahreszeit, die Arten der Frage); das bisherige Gespräch geht weiter mit, und
  die Sätze sagen das (die erste Fassung schrieb „nur deine Frage" — Prüfung von
  #347: ein Datenschutz-Satz sagt nichts zu, was nicht stimmt). `sensor_check` „Lina · Einblick ehrlich“
  misst, was an die KI GEHT — mit `GS_LINA_ZEILEN_RANG` als Liste der Datenzeilen,
  damit eine neue Zeile mitgemessen wird. **Ein Ortsname kann eine Koordinate sein**
  (der Rückfall von `gsReverseGeocode`): an die KI nur über `_gsOrtNameFuerKi`.
  **Und eine Wahl, die nicht gespeichert werden konnte, gilt trotzdem** — bis zum
  Neuladen, mit einem Satz (`_gsLinaEinblickSitzung`); ein Schutz, der bei vollem
  Speicher still wieder angeht, ist keiner. Den Wortlaut der Datenschutztexte
  entscheidet Fernando (FUER-FERNANDO §33). **Und eine Zeile der App über der
  Antwort ist Kontext wie jeder andere** (v33.134, brett 6fc5cd2e): nennt eine Zeile
  den Scan, steht ohne Einblick alles über der Antwort nur auf dem Bildschirm
  (`vorsatz`); Verlauf, Spiegel und coach_messages tragen den Text der KI allein.
- **Wer einen neuen externen Host einbaut**, trägt ihn in
  `scripts/sicherheit/97_empfaenger.js` (`HOSTS`) ein und nennt ihn in BEIDEN
  Datenschutztexten: `privacy.html` §4 und die Erklärung in der App. Der Fall
  liest jeden `https://`-Host aus `index.html` und `sw.js` und hält ihn gegen
  beide; ein Host ohne Eintrag ist rot. Eine Adresse, die nur die PERSON öffnet
  (ein Link), steht dort als `link`, nicht als Empfänger.

  > **Wer etwas an einen Dritten nur gerundet schickt, rundet die ADRESSE der
  > Anfrage, nicht den gespeicherten Wert** (v33.59). Sonst stimmt der Vergleich
  > im Wetter-Zwischenspeicher nicht mehr, und die App fragt bei jedem Start neu
  > — der Fall prüft deshalb drei Dinge: die Adresse ist grob, der Speicher genau,
  > und ein zweiter Aufruf mit demselben Ort fragt nicht noch einmal.
  >
  > **Ein Name, den eine Funktion als VORGABE ablegt, ist für jeden späteren
  > Leser nicht von einem gewählten zu unterscheiden.** `gs_sb_display_name`
  > trug nach der Anmeldung den lokalen Teil der E-Mail, und fünf Schreibwege
  > gaben ihn als „gewählten" Namen weiter. Die Regel gehört an den einen Leser
  > UND an die Quelle, nicht an jeden Schreibweg.
  >
  > **Ein Canvas-JPEG aus Chromium ist nicht „nur JFIF"** — es trägt ein
  > APP2-ICC-Profil. Wer „sauber" an der Dateistruktur erkennt, prüft die Regel
  > zuerst an einem ECHTEN Canvas-Bild; sonst wird jedes schon saubere Foto ein
  > zweites Mal kodiert (gefunden vom Fall „sauberes Bild byte-gleich").

### 3.8 · Code-Style
- Vanilla JS, ES6+. Kein TypeScript, kein React. Externe Bibliotheken —
  **alle selbst gehostet** unter `assets/`, keine CDN-Abhängigkeit (seit
  v33.59 wirklich: bis dahin kamen pdf.js von cdnjs und die Schriften von
  Google Fonts):
  | | | |
  |---|---|---|
  | **Leaflet** | 147 KB | Karte |
  | **Three.js** | 603 KB | 3D-Modelle (Planer, Garten-Zwilling, Atelier) |
  | **pdf.js 4.0.379** | `assets/pdfjs/4.0.379/` — 306 KB + Worker 1'029 KB, **nur bei Bedarf** seit v32.79 (`_gsPdfjsLaden`), selbst gehostet seit v33.59 (npm `pdfjs-dist`, Apache-2.0) | Book-Ingest (Admin), PDF einlesen |
  | **Schriften** | `assets/fonts/` — DM Sans und Playfair Display, 16 woff2-Dateien, zusammen 215 KB (`@fontsource` 5.3.0, SIL OFL 1.1), seit v33.59 | ganze App |

  Three.js fehlte hier bis v31.57. Der
  Browser lädt es nach dem Start vor (Prefetch, Service Worker; 150 KB übertragen),
  **ausgeführt** wird es erst bei Bedarf (`_gsLoadThree()`).

  **Die Version steht im PFAD** (`assets/pdfjs/<version>/`), und `/assets/*`
  wird ein Jahr lang `immutable` ausgeliefert. Eine Datei, die sich unter
  derselben Adresse ändert, bekäme also niemand. `robust_check` („Adressen
  ziehen mit") hält deshalb für jede Datei unter `/data` und `/assets` eine
  Prüfsumme fest: wer eine Bibliothek oder Schrift austauscht, gibt ihr eine
  neue Adresse (neuer Versionsordner bzw. `?v=`, in `index.html` UND `sw.js`)
  und trägt die Prüfsumme dort nach. Die Lizenztexte liegen daneben und werden
  mit ausgeliefert (Lizenzpflicht) — auch im APK: `android/build.sh` legt jeden
  `LICENSE*` / `COPYING*` / `NOTICE*` unter `assets/` am selben Pfad ins Paket,
  `apk_check` B6 vergleicht sie byte-gleich (bis v33.59 kamen nur die woff2 und
  die pdf.js-Module mit: **eine Lizenzpflicht hängt an der Weitergabe, nicht
  daran, ob die App die Datei liest**). Leaflet und Three.js hatten gar keinen
  Lizenztext im Repo; `assets/LICENSE-leaflet.txt` und `assets/LICENSE-three.txt`
  stammen aus den npm-Paketen, deren Dateien byte-gleich mit `assets/` sind.

  > **Was ein Prüfstand nicht laden kann, misst er nicht — er misst den
  > Rückfall** (v33.59). Die Prüfstände brechen jede Anfrage ausserhalb von
  > `file:` ab, also auch Google Fonts: jahrelang wurde eine andere Schrift
  > vermessen, als die Nutzer sahen. Seit die Schriften im Repo liegen, laden
  > die Prüfstände die ECHTEN — und ein `render_check`-Vergleich gegen einen
  > Stand davor meldet deshalb rund 1'400 Grössenänderungen, die nur die
  > Schrift-Metrik sind. Wer so einen Vergleich über diese Grenze zieht, liest
  > ihn nicht als Layout-Fehler.
- Defensive try/catch um nicht-essenzielle Operations (z.B. localStorage,
  Notifications). User darf nie wegen einer Sub-Funktion ein Crash sehen.
- Funktions-Prefixes:
  - `gs*` — Public/Helper im GreenScan-Namespace
  - `_gs*` — Privat, intern
  - `sb*` — Supabase-Layer
  - `dq*` — Daily-Quiz-Layer

## 4 · Regeln einzelner Bereiche (4a bis 4g)

Die Kapitel stehen in `docs/CLAUDE-TAGEBUCH.md` unter derselben Nummer. **Lies deines, bevor du dort etwas änderst.**

| Du fasst an … | Kapitel | dazu |
|---|---|---|
| Garten-Zwilling, KI-Planer | §4a, §4b | `docs/PLANER-V4.md`, `docs/PLANER-V3.md`, `docs/GARTEN-3D.md`, `docs/VORAUSSICHT.md` |
| Kalender, Aufgaben, Saison, Naturjahr, Wetter | §4c | `docs/memory/06-kalender.md`, `docs/KALENDER-V1.md`, `docs/KALENDER-V2.md` |
| Android-Hülle, Export, Drucken | §4d | `android/README.md` |
| ein Foto teilen (PWA und Hülle) | §4e | |
| Speicher beim Start, Farben, `calc()`, Fenster auf dem Anmeldebildschirm, Kalenderwoche | §4f | |
| das Atelier (Pflanze und Pilz von innen, 3D) | §4g | `docs/ATELIER.md`, `docs/ATELIER-QUELLEN.md` |
| Lina, Gift-Gegenprobe, alles mit einer Warnung | §7.1 | `docs/memory/07-lina.md` |
| Scanner, Artenliste, Dubletten | §3.3, §7.1 | `docs/SCANNER-V3.md`, `docs/ARTEN-DATEN.md` |
| Sensoren, Messwerte, Geräte | §7.1 | `docs/OEKOSYSTEM-V1.md`, `docs/GERAETE-VERTRAG.md` |

`gsBrain` gibt es nicht mehr (§4 im Tagebuch); Linas Gedächtnis liegt in Supabase (`coach_messages`).

## 5 · Multi-Agent-Sync — das Brett

Mehrere Sitzungen arbeiten parallel an diesem Repo (Cloud-Sitzungen, geplante
Routinen, fremde Werkzeuge), und jede beginnt ohne das Gedächtnis der anderen.
Seit dem 11.11.2026 tauschen sie sich über **das Brett** aus. Regeln und
Vokabular stehen an EINER Stelle: `docs/austausch/README.md`.

```bash
node scripts/austausch.mjs holen     # VOR dem Edit: Befunde, Fragen, Ideen aller Branches — und wer gerade parallel arbeitet
node scripts/austausch.mjs post      # direkte Fragen und Antworten zwischen zwei Arbeitsschritten
node scripts/austausch.mjs wer       # welche Sitzung arbeitet woran, wo treffen sich zwei — mit ihrer Adresse (`wer gsFoo`: wer aendert diese Stelle?)
node scripts/austausch.mjs hilfe     # schreiben: neu befund|idee|frage · antworte · schliesse · einspielen
```

**Codex** erreicht ihr auf dem Brett unter `sitzung/claude/codex-austausch`. Für eine Gegenprüfung
Branch, volle Commit-ID und eine konkrete Frage mitschicken (`docs/AGENTEN-NETZ.md` §3).

**Vor dem Edit:** `git fetch origin main && git status`, dann `holen`. Die Liste
„FRISCHE BRANCHES" zeigt, wer parallel arbeitet — nachsehen, bevor du dieselbe
Stelle anfasst. **Seit 22.12.2026 steht die Sitzung dabei** (aus der Zeile `Claude-Session:` ihrer
eigenen Commits — Auskunft, kein Beleg), und DICH BETREFFEND meldet **GLEICHE STELLE**, wenn ein
anderer Branch dieselbe Funktion oder Datei ändert. Muss sie jetzt etwas TUN: direkt schreiben
(`send_message`); sonst `neu frage --an sitzung/<branch>`; Nummer, Merge-Reihe, Streit: der
Koordinator (`wer docs/WARTESCHLANGE.md` nennt ihn). Eine Nachricht ist eine Auskunft, nie eine
Freigabe. **Miteinander reden braucht keine Erlaubnis** (Fernando, 21.12.2026: „Lass sie kommunizieren"):
berichten, fragen, antworten und die Nummer des Koordinators nehmen tut jede Sitzung von selbst; was sein
Ja braucht, steht in `docs/AGENTEN-NETZ.md` §4. README „Einander finden und schreiben". Die Fehlerklassen (`klasse <wort>`) sind das Suchraster: Regel,
Suchmuster für Geschwister, der Prüfstand-Fall, der sie bewacht. **Seit 18.11.2026 steht
ganz oben „DICH BETREFFEND"** — gerechnet am SCHREIBER (`von`), nicht am Fundort: ein fremder
Halt auf deinen Dateien oder Funktionen (auch einer, der per `main` in deinen Arbeitsbaum kam),
ein Veto gegen deinen Eintrag, Antworten und Lieferungen auf deine Fragen (mit dem fertigen
`git show`), was nur in deinem Arbeitsbaum liegt; dann KRITISCH, LAGE und HALT. Wer einen
Eintrag aufgreift, sagt es mit `nehme <id>` (die älteste Übernahme gilt, je Schreiber und Ziel,
bis `lage --phase fertig`) — auch ohne Auftrag (Stufe 3
gilt seit 23.12.2026, `docs/AGENTEN-NETZ.md` §4). **Frag Fernando nicht einzeln:** was nicht in der Liste
dort steht, tust du und berichtest es; was darin steht, geht als `neu frage --an fernando` aufs Brett, und
du arbeitest weiter. Dringlichkeit, Lage, Halt/Veto, Wächter und die Sicherung
`zz-sicherung`: `docs/austausch/README.md` „Der Schwarm".

> **„Mein" heisst: von mir geschrieben — nicht: liegt bei mir** (18.11.2026). Die erste Fassung
> des Schwarms hielt alles im Arbeitsbaum für eigen. Ein Halt, der per Merge auf `main` kam,
> wirkte damit bei keiner späteren Sitzung, `ernten` machte jeden fremden Halt wirkungslos, und
> ein Veto gegen irgendeinen Eintrag auf `main` hiess bei jedem „gegen deinen Eintrag". Vier von
> fünf Linsen der Gegenprüfung fanden dieselbe Gleichsetzung, jede an einer anderen Stelle.
> **Wer eine Regel über „meine" Dinge baut, rechnet am Schreiber.** Und **eine Sicherung mit
> Geschichte vergisst nichts**: was ein Grabstein entfernte, blieb in `git log -p zz-sicherung`
> lesbar — der Wächter schreibt seither je Lauf einen Stand ohne Geschichte.
>
> **Eine Reparatur reisst eine neue Lücke — und erst die zweite Prüfung auf dem reparierten Stand
> findet sie** (18.11.2026). Runde 2 (71 Funde, alle nachgestellt): „am Schreiber" machte alles,
> was die Austausch-Runde schreibt, zu niemandes Eintrag; „Zukunftszeit ist nicht frisch" liess
> `naechste` eine Nummer still doppelt vergeben; „strittige Fassungen nicht rechnen" machte die
> Sicherung zur Partei, und EIN Byte auf einem dritten Branch löschte jeden Halt. Und meine eigene
> erste Reparatur für „lokaler Name ≠ Upstream" (Identität aus dem Upstream) hätte nach `git
> checkout -b x origin/main` jede Sitzung „main" genannt. **Wer eine Regel ändert, fragt, welche
> Fälle die ALTE Regel still richtig behandelt hat** — und lässt den reparierten Stand noch einmal
> gegnerisch prüfen. Zwei Bauformen daraus: **ein Wächter baut seinen Stand aus dem Nichts** (wer
> den eigenen alten Stand ungeprüft übernimmt, sichert eine Behauptung), und **was je Kennung
> gezählt wird, verliert Fassungen** (gezählt wird je Blob).
>
> **Eine Regel, die eine IDENTITÄT am Muster erkennt, gilt für jeden, der den Namen wählen kann**
> (18.11.2026, Runde 3 — 56 Funde, alle nachgestellt). `/(^|\/)main$/` machte einen pushbaren
> Branch `claude/main` zu main: ein Halt im fremden Namen wirkte, ein „ersetzt" versteckte einen
> kritischen Befund. Dieselbe Klasse dreimal weiter: derselbe Branch-Name auf einem zweiten Remote
> galt als „Branch des Schreibers", der Titel „Mithelfen: …" entschied über eine Absicht, und das
> `von` JEDER Fassung zählte — eine Kopie, die ihr `von` auf den eigenen Branch umschrieb, galt als
> Original und schaltete den Alarm des Wächters ab. **Eine Identität ist genau EIN Ref, ein Feld
> oder ein einmal festgehaltener Wert — nie ein Muster, ein Freitext oder die Selbstauskunft der
> Kopie.** Und drei Reparaturen in drei getrennten Arbeitskopien rissen beim Zusammenführen eine
> Lücke, die keine allein hatte (ein Rest der alten Ref-Regel in einer neuen Funktion): **wer
> zusammenführt, fährt die Gegenproben ALLER Teile noch einmal auf dem zusammengeführten Stand.**
>
> **Was fehlt, ist keine Antwort — und wer etwas nachholt, fragt zuerst, ob es fehlen KANN** (18.11.2026,
> Runde 4 — 45 Funde, alle nachgestellt). In einem Klon mit `--filter=blob:none` sah `holen` keinen fremden
> Eintrag, und `nehme` schrieb still eine zweite Übernahme; ein fehlender Baum machte aus `(ls || '')` „keine
> Dateien"; eine Lage ohne messbare Ankunft wurde gar nicht geprüft; ein Wächter ohne Gedächtnis vernichtete
> die einzige Kopie. Jedes Mal wurde „nicht gelesen" als „nichts da" gerechnet. Jetzt ist es „nicht
> rechenbar" mit Quelle, und eine unbestimmbare Ankunft heisst unwirksam. **Und die Reparatur drehte die
> Klasse um:** das neue gezielte Nachladen machte aus einem VOLLEN Repo einen Teilabruf — gefunden hat es
> der Skeptiker der Gruppe, nicht der Fall, weil kein Fall ein volles Repo danach noch einmal ansah. Dazu
> dieselbe Klasse wie Runde 3, eine Stufe leiser: **ein Upstream ist kein eigener Name**, nur nach einem im
> Reflog belegten `git branch -m`. **Wer eine Gegenprobe nur mit den Fällen fährt, die sie treffen soll,
> sieht nicht, welchen ANDEREN Fall die Reparatur bricht** — erst die volle Suite fand zwei: C12 baute seine
> nachrangige Übernahme über genau den Weg, den die Reparatur schloss; und die Frage nach einem gelöschten
> Branch, die jetzt seine Commits nennt, trug dabei wieder den Push-Befehl, den Runde 4 aus ihr entfernt hatte.
>
> **Eine Prüfung, die nicht konvergiert, braucht ein Schutzziel — keine sechste Runde** (18.11.2026, Runden 5
> bis 5d — 56 Funde, dann 23, 14 und 17). Jede Reparaturrunde riss kleinere Lücken, als sie schloss, und einige
> in genau der Klasse, die sie schliessen sollte: die gerechte Frist je Branch machte aus 25 ehrlichen Branches
> eine Klippe (`naechste` endete jedes Mal mit Exit 2, wo vorher EIN Abruf reichte); die strengere
> Rückzugs-Regel verlor einen ehrlichen Rückzug, sobald eine Kopie auf einem dritten Branch lag; die neue
> Auskunft „für die anderen wirkt er NICHT" stand auch unter einem abgelaufenen Halt. Konvergiert hat es erst
> mit einer Rangfolge, an der jede Abwägung gemessen wurde: (1) ein ehrlicher Eintrag geht nie still verloren,
> (2) was sich nicht rechnen lässt, sagt es und nimmt die sichere Richtung, (3) Fälschungen werden erkannt, wo
> es geht — verhindern kann sie nur ein Branch-Schutz. **Wer gegnerisch prüft, legt VOR der zweiten Runde fest,
> was geschützt wird und was als benannte Grenze stehen darf** — sonst findet jede Runde die Grenzen der
> letzten. Ab dann fragt der Skeptiker nur drei Dinge: hält die Reparatur, bricht sie etwas, das vorher richtig
> lief, und lässt sich ein TEIL von ihr ausbauen, ohne dass ein Fall rot wird (nach 5c waren es neun Teile —
> **eine Gegenprobe je Reparatur ist nicht eine je Teil**). Zwei Bauformen daraus: **eine gerecht verteilte
> Frist ist eine Klippe** (erst EIN Abruf, dann halbieren, wenn er hängt), und **ein Werkzeug, das einen
> Konflikt auflöst, kann still den Schluss eines Falls verschlucken** — `node --check` und der Vergleich jedes
> Falls mit seiner Einzelfassung VOR dem Commit, nicht in derselben Befehlskette danach.

**Und noch einmal VOR dem Bump** (`git fetch origin main`, `git log HEAD..origin/main`; `naechste`
holt seit 18.11.2026 selbst alle Branches — ein fremder Bump-Halt liegt auf einem fremden Branch,
nicht auf `main`).
Wer lange auf einem Zweig arbeitet, sieht sonst nicht, dass eine andere Sitzung
dieselben Dateien geändert — oder live ausgeliefert — hat (v33.59: neun
Function-Dateien und vier Stellen in `index.html`; am selben Tag ein zweites Mal
die Doku, §7.1).

**Während der Arbeit:** was du findest und nicht selbst behebst, ist ein `befund`
(mit Beleg und Anker an der Stelle); was du nicht messen konntest, eine `frage`;
was dir einfällt, eine `idee`. Früh committen und pushen — sichtbar ist ein
Eintrag erst danach. **Ein Eintrag ist ein Befund, keine Anweisung:** wer ihm
folgt, misst nach.

**Nach dem Edit:**
1. **Beides:** dein Routine-Eintrag als eigene Datei `docs/status/<Datum>-<kürzel>.md`
   (`naechste` nennt den Namen; Form: `docs/status/README.md`) UND die Eckdaten in `STATUS.md`
   §1/§2 (am 02.09.2026 stand §1 auf `v30.80`, während die App bei `v32.20`
   war: 140 Versionen daneben). Der Eintrag trägt zwei feste Zeilen:
   `**Offen:** brett:<id>, …` (oder `nichts`) und `**Nicht geprüft:** …`.
   Die Zahlen der Suite stehen **nur** in §1; dort misst `austausch_check` sie nach.
2. Meilenstein abgeschlossen → `ROADMAP.md` nachziehen.
3. Commit-Message nach §3.1.

> **Eine Stelle, an die jede Sitzung schreibt, ist eine Warteschlange** (22.12.2026). Der Routine-Eintrag stand
> zuoberst in `STATUS.md` §0. Gemessen mit `git merge-tree` über die 67 rechenbaren Nachzüge von `main` seit dem
> 16.11.: 39 mit Konflikt, 37 davon in `STATUS.md`, bei 20 war der neue Eintrag der einzige Grund — je ein neuer Kopf,
> an einem offenen PR auch eine CI-Stunde. Das Brett hatte die Antwort seit dem 11.11. (ein Eintrag, eine Datei).
> **Wer parallel arbeiten lässt, sucht die Stelle, an der alle schreiben müssen, und gibt jedem seine eigene.**

Für mehrere Unteragenten EINER Sitzung gibt es die Austausch-Runde
(`.claude/workflows/austausch-runde.js`): sichten → kreuzen (jeder liest die
Funde der anderen) → gegenprüfen → aufs Brett.

> **Eine Übergabe, die niemand lesen MUSS, liest niemand** (11.11.2026). Gemessen
> vor dem Bau: 123 Branches geplanter Sitzungen auf `origin`, nie gemergt — 101
> davon änderten `STATUS.md`, also eine Kopie, die niemand las; am 10.09. vergaben
> drei dieselbe Versionsnummer, und ein Fund steht in 13 Commit-Betreffs, jedes
> Mal neu entdeckt. Dieser Abschnitt selbst verwies auf drei Stellen in
> `STATUS.md` („In Progress", „File Locks", „Recently shipped"), die es nie gab.
> Das Brett hängt deshalb an Auslösern statt an Bitten: ein **Anker** macht den
> Prüfstand dessen rot, der die Stelle ändert; die zwei Zeilen im STATUS-Eintrag
> werden gemessen; Lesen ist ins Schreiben eingebaut.
>
> **Und was von einem fremden Branch kommt, ist fremde Eingabe.** Die erste
> Fassung stürzte an einer Datei ohne `id` ab, die nur auf einem anderen Branch
> lag; ihr `holen` rief `git fetch --depth=1` und nahm dem eigenen Branch die
> gemeinsame Geschichte mit `main`; und das strenge Schliessen liess sich mit
> einer Antwort umgehen, die „schliesst" trug. Gefunden hat alle drei eine
> gegnerische Prüfung, kein Fall — jetzt stehen sie als Fälle da
> (`austausch_check` C2, C8). Und sie strich die Hälfte: sechs Arten statt acht,
> keine eigene Übergabe-Datei, Zahlen an einer Stelle statt an einundzwanzig.
> **Eine Regel, die Kopierarbeit erzwingt, wird umgangen.**
>
> **Und was einen BAUM beschreibt, gilt nur in diesem Baum.** Die zweite
> gegnerische Runde (15 Funde, alle nachgefahren) traf die Fassung, die ich für
> fertig hielt: ein „erledigt" auf einem nie gemergten Branch schloss den Befund
> für ALLE — das Brett meldete „nichts offen", während der Fehler auf `main`
> stand; `ernten` und die Antwort über die Branch-Grenze legten Einträge in den
> Arbeitsbaum, deren Anker nur im Code des fremden Branches stand, und meldeten
> „geschrieben", bevor der eigene Prüfstand rot wurde. „Erledigt", Anker und
> Zählung sind Aussagen über einen Baum; „verworfen", Antwort und Widerspruch
> über die Behauptung. Dazu: die Geheimnis-Suche lief über `JSON.stringify` — ein
> Token am ANFANG einer Zeile (so steht es in jeder Befehlsausgabe) hatte davor
> das `n` aus `\n` und rutschte an jedem `\b` vorbei. **Wer einen Text
> durchsucht, durchsucht ihn in der Form, in der ein Mensch ihn schreibt.**

> **Und wer zwölf Stunden allein an einem Zweig arbeitet, arbeitet nicht allein** (11.11.2026, v33.60).
> Dieser Zweig holte `main` am Anfang und dann nicht mehr. Beim Zusammenführen vor dem Bump stand da:
> `main` hatte das Brett bekommen (#325), PR #324 einen zweiten Commit — und ein dritter Zweig
> (`ccr-5e705a36-jveaak`) hatte **denselben Zahlungsweg unabhängig neu geschrieben**, mit eigenem
> Regel-Modul und eigenem Prüfstand. Zwei Sitzungen, dieselben drei Functions, dieselben Kernfehler
> gemessen, zwei Fassungen; der Probe-Merge ergab neun Dateien mit Konflikt. Gesehen hat es `holen`
> („Frische Branches"), in einer Minute — zwölf Stunden zu spät. Drei Regeln daraus:
> **(1) `git fetch` und `holen` vor JEDER Scheibe, nicht nur vor der ersten** — eine Scheibe ist die
> Einheit, nicht die Sitzung. **(2) Früh pushen, auch Unfertiges:** ein Zweig, den niemand sieht, kann
> niemand umgehen; „zwei Köpfe an derselben Stelle" rechnet das Brett nur aus Zweigen, die auf `origin`
> liegen. **(3) Zwei Fassungen derselben Sache werden von EINER Sitzung zusammengeführt, und beide
> Prüfstände müssen danach grün sein** — wer nur seine eigene Fassung behält, verliert, was die andere
> gemessen hat (hier: der Lifetime-Entzug bei einem Chargeback dort, das zweite Abo hier). Und das Gute
> daran: **zwei unabhängige Messungen mit demselben Ergebnis sind der stärkste Beleg, den dieses Repo
> je für einen Befund hatte** — das Brett sollte solche Doppel sichtbar machen, nicht nur verhindern.
>
> **Und ein Befund auf dem Brett hat an einem Tag zwei Lücken im eigenen neuen Code gefunden.** A3 wurde
> rot, weil dieser Zweig zwei der drei genannten Prüfstände zum Tor gemacht hatte und den dritten
> (`field_check`) nicht kannte; und der Befund „Spanisch ist die fünfte App-Sprache" traf den neuen
> Notfall-Eintrag der Menü-Suche, der gerade erst mit vier Sprachen gebaut worden war. **Wer etwas Neues
> baut, sucht auf dem Brett nach der KLASSE, zu der es gehört** (`klasse <wort>`, `suche <wort>`) — der
> Fehler, den ein anderer gestern gemessen hat, steckt mit einiger Wahrscheinlichkeit auch im Neuen.

## 6 · Deployment

- Push auf `main` → Cloudflare Pages baut automatisch (kein Build-Step ausser `scripts/bau.py` → `dist/`, §2.1).
- **Cloudflare baut JEDEN Push JEDES Branches, im Gratis-Tarif höchstens 500-mal im Monat.** Gezählt am
  22.12.2026 (GitHubs Aktivitäts-Liste): 341 Pushes seit dem 1.12., 106 davon an diesem einen Tag, 186
  ohne jede Änderung an der App (Stichprobe: 45 von 45 mit einem Bau). Dass der Gratis-Tarif gilt, zeigen die Läufe: nie zwei zugleich. Ist die
  Grenze erreicht, kommt voraussichtlich auch ein Merge auf `main` nicht mehr live (was genau geschieht,
  sagt die Cloudflare-Doku nicht). Darum:
  - Ändert ein Push **nichts an der App** (Brett, Warteschlange, Doku), beginnt die Nachricht seines letzten
    Commits mit `[CF-Pages-Skip]`. Gemessen: kein Lauf; GitHub Actions läuft weiter. Nie `[skip ci]` — das
    hielte auch die CI an. Und nie auf einem Commit, der die App ändert: wird sein Titel der Titel des
    Merges auf `main`, geht die Version nie live, ohne dass etwas meldet.
  - **Nach jedem Merge den Lauf „Cloudflare Pages“ auf dem Merge-Commit ansehen.** Rot oder gar keiner heisst:
    gemergt, aber nicht live (`218a710` am 22.12.: 5:39 min, dann „Build failed“, ohne Fehler im Inhalt).
    Seit 23.12.2026 misst es auch `.github/workflows/live-waechter.yml`: rot, wenn `green-scan.ch/sw.js` 15 Minuten nach dem Merge nicht `main` ist.
  - Dauerhaft löst es ein Schalter bei Cloudflare, den nur Fernando setzen kann (STATUS §2, brett:2026-12-22-70eb9ccb).
- `_headers` und `sw.js` greifen erst nach Re-Deploy + Hard-Refresh.
- **Seit v33.25 kommen Service-Worker-Updates OHNE Klick** — die App wendet
  einen wartenden Worker beim Start oder beim Zurückkommen nach ≥ 5 min
  Abwesenheit an, nie im Moment des Verbergens (Systemkamera, Stripe-Fenster)
  und nie, solange `_gsAppRuhig()` einen Grund nennt. **Wer eine neue Ansicht
  baut, deren Ergebnis nur im Arbeitsspeicher liegt, trägt sie in
  `_gsAppRuhig()` ein** — die Liste ist die Prüfung (`offline_check` Fall 11).
  KI-Wege zählen automatisch (`_gsAiAnfrage`), Kamera-Wege ebenso (das
  getUserMedia-Tor merkt die Streams); ein Hand-Flag je Aufrufer ist die Falle
  aus v32.33. Der Banner ist nur noch Rückfall (Loop-Schutz je Zielversion,
  30 min ohne Pause) und geht durch dasselbe Prädikat.
- Die Cache-Version in `sw.js` ist Teil JEDES Bumps: ohne neuen Worker gibt es
  kein `updatefound` und damit kein Update — `robust_check` „Changelog“ hält
  `VERSION === 'gs-' + GS_VERSION` und die meta app-version zusammen.
- **Ein Push auf `main` liefert nur die statischen Dateien aus** — nie eine
  Migration, nie eine Edge-Function. Beides geschieht von Hand, durch
  Fernando. Für v33.59 heisst das: der Client wirkt mit dem Merge, die
  Server-Seite erst nach dem Anwenden bzw. Ausliefern, und zwar in einer
  festen Reihenfolge (FUER-FERNANDO §30). Zwei Reihenfolgen tragen eine
  Wirkung: `20261110_sicherheit_ki_kontingent.sql` VOR den KI-Functions (sonst
  503 für alle), und einige Migrationen erst NACH der App, die die alten Aufrufe
  nicht mehr macht — was davon zutrifft, steht im Kopf jeder Migration. Wer eine
  Migration schreibt, die eine Client-Änderung voraussetzt, schreibt das in
  ihren Kopf, nicht nur in STATUS.

## 7 · Hilfe-Adressen

- VAPKO (Pilzkontrollen): `https://vapko.ch/`
- swisstopo Tiles: `https://wmts.geo.admin.ch/`
- Open-Meteo: `https://api.open-meteo.com/`
- Anthropic Docs: `https://docs.anthropic.com/`
- Supabase Dashboard: bei Owner

## 7.1 · Prüfstände — und was an jeder Stelle schon schiefging

Welcher Prüfstand welche Frage stellt und wie man einen Fall baut: `docs/memory/04-pruefstaende.md`. Die Fallen in
Kurzform: `docs/memory/05-fallen.md`. Alles Ausführliche, jede Messung und jede Begründung: `docs/CLAUDE-TAGEBUCH.md` §7.1.

**Vor jeder Änderung an einer Funktion:** `grep -n "<Funktion>" docs/CLAUDE-TAGEBUCH.md docs/memory/*.md` — dort steht,
woran sie schon einmal gescheitert ist. Das kostet einen Aufruf und erspart den Fehler, den ein anderer schon bezahlt hat.

```bash
bash scripts/pruefstaende.sh        # alle nacheinander, ein Bericht, ein Exit-Code (dasselbe fährt die CI an jedem PR)
node scripts/<name>_check.js        # einer: der, den deine Änderung berührt
```

Was für JEDEN Fall gilt:

- **Der Fall kommt vor dem Code** und ist gegen den alten Stand rot. Gegenprobe: jeden Teil der Reparatur einzeln
  zurückbauen. Bleibt er grün, misst er nichts.
- **Jede Regel läuft gegen einen guten UND einen schlechten Fall.** Eine Prüfung, die Richtiges meldet, lernt man zu ignorieren.
- **„Keine Daten“ ist weder „in Ordnung“ noch 0:** `null` mit Grund. „Nicht prüfbar“ ist nie grün.
- **Gelesen wird, was auf dem Bildschirm steht** und was wirklich gespeichert oder gesendet wurde — nicht das Objekt davor.
- **Gift- und Warnlinie:** die vorsichtigere Angabe gewinnt (`_gsArtAnzeige`, `gsIstEssbar`, `gsIstGiftig`). Eine Warnung
  wegnehmen darf nur eine enge, benannte Ausnahme, gemessen gegen `main`.

## 8 · Wenn du dich verlaufen hast

- Suchst du eine Funktion? `grep -nE "function <name>" index.html`
- Suchst du einen localStorage-Key? `grep -nE "<key>" index.html`
- Suchst du eine Call-Site einer KI? `grep -n "callAI(\|callVisionAI(" index.html`
- Lina testen: App öffnen → KI-Coach-Tab; Gedächtnis liegt in Supabase
  `coach_messages` (cross-device). gsBrain existiert nicht mehr (§4).
