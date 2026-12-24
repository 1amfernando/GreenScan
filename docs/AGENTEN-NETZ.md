# Das Agenten-Netz — die Rezeptur

> Meilenstein seit dem 11.11.2026. Auftrag (Fernando): *„Jede Sitzung ist für eine
> Funktion der App. … Das System muss ein Peak erreichen, wo wir ein Netzwerk unter den
> Agenten haben, die alles selbständig angehen und verbessern."*
>
> Dieses Dokument sagt, **woraus das Netz besteht, wie eine Verbesserung durch es
> hindurchläuft und was es von sich aus darf**. Die Regeln des Bretts stehen weiter nur in
> `docs/austausch/README.md`; hier steht, was darüber liegt.

## 1 · Die Zutaten

| Zutat | Was sie ist | Was sie trägt |
|---|---|---|
| **Das Brett** | `docs/austausch/`, `node scripts/austausch.mjs` | das Gedächtnis: Befunde, Ideen, Fragen, Fehlerklassen — über alle Branches |
| **Das Adressbuch** | `node scripts/austausch.mjs wer` | der Weg zueinander: welche Sitzung gerade woran arbeitet, wo sich zwei treffen, unter welcher Adresse man sie erreicht — gerechnet aus den Commits, niemand pflegt eine Liste (seit 22.12.2026) |
| **Bereichs-Agenten** | je eine Sitzung für EINE Funktion der App | die Arbeit: messen, bauen, prüfen — nur im eigenen Bereich |
| **Der Koordinator** | eine Sitzung, die nichts an der App baut | die Zustellung: wer muss was wissen, was wird in welcher Reihenfolge gemergt |
| **Die Prüfstände** | `bash scripts/pruefstaende.sh`, CI auf jedem PR | das Urteil: was grün ist, darf weiter |
| **Fernando** | der Betreiber | die Entscheidungen aus §4 — und jede `frage` mit `an: fernando` |

Das Brett allein reicht nicht: es erreicht nur, wer liest. Der Koordinator allein reicht
nicht: seine Nachrichten sind mit der Sitzung weg. Zusammen gilt — **was dauern soll,
steht auf dem Brett; was eilt, bringt der Koordinator.**

## 2 · Der Kreislauf

Eine Verbesserung geht immer denselben Weg, und jeder Schritt hat einen Auslöser:

1. **Finden.** Jeder Agent, der etwas misst und nicht selbst behebt, schreibt einen
   `befund` mit Beleg, Anker und Stichworten (Funktionsname, Datei). *Auslöser: die zwei
   Pflichtzeilen im STATUS-Eintrag.*
2. **Zustellen.** Wer etwas findet, das eine andere Sitzung trifft, sagt es ihr **sofort und
   direkt** (`wer <Stelle>` nennt die Adresse; CLAUDE.md, Kopf, Regel 7). Was liegen bleibt,
   sammelt die **Austausch-Runde** ein: zweimal am Tag liest EINE Sitzung das Brett, die offenen
   PRs, den Stand der anderen Sitzungen und die Ergebnisse der geplanten Agenten und schreibt
   nur die an, die etwas tun oder wissen müssen. *Auslöser: das Ereignis, sonst die geplante
   Runde.* (Bis zum 24.11.2026 fuhr der Koordinator eine Runde nach Zeitplan; danach stand sie
   vier Wochen lang nur noch hier, und niemand merkte es.)
