# Tauhain · Quellcode (Arbeitsstand Jahr 1)

Abgeleitet aus `../paket/quellcode` (unverändert als Referenz). Node 22 oder 24.

    npm ci && npm test && npm run build      # dist/index.html
    node tests/durchgang.cjs [bilderordner]  # Browser-Durchgang (Playwright global)
    node werkzeug/arten.mjs                  # Wiesenarten neu aus data/plants.v1.js

    node werkzeug/ausliefern.mjs             # dist/ nach ../../../assets/tauhain/<n>/
    node tests/einbau.cjs                    # Menü, offline, Rückweg, Abmelden in der App

Spielbar ohne Bau: `../../../assets/tauhain/1/index.html`.
