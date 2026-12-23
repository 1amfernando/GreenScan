### 2026-12-23 (apk-ausliefern) - Die Android-App wird bei jeder neuen Version gebaut und zum Herunterladen abgelegt

Fernando, 23.12.2026: „APK auch anbieten“.

- **Neu:** `.github/workflows/apk-ausliefern.yml` baut nach einem Push auf `main` mit neuer Version die signierte APK und
  legt sie als GitHub-Release `apk-v<Version>` ab. Ohne Schlüssel baut er nichts und sagt es.
- **Der Schlüssel** gehört Fernando und liegt in der GitHub-Umgebung `apk`, freigegeben nur für `main`
  (`docs/FUER-FERNANDO.md` §22). Ein anderer Schlüssel als bei der letzten Fassung ist rot, bevor etwas ausgeliefert wird.
- **Gemessen:** die echten Schritte des Workflows lokal, mit Wegwerf-Schlüssel und nachgebildetem `gh`: kein Schlüssel,
  schon ausgeliefert, erste Fassung, gleicher Schlüssel, anderer Schlüssel (rot), falsches Passwort (rot). APK 5,9 MB.

**Offen:** nichts auf dem Brett; es folgen der Schlüssel (Fernando), der Test auf einem Telefon, danach der Knopf auf `install.html` und ein Hinweis „neue Version“ in der App
**Nicht geprüft:** der Lauf auf GitHub mit echtem Schlüssel und die APK auf einem Telefon.
