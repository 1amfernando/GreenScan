# Tauhain · Übergabe an den Koordinator (02.01.2027)

Das Spiel „Tauhain“ stammt von Codex. Fernando hat das Paket am 02.01.2027 übergeben. `paket/` ist das ZIP
unverändert entpackt (SHA-256 des ZIP: `fc86030761e8b7830807dac2f1df866e3f030c21787ffbb350535674ca11a905`).

## Auftrag (Fernandos Wortlaut)

> Übernimm das gesamte Projekt aus diesem ZIP. Lies zuerst START-HIER.md und sämtliche zugehörigen
> Entwicklungsanweisungen. Nutze alle erforderlichen Werkzeuge und spezialisierten Agenten effizient und
> kostenbewusst. Beginne unmittelbar mit der vollständigen Umsetzung der Jahresversion. Entwickle, teste,
> optimiere und integriere das Spiel in GreenScan auf einem eigenen Entwicklungsbranch. Arbeite selbständig und
> dokumentiere deinen Fortschritt fortlaufend. Erhalte immer eine spielbare Version. Ich möchte ein fertiges
> Produkt, keine weitere Konzeptpräsentation.

## Nachgemessen vor der Übergabe (Node 22, Chromium; nicht auf echten Geräten)

- `npm ci`, 4 von 4 Tests, `npm run build`: in Ordnung. Der Neubau ist byte-gleich mit `paket/assets/tauhain/index.html`.
- `vergleich.mjs` (TZ=Europe/Zurich) liefert genau `messung.txt`.
- Start bei 390 × 844: keine Fehlermeldung, keine Anfrage ausser der Seite selbst. Keine Schlüssel im Code.

## Was im Paket anders steht als in diesem Repo

- Fortschritt: `STATUS.md` gehört hier der App. Den Spielstand unter `docs/tauhain/STATUS.md` führen.
- `localStorage.setItem` wirft in der App nie (CLAUDE.md §3.5); auf der eigenen Spielseite gilt das normale Verhalten.
- Neue Datei zur Auslieferung: `scripts/bau.py` und Fall „Web-Root“; `/assets/*` ist ein Jahr `immutable`,
  also gehört eine Version in den Pfad (CLAUDE.md §3.8), nicht `/assets/tauhain/index.html`.
- `scripts/bau.py`, `_headers` und `manifest.json` zu ändern heisst: Merge erst mit Fernandos Ja.
- Herkunft von `quellcode/src/icons.webp` ist im Paket nicht belegt. Vor einer Auslieferung klären.
- Abmelden: Der Spielstand `greenscan.tauhain.v1` braucht eine Entscheidung, wem er gehört (CLAUDE.md §3.6).