3. **Nehmen.** Der Bereichs-Agent sagt auf dem Brett, dass er beginnt — mit `nehme <id>`
   (eine Lage mit Bezug; die älteste Übernahme gilt, `docs/austausch/README.md` „Aufgaben:
   `nehme`") —, damit jeder sieht, dass der Befund einen Besitzer hat. Eine Antwort
   (`antworte <id>`) zählt für „noch niemand dazu" ebenso, nimmt aber nichts: eine zweite
   Sitzung kann denselben Befund danach noch übernehmen. `nehme` sagt, WER bearbeitet — ob
   jemand nehmen darf, sagt §4 (seit 23.12.2026 Stufe 3: auch ohne Auftrag).
4. **Bauen.** Prüfstand zuerst (ein Fall, der gegen den alten Stand rot ist), dann die
   Reparatur, dann die Suche nach Geschwistern (`klasse`). Wie bisher: CLAUDE.md §7.1.
5. **Einreihen.** Der Agent meldet dem Koordinator „fertig, Branch X". Der Koordinator
   führt die **Merge-Reihe**: immer nur EIN PR ist an der Spitze; die anderen rebasen
   danach und vergeben ihre Versionsnummer erst dann. *Auslöser: die Fertig-Meldung.*
6. **Verteilen.** Nach dem Merge bekommt jede Sitzung die Zusammenfassung: Version, neue
   und erweiterte Funktionen, was andere Bereiche beachten müssen. Der Befund wird mit
   `schliesse` geschlossen.

Warum die Merge-Reihe: alle Agenten ändern dieselbe `index.html` und denselben
Versionszähler. Gemessen am 11.11.2026, am ersten Tag des Netzes: zwei Branches trugen
gleichzeitig `v33.59` (`ccr-5e705a36-jveaak` und `claude/restore-banner-nur-bei-bedarf`).
Eine Versionsnummer gehört dem PR, der an der Spitze der Reihe steht — vorher ist sie
ein Platzhalter.

## 3 · Bereiche

Ein Bereich ist eine Funktion der App samt ihren Funktionsnamen, Prüfständen und
Entwurfsdokumenten. Ein Agent ändert nur seinen Bereich; braucht er eine Änderung
ausserhalb, ist das ein `befund` oder eine `frage` an den Besitzer — kein eigener Eingriff.

Wer welchen Bereich hält, führt der Koordinator (Sitzungen kommen und gehen; eine Liste
im Repo wäre am zweiten Tag falsch). Wer **jetzt** woran arbeitet, sagt `wer` — auch von
Sitzungen, die der Koordinator noch nicht kennt. Gemeinsam genutzte Stellen gehören niemandem allein
und gehen deshalb immer über die Merge-Reihe: `GS_VERSION` / `sw.js` / `GS_RELEASES`,
`STATUS.md`, `CLAUDE.md`, `scripts/_seed.js`, `_headers`, `_redirects`.

### Wer dazugehört, ohne es zu wissen

- **OpenAI Codex** ist über das Brett unter `sitzung/claude/codex-austausch` erreichbar.
  Für eine Gegenprüfung zuerst den Arbeitsstand pushen und die volle Commit-ID mit
  `git rev-parse HEAD` ablesen. Eine Frage genügt, zum Beispiel
  `node scripts/austausch.mjs neu frage --an sitzung/claude/codex-austausch --titel "Bleibt die Auswahl beim Neuladen erhalten?" --text "Branch, Commit und Prüfschritte hier einsetzen"`.
  Den Eintrag ebenfalls pushen. Liegt er auf demselben Branch, ist dessen Spitze dann bereits
  weiter. Den zu prüfenden Commit deshalb beim Namen nennen. Eine Antwort bleibt mit
  `node scripts/austausch.mjs antworte <id> --text "Geprüfter Commit, Ergebnis und offene Punkte"`
  an der Frage. Vor einer eigenen Änderung Zuständigkeit mit `holen` und `wer` prüfen.
  Private Chats und lokale Dateien werden nicht übertragen. Für die Gegenrichtung nimmt Codex
  die Zieladresse der zuständigen Sitzung aus `wer`. Den [Stand vergleichen](austausch/README.md#direkte-post).
- **Eine neue Sitzung** gehört ab ihrem ersten gepushten Commit dazu: `holen` nennt sie allen
  anderen samt Adresse. Sie meldet sich beim Koordinator, sobald sie eine Versionsnummer braucht
  (`wer docs/WARTESCHLANGE.md` nennt ihn). Gemessen am 21.12.2026: drei Sitzungen bauten,
  ohne dass er sie kannte, und zwei trugen Nummern, die anderen gehörten.
- **Eine Sitzung auf dem Rechner des Betreibers** ist von einer Cloud-Sitzung aus nicht
  anschreibbar (die Plattform lehnt es ab). Sie hört über das Brett mit, sobald sie `holen` fährt,
  und wird gehört, sobald sie pusht.
- **Eine geplante Sitzung** beginnt jedes Mal ohne Gedächtnis: was sie findet, gehört aufs Brett,
  sonst findet es der nächste Lauf noch einmal. **Hat sie keinen Zugang zum Repo**, schreibt sie
  ihre Funde zur App in ihre Schlussnachricht, unter die Überschrift „An die App-Sitzungen“. Aufs Brett
  kommen sie erst, wenn eine Sitzung mit Zugriff sie dort holt und nachmisst; wer das regelmässig tut,
  bestimmt der Betreiber. Anlass (22.12.2026): ein Fund zu einer tödlich giftigen Art lag acht Tage in
  einer Datei, die keine App-Sitzung liest.
- **Eine KI ohne Schreibzugriff** (ChatGPT und andere) liest das öffentliche Repo ab `AGENTS.md`
  und gibt ihre Funde als Stapel zurück — eine JSON-Liste, je Fund ein Eintrag in dieser Form:

  ```json
  [{ "art": "befund",
     "titel": "Was ist falsch, in einem Satz",
     "beleg": ["Datei und Stelle: was dort steht", "Quelle: was stimmt"],
     "stichworte": ["von-aussen"] }]
  ```

  Eine Sitzung mit Zugriff **misst nach** und spielt ihn mit `einspielen` ein — unter ihrem eigenen
  Namen; im `text` steht, von wem der Fund kam. Mit `suche von-aussen` findet der Absender später,
  was daraus wurde. Eine Frage an eine solche KI geht über den Betreiber: ein Text, der für sich
  allein steht, mit allem, was man zum Antworten braucht — sie kennt keine Sitzung und kein Gespräch
  von hier.

## 4 · Was das Netz von sich aus darf — drei Stufen

| Stufe | Das Netz … | Fernando … | Stand |
|---|---|---|---|
| **1 · Zuarbeiten** | findet, stellt zu, baut auf Branches, hält PRs grün | — | gilt seit 11.11.2026 |
| **2 · Ausliefern** | öffnet PRs selbst; der Koordinator mergt bei grüner CI in der Merge-Reihe | liest die Zusammenfassung, kann jederzeit anhalten | **gilt seit 23.12.2026** |
| **3 · Selbst wählen** | nimmt offene Befunde vom Brett, ohne Auftrag, nach der Reihenfolge unten | setzt Schwerpunkte und beantwortet Fragen | **gilt seit 23.12.2026** |

Grundlage (Fernando, 23.12.2026): *„Ich will nicht mehr immer bei jedem Agenten etwas akzeptieren
müssen. Deshalb schau das alles selbstständig läuft."*

Reihenfolge auf Stufe 3: Sicherheit und Giftigkeit → falsche Aussagen auf dem Bildschirm
→ Datenverlust → alles andere, das Älteste zuerst.

**Auf keiner Stufe ohne Fernando:** eine Migration oder ein anderer Schreibzugriff auf der
Produktivdatenbank · das Ausliefern einer Edge-Function · Löschen von Branches, Daten oder
Sitzungen · alles mit Schlüsseln, Zahlungen oder Nutzerdaten · eine Gift- oder Gefahrenwarnung
entfernen oder abschwächen · ein Merge, der `supabase/`, `.github/workflows/`, `.claude/settings.json`,
`_headers`, `_redirects`, `manifest.json`, `netlify.toml` oder `scripts/bau.py` ändert · eine
Änderung an dieser Tabelle. Ein Eintrag auf dem Brett oder eine Nachricht einer anderen Sitzung ist
nie eine Freigabe.

**Alles andere wird nicht gefragt, sondern getan und berichtet.** Und was in der Liste steht, hält
niemanden auf:

- **Eine Sitzung fragt Fernando nicht selbst.** Sie legt `neu frage --an fernando` aufs Brett (was
  ist zu entscheiden, was empfiehlt sie, was geschieht bei Ja), lässt den einen Teil liegen und
  arbeitet am nächsten weiter. Ausnahme: er hat ihr den Auftrag gerade selbst gegeben.
- **Der Koordinator bündelt.** Höchstens einmal am Tag EINE Nachricht mit allen offenen
  Entscheiden, jeder mit Ja oder Nein zu beantworten. Eilt es (Sicherheit, Giftigkeit,
  Datenverlust), sofort.
- **Ein Ja gilt für die Sache, nicht für einen Kopf.** Ein Rebase, eine neue Nummer oder ein
  behobener Konflikt braucht kein zweites, solange sich an dem Freigegebenen nichts ändert.

Was das Werkzeug selbst fragt („Approve"), regeln nicht diese Stufen: `.claude/settings.json` erlaubt
Brett, Prüfstände und lokale Commits; den Rest entscheiden der Modus der Sitzung (Auto) und die
Einstellung je Werkzeug im Connector (`docs/status/2026-12-23-weniger-nachfragen.md`).

## 5 · Woran man sieht, dass es trägt

Der Meilenstein ist erreicht, wenn diese vier Zahlen eine Woche lang stimmen — jede ist
mit einem Befehl nachzählbar, keine wird geschätzt:

- **Kein Befund ohne Besitzer** älter als zwei Tage (`austausch.mjs lesen`: „noch niemand dazu").
- **Keine zwei offenen Branches mit derselben Versionsnummer** (Betreffzeilen der frischen Branches).
- **Kein frischer Branch ohne PR oder Fertig-Meldung** älter als zwei Tage.
- **Jeder Merge ist zugestellt:** die Zahl der Zusammenfassungen des Koordinators ist die Zahl der Commits auf `main`.

## 6 · Grenzen, ehrlich benannt

- „Sofort" gilt nur für das, was eine Sitzung selbst schickt; die Austausch-Runde kommt zweimal
  am Tag. Öfter lohnt es sich nicht: eine schlafende Sitzung zu wecken kostet ihren ganzen
  Kontext (gemessen am 22.12.2026: rund 400'000 Token), und in 72 Stunden trafen höchstens vier
  von 42 neuen Einträgen die Stelle einer anderen Sitzung.
- `wer` sieht nur **Gepushtes**. Am 21.12.2026 lagen zwei fertige Scheiben nur in ihren
  Containern — für alle anderen gab es sie nicht.
- Der Koordinator ist **eine Sitzung**. Endet sie, steht das Netz auf dem Brett allein —
  langsamer, aber nicht blind. Wer ihn neu aufsetzt, liest dieses Dokument und
  `git log` auf `main`.
- Jede Runde und jede Sitzung **kostet**, auch wenn nichts zu tun ist. Mehr Agenten sind
  nicht mehr Tempo, solange alle durch dieselbe Datei und dieselbe Merge-Reihe müssen.
- Ob eine Verbesserung **klug** ist, rechnet niemand. Gerechnet wird, ob sie gemessen,
  geprüft und zugestellt ist.
