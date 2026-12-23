### 2026-12-22 kein Bump — schlanke Auslieferung, Scheibe 1: nur noch die App liegt im Netz (PDF-A5, Dateien)

**Anlass:** Der Web-Root war das ganze Repo, darum waren `docs/`, `scripts/`, `supabase/`, `CLAUDE.md`, `STATUS.md` usw. abrufbar.

**Gebaut:** `scripts/bau.py` kopiert eine Positivliste nach `dist/`, `netlify.toml` liefert `dist/` aus. `index.html`, `sw.js`, `data/` und die Version
sind unverändert; die Quelle läuft weiter ohne Build. Nicht ausgeliefert, obwohl in `assets/`: `assets/icons/README.md` und `assets/icons/preview.html`.
Neuer Prüfstand `auslieferung_check`; er meldet auch einen Pfad in JS, CSS oder Manifest, den es nur in der Quelle gibt (lokal liefe das, live fehlte es still).

**Betreiber, einmalig bei Cloudflare:** Workers & Pages → `greenscan-app` → Settings → Build.
1. Branch control: „Preview branch“ auf „None“ (brett:2026-12-22-70eb9ccb; das geht schon vor dem Merge). Die Bau-Einstellungen gelten für alle
   Zweige: ohne diesen Schritt scheitert nach Schritt 2 die Vorschau jedes Zweigs, der `scripts/bau.py` noch nicht hat.
2. **Erst nach dem Merge:** Build command `python3 scripts/bau.py`, Build output directory `dist`, speichern. Vorher scheitert jeder Bau von `main`.
3. Deployments → der oberste Production-Eintrag, nicht älter als dieser Merge → „Retry deployment“. Danach muss `/STATUS.md` 404 liefern und
   `/.well-known/assetlinks.json` 200. Kommt `/STATUS.md` weiter mit 200, nahm der Retry die alten Einstellungen; der nächste Merge auf `main` nimmt die neuen.

Netlify braucht keinen Klick: `netlify.toml` überstimmt Build command und Publish-Ordner der Oberfläche. Nur ein dort gesetztes „Base directory“
würde die Pfade verschieben. Alte Netlify-Vorschauen zeigen das ganze Repo noch, bis Netlify sie löscht (nach 30 Tagen).

**Rückweg:** Netlify: nur `netlify.toml` löschen. Cloudflare: Deployments → vorige Version zurückrollen, oder beide Felder leeren und neu bauen lassen.
**`scripts/bau.py` bleibt liegen, bis die Felder bei Cloudflare leer sind** — sonst scheitert dort jeder Bau, und `green-scan.ch` bleibt still auf der
alten Version stehen. Die Quelle bleibt jederzeit direkt auslieferbar.

**Dabei gefunden:** `push_helfer.mjs` nennt `icons/icon-96.png` als Abzeichen der Push-Nachricht, und die Datei gab es nie. Live kam dafür die App
als HTML mit 200. Neu ist sie da (weisse Edelweiss-Form auf durchsichtigem Grund, Android nimmt nur die Deckkraft); keine Edge-Function muss dafür
neu ausgeliefert werden. Der Fall `server` im `auslieferung_check` war ohne die Datei rot.
**Gegenprobe im Browser** (23.12., 375 px, v33.126): alle 15 Bildschirme aus `dist/` und aus der Wurzel, gleiche Texte bis auf zwei, die sich auch
innerhalb einer Version bei jedem Öffnen ändern (Startseite, ausgeloste Tagesaufgabe im Spiel); keine fehlende Datei, kein Fehler. `/STATUS.md`,
`/CLAUDE.md`, `/docs/…`, `/scripts/…` und `/netlify.toml` liefern aus `dist/` 404.

**Offen:** brett:2026-12-22-70eb9ccb — dieselbe Seite bei Cloudflare wie die drei Schritte oben (STATUS §2)
**Nicht geprüft:** `python3` im Build-Abbild beider Hoster (Netlify zeigt es am Vorschau-Deploy, Cloudflare erst nach den drei Klicks) · ob „Retry deployment“ bei Cloudflare Pages die neuen Einstellungen nimmt (die Doku sagt es nur für Workers Builds) · der Prüfstand unter echtem Node (auf dem Mac lief er mit nachgebildetem `fs`/`path`: 7 Fälle grün; die CI fährt ihn).
