### 2026-12-23 v33.133 — Pflanzen-Stimme (#376): eine Pflanze sagt, was gemessen wurde, und nicht mehr

Nachgetragen: die Scheibe ging mit dem Sammelstand (#423) ohne eigenen Eintrag auf `main`. Geschrieben aus dem Code, den
Commits von #376 und einem neuen Lauf der drei Prüfstände, nicht von der Sitzung, die sie gebaut hat.

**Was sie tut:** an einer Pflanze mit gekoppeltem Gerät öffnet sich ein Gespräch mit drei Fragen (Wie geht es dir? ·
Brauchst du Wasser? · Hast du genug Licht?). Die Antwort rechnet die App aus Messwerten und Regeln; eine KI ist nicht beteiligt.
Jeder Satz über einen Wert nennt Wert, Grenze, Zeit und Quelle. Ein Leser: `gsPflanzenStimmeAntwort(p, frage)`.

**Schutzziel, in dieser Reihenfolge** (vollständig: `docs/CLAUDE-TAGEBUCH.md` §3.3):
1. Kein Urteil ohne einen Wert von heute an einem Gerät, das meldet; bei Wasser auch nicht, wenn danach gegossen wurde.
2. Kein Satz über alle oder keine Messwerte, den nicht alle Geräte der Pflanze tragen.
3. Kein Befehl. Was sich nicht entscheiden lässt, sagt weniger; keine Entwarnung neben einer Untergrenze, die sich nicht prüfen lässt.

**Gemessen am 23.12.2026 auf `b839dab`:** `stimme_check`, `stimme_dialog_check` und `stimme_browser_check` ohne Rot; die
Zahlen stehen im Kopf der Prüfstände.

**Dazu berichtigt:** vier Einträge in STATUS §0 trugen vorläufige Nummern (Heute, Pflanzenprofil, Scanner, 3D-Modelle). Unter jeder
Überschrift steht jetzt, dass sie als v33.133 ausgeliefert sind. Die Regelzeile zu `gsErinnerungZuHeute` steht im Tagebuch §3.3.

**Offen:** brett:2026-12-22-887c9731 (alter Wert eines zweiten Geräts in der Schnellfrage, Fernando), brett:2026-12-22-4c1273ca (Benachrichtigung, nicht gebaut), brett:2026-12-22-61553c92 (eine Regel heisst „erfüllt“, obwohl der Wert keine Zahl ist). Der Bauauftrag „Foto-Brücke“ liegt noch nur in der Sitzung, die ihn geschrieben hat.
**Nicht geprüft:** ein echtes Gerät mit echten Messwerten, ein echter Server, ein echtes Telefon; vorläufige Nummern in Code-Kommentaren.
