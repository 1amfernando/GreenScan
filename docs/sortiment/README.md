# Sortiment — Arbeitsmaterial zum Bauplan

Gehört zu `docs/BAUPLAN-SORTIMENT.md` (25.12.2026). Nichts hier wird von der App geladen oder ausgeliefert.

- `kandidaten/` — vier Listen, eine Zeile je Pflanze (JSON je Zeile): `name`, `lat`, `sorte`, `gruppe`, `status`
  (`da` · `nur_art` · `gattung_da` · `fehlt`), `ids`, dazu je Liste `rang`, `stufe`, `kulturgruppe`,
  `synonym_treffer`, `hinweis`. **Über 98 % Modellwissen, an keinem Katalog geeicht** — eine Suchliste, keine Quelle.
  Der Status ist gegen `data/plants.v1.js` gerechnet und kennt keine Synonyme und Schreibvarianten.
  Neu rechnen: `python3 docs/sortiment/kandidaten/abgleich.py docs/sortiment/kandidaten/<datei>.jsonl`.
- `belege/` — die Skripte, mit denen der Scan-Weg und die drei Funde vom 25.12. nachgestellt wurden, samt Ausgaben.
  Sie laden die App aus `/home/user/GreenScan` (der Pfad jeder Cloud-Sitzung) in Chromium und spielen der App eine
  feste KI-Antwort vor; die echte KI ist nicht gefragt worden. Playwright laden sie von der festen Adresse der
  Cloud-Umgebung (`/opt/node22/lib/node_modules/playwright`); einige schreiben ihre Ausgabe in den Ordner der
  Sitzung, die sie fuhr. Wer einen Lauf wiederholt, passt diese zwei Pfade an.

Keine Angabe zu Gift oder Essbarkeit in diesen Listen ist belegt. Wer daraus Einträge der App macht, folgt den
Regeln der Giftlinie im Bauplan (§3) und dem Einspiel-Werkzeug (§6).
