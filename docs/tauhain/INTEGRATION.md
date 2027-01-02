# Tauhain · Einbau in GreenScan (umgesetzt am 02.01.2027 mit Fernandos Ja)

| Was | Wo |
|---|---|
| Spielseite, eine Datei, ein Jahr `immutable` | `assets/tauhain/1/index.html` (`bau.py` kopiert `assets/` schon ganz) |
| Menü und Menüsuche | `index.html`: `#mi-tauhain`, `gsTauhainOeffnen`, `GS_TAUHAIN_PFAD` |
| Offline-Start | `sw.js`: `NAV_SEITEN` und `SHELL_URLS` (rund 1,4 MB mehr beim Installieren) |
| Abmelden | Präfix `greenscan.tauhain.` in `GS_KEEP_PREFIXES`: der Garten liegt nur auf dem Gerät und bleibt |
| Prüfsumme | `scripts/robust_check.js`, Fall «Adressen ziehen mit» |
| CSP | unverändert, mit den Kopfzeilen aus `_headers` geprüft |

Nicht dabei: die Android-App (Menüpunkt dort ausgeblendet). «Konto löschen» räumt wie bisher den ganzen
Gerätespeicher, also auch den Garten.

## Spielstand

`greenscan.tauhain.v2` (Feld `version: 2`). `greenscan.tauhain.v1` wird nie beschrieben. Ein neues Kapitel ergänzt
sein Gebiet beim Laden (`restore`), ein Stand aus einer neueren Fassung bleibt unangetastet.

## Rückrollen

Menüeintrag, die zwei Zeilen in `sw.js` und den Ordner entfernen, Version erhöhen. Der Spielstand bleibt auf dem Gerät.
