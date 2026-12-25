### 2026-12-25 - Sieben Aufträge für Claude Cowork und der Bauplan Sortiment (nur Doku)

**Anlass:** Fernando, 25.12.: Cowork soll Aufgaben bekommen, die zu ihm passen; diese Sitzung plant nur.

**Geändert:** `docs/COWORK-AUFTRAEGE.md` — ein gemeinsamer Rahmen (nur lesen, Ja vor jedem ändernden Klick, keine
Geheimnisse, Beleg je Aussage, fester Ergebnis-Block) und sechs Aufträge zum Hineinkopieren: A1 Cloudflare-Schalter,
A2 sieben offene Fragen an Fernando einsammeln, A3 Stripe-Modus nach `FUER-FERNANDO` §30i Schritt 0, A4
NVIDIA-Schlüssel widerrufen, A5 Live-Seite in Safari und Firefox, A6 Sortiment (was man in der Schweiz kaufen kann und in der App fehlt, als
Tabelle mit Quellen — Fernandos zweiter Auftrag vom 25.12.). Kein Code, keine Version.

**Dazu am selben Tag (Fernando: „alles muss gefunden werden können“), zwei Workflows, nur gemessen und geplant:**
`docs/BAUPLAN-SORTIMENT.md` (15 Scheiben, zehn Regeln der Giftlinie, elf Entscheidungen, zwölf offene Punkte nach zwei
Gegenprüfungen), `docs/sortiment/kandidaten/` (vier Listen, 6'943 Zeilen, über 98 % Modellwissen, an keinem Katalog
geeicht) mit `abgleich.py`, `docs/sortiment/belege/` (Skripte und Ausgaben). Drei Funde am heutigen Stand unabhängig
nachgestellt und aufs Brett gelegt. Auftrag A7 (die elf Entscheidungen) und Schritt 1b in A6 ergänzt.

**Am Nachmittag:** Ein dritter Workflow baute für die zwei dringenden Funde je einen Patch mit Fällen
(`docs/sortiment/patches/`). Nach dem Bauen angehalten: die Gift-Sitzung baut beide selbst (Koordinator, 25.12.);
die Patches sind Eingabe und Beleg. Gemessen dabei: die enge Varietäts-Regel macht keine von 19'178 Karten milder,
nimmt aber 13 von 26 Küchenformen (Nektarine, Schalotte, Cherrytomate …) ihr „Essbar Ja“ — sie braucht E6.

**Am Abend:** brett:2026-12-25-d75c9e08 ist mit v33.171 behoben (Gift-Sitzung, Fall S1b) und hier geschlossen; `main` eingezogen.

**Später am Abend:** brett:2026-12-25-f23b3237 ist mit v33.172 behoben (Gift-Sitzung, Fälle S0b-1 bis S0b-7) und hier geschlossen; `main` eingezogen. Zu brett:2026-12-25-5a2d6137 nachgemessen: keiner der 233 Einträge passt in die Lader-Erkennung (kein Vorlagensatz in `uses`; 89 tragen stattdessen „Keine bekannten Risiken“ im Warnfeld), Beleg `docs/sortiment/belege/ergaenzungen-gelten-als-geprueft/lader.js`.

**Offen:** dringend), brett:2026-12-25-5a2d6137 (233 Ergänzungen gelten als geprüft), brett:2026-12-25-4a072a02 (Sorten-Ebene und Scanner, Code — nicht Cowork), brett:2026-12-22-70eb9ccb, brett:2026-11-11-293d, brett:2026-11-11-4d6f, brett:2026-11-11-5bef, brett:2026-11-11-a814, brett:2026-12-23-bab22739, brett:2026-12-22-887c9731 — warten auf Fernando; die Aufträge A1, A2 und A7 holen die Antworten ein
**Nicht geprüft:** ob sich eine Cowork-Sitzung von einer Cloud-Sitzung aus starten lässt (die Umgebungsliste nennt keine Cowork-Umgebung; Fernando startet die Aufträge selbst) · ob die Menüwege bei Cloudflare, Stripe und NVIDIA heute so heissen wie beschrieben · was die echte KI zu einem Foto einer Sorte antwortet (die Läufe nutzen nachgestellte Antworten) · die Kandidatenlisten gegen einen Katalog · der Namens-Rückfall von `gsMatchScanToDb` (nur aus der Vorarbeit) · Safari und Firefox · die zwei Patches gegnerisch und mit der vollen Suite (angehalten nach dem Bauen)
