### 2026-12-23 - v33.145: Die Android-App sagt, wenn es eine neue Version gibt

Fernando will die neuste Fassung überall, auch in der App zum Herunterladen (#435). Das Paket lädt sich nicht selbst
nach und merkte bisher nichts von einer neuen Fassung. Das muss in der ERSTEN verteilten APK stehen: wer eine ohne
Hinweis hat, erfährt nie von einer mit.

- `gsHuelleUpdatePruefen` (`index.html`) liest `VERSION` aus `/sw.js?live=<Zeit>` von green-scan.ch: acht Sekunden nach
  dem Start und beim Zurückkommen, höchstens alle sechs Stunden. Neuer als das Paket → das vorhandene Banner mit
  „Herunterladen“, dazu eine Zeile auf der Karte in den Einstellungen. Weggetippt schweigt das Banner einen Tag.
  Kein Netz oder keine lesbare Nummer: nichts.
- Die Hülle lässt dafür genau diese eine Adresse ins Netz (`Pfade.liveStand`: GET, nie der Hauptrahmen, nur Ziffern).
  Kein neuer Empfänger, keine Änderung an der CSP.
- `apk_check` P9 (echtes Java, 30 Anfragen, eine erlaubt), A10 (sieben Lagen, dazu Wegtippen, der Tag danach, Herunterladen und
  eine laufende Arbeit). Neun Rückbauten, jeder rot.

Zwischen Merge und fertiger APK liegen einige Minuten: wer genau dann herunterlädt, bekommt noch die vorige Fassung.

**Offen:** nichts
**Nicht geprüft:** auf einem echten Telefon, weder die Anfrage durch die WebView noch das Herunterladen im Browser.
