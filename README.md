# zz-sicherung — die Sicherung des Bretts

Geschrieben vom Brett-Waechter (.github/workflows/brett-waechter.yml auf main).
Byte-gleiche Kopien jeder Eintragsdatei jedes Branches, je Lauf EIN Stand ohne Geschichte. Nie von Hand aendern — der naechste Lauf baut den Stand neu.
Unter eintraege/ liegt je id die Fassung, die zuletzt fuer Leser galt; unter fassungen/ jede weitere (umgeschrieben, oder auf zwei Branches verschieden);
unter quarantaene/ eine einmal gesicherte Fassung, die die heutigen Leseregeln nicht mehr annehmen.
Regeln: docs/austausch/README.md auf main.
