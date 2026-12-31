### 2026-12-31 - v33.182: Quiz – „essbar?“ und „giftig?“ aus einer Rechnung

**Anlass:** Beim Nachmessen des Quiz fiel auf, dass „Nur gekocht“ bei jedem Speisepilz als falsch gilt. Die Koordination hat diesen Teil vorgezogen; der Rest kommt im Januar.

**Gemessen über 3'135 geprüfte Einträge (1'950 Arten)** (Schnell-Quiz der Startseite und Ersatzfrage des Tagesquiz, je „essbar?“ und „giftig?“), vorher → jetzt:

| | Fälle |
|---|---|
| „Essbar“ ist richtig, der Eintrag trägt eine Warnung (Bärlauch) | 646 → 0 |
| „Essbar“ ist richtig, die Art hat Stufe 1 oder mehr | 234 → 0 |
| „Essbar“ ist richtig bei einem Pilz, ohne ein Wort vom Garen | 724 → 0 |
| „Nicht essbar“ gilt bei einer giftigen Art als falsch | 802 → 0 |
| „Nicht giftig“ ist richtig bei einem Pilz oder trotz Warnung | 1'750 → 0 |
| Antwort leiser als vorher | 0 |

**Geändert:**
- `_gsQuizFrage(sp, typ)` sagt, was bei dieser Art richtig ist und welche drei Antworten sicher falsch sind. Ist nichts sicher, fragt das Quiz nach der Familie oder dem lateinischen Namen.
- Gelesen werden alle Einträge der Art: Warnt einer, heisst sie nicht „Essbar“. Nennt einer Tee oder Tiere, gilt das nicht als falsche Antwort.
- Speisepilze: „Nur gut durchgegart, nach Pilzkontrolle“. Stufe 5 heisst neu „Tödlich giftig“.
- Auf jedem Gerät dieselbe Frage: Eigene, vom Scanner gelernte Arten ändern keine Antwort.
- Ab 2028 wäre die Ersatzfrage an vielen Tagen leer geblieben (`>>` statt `>>>`).
- Nicht gefragt werden Pilze, die keinen Alkohol vertragen, und Namen, die auch eine giftige Art trägt.
- Battle und „Üben“ fragen wie bisher nicht nach Gift und Essbarkeit (folgt im Januar). „Üben“ zählt nur noch, was jemand beantwortet hat.

**Geprüft:** `quiz_check`, sechs neue Fälle und einer angepasst; auf dem alten Stand rot. 60 Gegenproben, jede einzeln rot. Die Gift-Kette (`_gsArtAnzeige`, `gsIstEssbar`, `gsMatchScanToDb`) ist unverändert.

**Offen:** nichts
**Nicht geprüft:** die Tagesfragen vom Server (eigene Tabelle); ob die Angaben der Artenliste stimmen; ein echtes Telefon.
