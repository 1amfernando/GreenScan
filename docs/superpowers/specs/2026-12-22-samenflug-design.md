# Samenflug (Entwurf, 22.12.2026)

Fernando hat das Blätterfangen als zu naheliegend verworfen und Vorschlag 1 („Samenflug“) gewählt.

## Spiel
- Ein Samen im Wind, ein Daumen: halten = Schirm offen (schwebt), loslassen = Sturz (holt Schwung).
  Nach einem Sturz öffnen schiesst hoch.
- Wo er landet, wächst ein Baum. Er bleibt, altert mit jedem Flug und wächst, wenn man dort wieder landet.
- Eigene Kronen sind Sprungbretter (Sturz hinein), hohe Bäume bekommen Vögel, die einen tragen.
- Thermik, Tautropfen, Wasser (kein Baum). Landschaft wechselt mit der Strecke.
- Ab einem Baum in einem Revier (je 200 m) darf man dort starten.
- Drei laufende Aufträge; erledigte Aufträge schalten zwei weitere Samenarten frei.

## Bau
- `assets/game/samenflug.v1.js`, erst beim Betreten geladen. Rechnung mit festem Zeitschritt und
  Welt aus Zufallsstart; `GSSamen.selbsttest()` fliegt ohne Bild.
- Speicher `gs_samenflug`, je Konto, bleibt beim Abmelden, nur auf diesem Gerät.
