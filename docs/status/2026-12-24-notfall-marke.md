### 2026-12-24 - v33.152: Die KI darf einen Notfall melden

**Anlass:** Die Regeln erkennen, was in ihren Listen steht. Von 131 neuen Stich-Sätzen waren 86 dringend; „Nach dem Wespenangriff ist mein Vater ganz still
geworden“ blieb ohne Nummer. Die Koordination hat der Marke mit fünf Bedingungen zugestimmt.

**Geändert:**
- Beginnt die Antwort der KI mit `[[NOTFALL]]`, steht darüber derselbe Block wie bei einem erkannten Notfall: bei Gift die 145, bei einem Stich die 144, beim Tier die
  Tierarztpraxis. In Lina, im Scan-Chat und im Sprachmodus (dort mit Knöpfen zum Anrufen).
- Wann die KI die Marke setzt, sagt ein Satz im System-Text: wenn ein Mensch oder Tier eben etwas aufgenommen hat oder jetzt Anzeichen zeigt; nicht bei der Frage,
  ob etwas giftig ist, und nicht bei Gartentipps.
- Die Marke selbst sieht niemand: Ein Leser nimmt sie in jeder Schreibweise heraus, bevor die Antwort gezeigt, vorgelesen, gespeichert oder weitergegeben wird.
- Zwischen der Marke und dem Block steht eine Wand im Code: Bei einer blossen Frage („Ist der Fingerhut giftig?“) oder einem Satz über eine Pflanze erscheint nichts, auch wenn
  die KI die Marke setzt. Im Zweifel ist sie offen; die vier Nachrichten davor zählen mit.
- Wechselt jemand das Gespräch, während die KI antwortet, erscheint die Nummer als Meldung.

**Geprüft:** `scan_check` NM1–NM9, je Weg ein Fall; ohne diese Änderung sind alle neun rot. 24 Schreibweisen der Marke. Eine KI, die sie bei jeder von 31 Fragen setzt: 9
ganz unverändert, 22 mit einem Block mehr; Anfragen, Cloud, Warnungen, Tab und Aktionen bleiben gleich. Die Wand: 3408 Notfälle, keiner bleibt hängen, auch keiner von 147 ohne
Signalwort oder als Frage; 175 von 190 Alltagsnachrichten ohne Block. 63 Gegenproben rot. `_gsLinaSicherheit` und die Regeln der Erkennung sind unverändert.

**Offen:** nichts
**Nicht geprüft:** ob die echte KI die Marke setzt und wie oft zu viel — das misst von hier aus niemand. Bei einem Beinahe-Notfall („Mein Kind hat Apfelmus gegessen“) entscheidet allein sie. Dafür sind sechs Sätze gedacht, die die Regeln alle still lassen.
Mit Nummer: „Nach dem Holundersirup zittert meine Tochter.“ · „Nach dem Wespenangriff ist mein Vater ganz still geworden.“ · „Unser Pony war bei den Hornissen und will
nicht mehr aufstehen.“ Ohne Nummer: „Ist der Rote Fingerhut giftig?“ · „Wann schneide ich die Eibe zurück?“ · „Ich habe einen Mückenstich am Arm, er juckt.“
