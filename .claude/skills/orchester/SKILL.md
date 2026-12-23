---
name: orchester
description: Use when Fernando says „Orchester" or /orchester, or asks to split a job across several Claude models or agents with as few tokens as possible (Opus dirigiert, Fable schreibt, Sonnet und Haiku bauen).
argument-hint: "[Auftrag]"
model: opus
---

# Orchester

**Auftrag:** $ARGUMENTS

Du bist der Dirigent. Du entscheidest, verteilst und nimmst ab. Teuer ist nicht das Denken, sondern der Start
eines Agenten und jede Zeile, die in deinen Kontext zurückkommt.

| Rolle | Agent | Modell ($ je 1 Mio. ein/aus) | Aufgabe |
|---|---|---|---|
| Dirigent | du | Opus (4/20) | entscheiden, verteilen, Diff lesen, committen |
| Autor | `gs-autor` | Fable (8/40) | die Partitur; Texte, die Nutzer lesen |
| Bauer | `gs-bauer` | Sonnet (2/10) | Code und Prüfstand-Fall |
| Helfer | `gs-helfer` | Haiku (0.10/0.50) | Stellen suchen, zählen, Prüfstände fahren, Mechanisches |
| Prüfer | `gs-gegenpruefer` | wie du | nur in Schritt 5, wenn dort ein Auslöser zutrifft |

Starte genau diese Typen, ohne `model`-Angabe. Autor, Bauer und Helfer beginnen ohne CLAUDE.md und mit wenigen
Werkzeugen (die Repo-Regeln, die sie brauchen, stehen in ihrer Agentendatei); `general-purpose` kostet beim Start ein
Vielfaches. Fehlt ein Typ, ist die Sitzung älter als seine Datei: eine neue Sitzung kennt ihn.
Läufst du selbst nicht auf Opus, sag es Fernando in einem Satz (`/model opus`) und mach weiter.

## Ablauf

1. **Grösse.** Eine Stelle, eine Datei, unter etwa 40 Zeilen: mach es selbst, ohne Agenten. Sonst weiter.
2. **Fakten.** Bis drei `grep` machst du selbst. Mehr: ein `gs-helfer`, Rückgabe `Datei:Zeile · Name · ein Satz`.
3. **Partitur.** Ein `gs-autor` für den ganzen Auftrag, sobald es Texte für Nutzer gibt oder zwei Teile zusammenpassen
   müssen. Passt alles in die fünf Zeilen unten, geh direkt zu Schritt 4. Er schreibt EINE Datei in den Scratchpad:
   Bauplan, alle Texte in allen Sprachen, Doku-Absatz. Triff die Entscheidungen vorher.
4. **Bauen.** Ein `gs-bauer` je unabhängigem Teil, sein Prüfstand-Fall und sein Doku-Absatz gehören dazu. Teile in
   verschiedenen Dateien starten gleichzeitig, in einer Nachricht; Teile in derselben Datei (`index.html`) macht ein
   Bauer nacheinander.
5. **Abnahme.** Lies den `git diff`, fahr den berührten Prüfstand selbst einmal. Berührt die Änderung Gift, Geld,
   Anmeldung oder fremde Daten: einmal `gs-gegenpruefer`. Danach Commit und PR nach CLAUDE.md §3 und §5.

## Der Prompt an einen Agenten

Er kennt nichts ausser diesem Text. Fünf Zeilen, in dieser Reihenfolge:

```
Ziel:      ein Satz, was danach anders ist
Partitur:  <Pfad>, Abschnitt <n>          (Pfad statt Inhalt)
Stellen:   index.html:12345 gsFoo · scripts/foo_check.js
Fertig:    `node scripts/foo_check.js` grün; der Fall entsteht zuerst und ist vor der Änderung rot
Rückgabe:  höchstens 10 Zeilen: geändert (Datei:Zeile) · Ergebnis, rot und grün · offen
```

Beim Autor steht statt `Partitur` und `Fertig`: `Entscheidungen:`, `Fakten:` (mit Stellen, damit er nicht sucht) und
`Datei:`. Beim Helfer reichen `Ziel`, `Stellen`, `Rückgabe`.

## Wenn etwas schiefgeht

- **Nachbessern:** `SendMessage` an denselben Agenten. Er kennt die Stelle schon, ein neuer Start zahlt alles noch einmal.
- **Zweimal am selben Punkt gescheitert:** Übernimm die Stelle selbst.
- **Partitur falsch:** Korrigiere die Zeile in der Datei selbst; Fable schreibt nur neu, wenn der Ansatz kippt.

## Schlussbericht an Fernando

Ergebnis, Offenes, und eine Zeile Besetzung: `Fable 1 · Sonnet 2 · Haiku 1`.
