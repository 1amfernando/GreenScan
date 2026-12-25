# Seitenplan — was jede Seite noch braucht

Auftrag Fernando, 24.12.2026: „Mache für jede Seite einen Plan was es noch braucht.“ Stand v33.176.
**Gemessen** heisst: in der laufenden App gesehen. Der Rest ist im Code gelesen; wer einen Punkt nimmt, misst zuerst nach.
Gesucht wird über den Funktionsnamen. Vor dem Bauen: `node scripts/austausch.mjs wer <Funktion>`.
Aufwand: **k** unter 40 Zeilen · **m** eine eigene Scheibe · **F** braucht eine Entscheidung von Fernando.

Home, Scanner, Suche und Lina stehen in `docs/HAUPTFUNKTIONEN.md`; eine eigene Sitzung arbeitet daran.

## Zuerst: was auf dem Bildschirm nicht stimmt

Eine falsche Angabe schadet mehr als eine fehlende Funktion. Zusammen sind das zwei bis drei Scheiben.

| Seite | Was falsch ist | Wo | |
|---|---|---|---|
| Meine Pflanzen | Das eigene Foto fehlt auf der Karte, weil die Hintergrund-Angabe ungültig ist (gemessen) | `gsNewPlantCard` | k |
| Meine Pflanzen | „Wasser: Wenig · Licht: Schatten“ steht auch da, wenn niemand etwas angegeben hat | `_gsProfilHtml`, `gsNewPlantCard` | k |
| Garten | „5 × 4 m“ steht auch bei einem Garten ohne Masse (gemessen) | `_gsGartenMasse`, `_gsG3Karte` | k |
| Garten | „✓ alles versorgt“ am Saisonende, obwohl Arbeit ansteht | `_gsG3Karte` | k |
| Kalender | Tomaten „auspflanzen“ schon im April, vor den Eisheiligen (gemessen) | `SEASON_DATA` | k |
| Markt | Ein Ladefehler sieht aus wie ein leerer Markt | `loadMarketFromSupabase`, `renderMarket` | k |
| Markt | „In der Nähe“ meint immer Zürich: `gs_user_region` wird nirgends gesetzt | `renderMarket` | k |
| Markt | Eine Bewertung bleibt auf dem eigenen Gerät, sieht aber abgeschickt aus | `submitRating` | k ausblenden, F für echte |
| Rezepte | „Teilen“ teilt die App und nicht das Rezept | `openRecipeDetail` | k |
| Wissen | Ohne Netz steht „keine … in der DB“ statt „nicht geladen“ | Wissens-Reiter | k |
| Wissen | „Phacelia und Senf fixieren Stickstoff“ stimmt nicht, das tun Leguminosen wie Klee und Wicke | Tipp des Tages | k |
| Einstellungen | „Masseinheiten“ ändert nichts an den angezeigten Werten | Auswahl `imperial` | k entfernen |
| Community | Kommentare bleiben bei einem Fehler auf „Lädt …“ stehen | `openComments` | k |
| Mehr | „LIVE“ leuchtet auch, wenn nichts geladen wurde; Fehler stehen als „Failed to fetch“ da | Kacheln in „Mehr“ | k |

## Karte

**Geliefert mit dieser Scheibe:** Strecke, Zeit, Tempo und Höhen stimmen; Feld über der Karte; Pause; Tour-Ansicht mit
Karte, Höhenprofil, Kilometern und Funden; Liste mit Bestwerten. Genaue Höhen von swisstopo auf Knopfdruck, ohne Anfang und Ende.

1. **Aufzeichnen mit gesperrtem Bildschirm** (m, F). Im Browser geht das nicht, iOS und Android halten die Seite an.
   Möglich ist es nur in der Android-Hülle mit einem Vordergrund-Dienst und einer neuen Berechtigung.
2. **Fund direkt aus der Aufzeichnung** (k): Knopf im Feld, Ort und Zeit sind schon da.
3. **GPX öffnen** (m): eine fremde Tour laden und ihr auf der Karte folgen.
4. **Die Karte ohne Empfang** (m): den Ausschnitt einer geplanten Tour vorher laden. Erst Bedingungen von swisstopo prüfen.
5. **Kopf der Karte aufräumen** (k): drei Knopfreihen liegen über der Karte, „Alles löschen“ steht neben „GPS“.

