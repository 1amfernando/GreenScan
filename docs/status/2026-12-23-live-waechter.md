### 2026-12-23 (live-waechter) - Ist `main` wirklich auf der Webseite? Ein Lauf misst es nach jedem Merge

Fernando, 23.12.2026: „Ich will immer dass die neusten Updates auch direkt auf der Webseite sind.“

- **Gemessen, 23.12., rund 11:40 UTC:** `green-scan.ch` liefert v33.135, `sw.js` und `index.html` wie `main` (in
  `index.html` ersetzt Cloudflare nur die Mailadressen). `green-scan.ch` ist aus dieser Cloud-Sitzung erreichbar;
  `CLAUDE.md` §2.1 sagt es jetzt. `*.pages.dev` und `*.netlify.app` bleiben gesperrt.
- **Neu:** `.github/workflows/live-waechter.yml` vergleicht nach jedem Push auf `main` und zweimal am Tag `sw.js` der
  Webseite mit `main`. Rot nach 15 Minuten Abweichung. Anlass: `218a710` war gemergt und nicht live, ohne Meldung.
- **Die Monatsgrenze ist nah:** seit dem 1.12. tragen 390 gepushte Commits einen Cloudflare-Lauf, im Gratis-Tarif sind
  500 im Monat erlaubt. Der Schalter für die Vorschau-Zweige (STATUS §2) ist damit dringend.

**Offen:** brett:2026-12-22-70eb9ccb — der Schalter bei Cloudflare, nur Fernando
**Nicht geprüft:** der rote Weg auf GitHub selbst; lokal mit einer veränderten `sw.js` nachgestellt.