## Meine Pflanzen

1. **Rückgängig nach „Giessen“** (k): ein Fehltipp trägt heute sofort ein. `gsQuickDone`
2. **Mehr Karten auf einen Blick** (m): eine fällige Aufgabe steht zweimal da, sichtbar sind nur zweieinhalb Karten.

## Garten

1. **Giess-Hinweis** (k): er hat keinen Hintergrund und nennt auch Pflanzen aus anderen Gärten. `gsCheckWaterNeeded`
2. **Was als Nächstes kommt** (m): nächste Ernte und nächste Pflege in die Kopfzeile. `renderGarden`

## Kalender

1. **Eine Antwort je Kultur** (m): bei 16 Kulturen sagen Saisonliste und Säkalender Verschiedenes. `SEASON_DATA`, `GS_SAE_DB`
2. **„Dein Anbau“ zählt nur einen Teil** (k): Pflanzungen aus dem Garten fehlen.
3. **Von der Liste zur Tat** (m): „Einpflanzen“ und „In den Säkalender“ direkt an der Kultur.
4. **Der Winter ist fast leer** (m): Lagern, Schneiden, Planen, Saatgut bestellen.

## Community

1. **Beitrag direkt melden** (k, F falls der Server etwas Neues braucht): heute nur auf Umwegen. `renderSocialFeed`
2. **Filter „Noch ohne Antwort“** (k): so bekommt jede Frage eine Chance.
3. **Absätze bleiben erhalten** (k), und die Art des Beitrags steht als Wort da statt nur als Symbol.

## Markt

1. **Bewertungen, die alle sehen** (F): braucht eine Tabelle und Regeln gegen Missbrauch.
2. **Gratis zuerst, alle Kantone zur Auswahl** (k).

## Rezepte (Codex hat Auftrag 48, vorher absprechen)

1. **Suche und Filter zusammen** (k): heute hebt das eine das andere auf, und von 202 Rezepten erscheinen 60 ohne Hinweis.
2. **Filter ohne Treffer weg** (k); 21 Rezepte findet kein Filter.
3. **„Jetzt in Saison“ und das Warnzeichen schon auf der Karte** (m).

## Heilmittel (Codex hat Auftrag 49, vorher absprechen)

1. **Warnzeichen auf der Karte** (k): 54 von 82 tragen eine Warnung, die erst nach dem Öffnen zu lesen ist.
2. **Ein Suchfeld** (k), **Filter ohne Treffer weg** (k), „Zufall“ achtet auf den Filter (k).

## Wissen (Codex hat Auftrag 47, vorher absprechen)

1. **Treffer antippen** (m): Suchtreffer führen heute nirgends hin, und es gibt zwei Suchfelder.
2. **Tipp des Tages zur Jahreszeit** (k).
3. **„Gelesen“ erst nach dem Lesen** (k): heute zählt ein Artikel nach zwei Sekunden.
4. **„Buch einlesen“ nur für Admins zeigen** (k).

## Einstellungen und Mehr

1. **Sprache nach oben** (k), danach klarere Gruppen (m).
2. **Rezepte und Einstellungen in die Navigation** (k).
3. **Ziele vor dem Feedback** (F): Fernando wollte das Feedback oben, darum liegen die Ziele weit unten. `gsMoreFeedbackFirst`

## BlattFänger

Steht mit Absicht nicht im Menü, der Nachfolger heisst „Samenflug“. Nur eins lohnt sich noch: zwei Tagesaufgaben
(`water5`, `collect2`) sind nicht zu schaffen (k). Ob das Spiel ganz weg soll, entscheidet Fernando (F).

## Reihenfolge

1. Karte: diese Scheibe.
2. Die Tabelle oben, gebündelt in zwei PRs (Cloudflare zählt jeden Bau).
3. Karte 2 und 5, Kalender 1, Garten 2.
4. Rezepte, Heilmittel und Wissen mit Codex abstimmen.
