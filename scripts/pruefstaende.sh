#!/usr/bin/env bash
# pruefstaende.sh — alle Pruefstaende nacheinander, ein Bericht, ein Exit-Code.
#
#   bash scripts/pruefstaende.sh            # alles
#   bash scripts/pruefstaende.sh schnell    # ohne die vier langsamen (contrast, einstellungen, offline, sensor)
#   GS_TEIL=1/3 bash scripts/pruefstaende.sh  # nur Teil 1 von 3 (so faehrt die CI, drei Jobs gleichzeitig)
#   GS_NUR_LISTE=1 …                          # faehrt nichts, nennt nur die Namen (robust_check „CI-Teile“)
#
# Playwright: $GS_PW (Pfad zum playwright-Modul) — in CI scripts/node_modules/playwright,
# in der Claude-Cloud /opt/node22/lib/node_modules/playwright (Vorgabe in den Pruefstaenden).
# Android (apk_check): aapt/apksigner/zipalign/dalvik-exchange + android.jar (Ubuntu-Archiv, NICHT dl.google.com).
# ESLint (statik_check, nur als Parser): $GS_ESLINT, sonst scripts/node_modules/eslint (CI), sonst /opt/node22/lib/node_modules/eslint.
# Postgres (quiz_check, schluessel_check, nutzung_check, backup_check, quiz_gen_check, naht_check, admin_check, stripe_check):
# $GS_PG_URL, sonst 127.0.0.1:54329 (scripts/_pg_local.sh). Ohne Postgres melden sie „nicht pruefbar" (Exit 2) — hier
# gilt das als Warnung, nicht als rot. (Bis v33.59 stand hier „diese beiden" und fuenf Namen; es sind acht.)
set -u
cd "$(dirname "$0")/.."
ROT=0; WARN=0; N=0
# In welchem CI-Teil laeuft ein Pruefstand? Gemessen am 22.12.2026 (#404, #410), Sekunden: sicherheit 1030 ·
# sensor 650 · contrast 470 · austausch 356 · scan 318 · sync 174 · offline 163 · apk 126 · quiz 112 · robust 93 —
# je Teil rund 22 min. Wer hier nicht steht, laeuft in Teil 3: ein neuer Pruefstand ist damit immer dabei.
# quiz und quizgen bleiben im selben Teil (Reihenfolge wie bisher). atelier laeuft in Teil 2: der war am 25.12.2026 mit 23 min der kuerzeste (Teil 1 ohne atelier 27, Teil 3 40).
teil_von() {
  case "$1" in
    sicherheit|quiz|quizgen|robust|rls|kamera) echo 1 ;;
    sensor|contrast|apk|atelier) echo 2 ;;
    *) echo 3 ;;
  esac
}
TEIL=${GS_TEIL:-}
case "$TEIL" in ''|1/3|2/3|3/3) ;; *) echo "GS_TEIL='$TEIL' gibt es nicht (1/3, 2/3, 3/3)"; exit 1 ;; esac
run() {
  local name="$1"; shift
  if [ -n "$TEIL" ] && [ "$(teil_von "$name")" != "${TEIL%%/*}" ]; then return 0; fi
  if [ -n "${GS_NUR_LISTE:-}" ]; then echo "$name"; return 0; fi
  N=$((N+1))
  echo "##### $name"
  local aus; aus=$(mktemp)
  "$@" > "$aus" 2>&1
  local rc=$?
  tail -${TAILN:-6} "$aus"
  # v33.53: bei Rot auch die ROTE Zeile zeigen, nicht nur das Ende. Sonst
  # meldet CI „rot: 1" und niemand sieht, welcher Fall — die Zeile stand
  # irgendwo weiter oben, und hier liefen nur die letzten sechs durch.
  if [ "$rc" != 0 ] && [ "$rc" != 2 ]; then
    awk '/^[[:space:]]*(!!|✗|FAIL)/ || (/^[[:space:]]*ROT[[:space:]]/ && !/:[[:space:]]+0$/) { print; if ((getline z) > 0) print z }' "$aus" | head -40 | sed 's/^/  | /'
  fi
  rm -f "$aus"
  if [ "$rc" = 2 ]; then WARN=$((WARN+1)); echo "EXIT=2 (nicht pruefbar)"; elif [ "$rc" != 0 ]; then ROT=$((ROT+1)); echo "EXIT=$rc  <<< ROT"; else echo "EXIT=0"; fi
}
SCHNELL=${1:-}
# v33.72: statik_check zuerst — er LIEST die App als Programm (14 s) und meldet
# einen Syntaxfehler, eine doppelte Funktion oder einen Namen, den es nicht gibt,
# bevor 39 andere eine halbe Stunde lang eine kaputte Seite vermessen.
# Ohne ESLint: „nicht pruefbar" (Exit 2), nie gruen.
TAILN=12 run statik     node scripts/statik_check.js
TAILN=10 run render       node scripts/render_check.js
run wiring       node scripts/wiring_check.js
run a11y         node scripts/a11y_check.js
run touch        node scripts/touch_check.js
run i18n         node scripts/i18n_check.js
run versprechen  node scripts/versprechen_check.js
run storage      node scripts/storage_check.js
run speicher     node scripts/speicher_check.js
run backend      node scripts/backend_check.js
run save         node scripts/save_check.js
run sync         node scripts/sync_check.js
run data         node scripts/data_check.js
# v32.94: `perf_check` lief hier NICHT mit — die Kopfzeile sagte „alles",
# gefahren wurden 30 von 31. Wer das las, hielt die Startzeit fuer abgedeckt.
# Er kostet 27 s und endet IMMER mit 0 (er misst und urteilt nicht), kann den
# Lauf also nicht rot faerben. Die Zahlen schwanken zwischen Laeufen — deshalb
# ist er ein BERICHT, kein Tor; genau so gehoert er hierher.
TAILN=8 run perf  node scripts/perf_check.js
run field        python3 scripts/field_check.py
run planer       node scripts/planer_check.js
# Touren: stimmt die aufgezeichnete Strecke Meter fuer Meter (Auto, Fuss, Tunnel, Ausreisser)?
run gps          node scripts/gps_check.js
run scan         node scripts/scan_check.js
# v33.58: zeigt ein Rezept auf die gemeinte Art und nie auf eine giftige? (reines Node, keine Seite)
run rezept       node scripts/rezept_link_check.js
run artfotos     node scripts/artfotos_check.js      # ist jedes Artenfoto belegt, und zeigt die App genau das Belegte? (docs/ARTENFOTOS-V1.md)
TAILN=16 run atelier   node scripts/atelier_check.js   # Playwright mit WebGL in Software: jede Ansicht des Ateliers wird gezeichnet und bedient (seit v33.170)
TAILN=14 run modell3d  node scripts/modell3d_check.js   # Playwright mit WebGL in Software, ueber HTTP (seit v33.129)
# v33.58: antwortet die KI noch, wenn Anthropic ein Modell abschaltet? Rechnung + der ECHTE Handler
# von ai-proxy in Node + Quelltext (kein Modellname in einer Edge-Function). Reines Node.
run modell       node scripts/modell_check.js
run ingest       node scripts/ingest_check.js
run sensor_push  node scripts/sensor_push_check.js
run kalender     node scripts/kalender_check.js
run naht         node scripts/naht_check.js
run loeschung    node scripts/loeschung_check.js
run kamera       node scripts/kamera_check.js
run tour         node scripts/tour_check.js
run escape       node scripts/escape_check.js
run robust       node scripts/robust_check.js
# Schlanke Auslieferung: baut dist/ (scripts/bau.py) und prueft, dass nur die App darin liegt.
run auslieferung node scripts/auslieferung_check.js
run quiz         node scripts/quiz_check.js
run schluessel   node scripts/schluessel_check.js
run nutzung      node scripts/nutzung_check.js
run backup       node scripts/backup_check.js
run quizgen      node scripts/quiz_gen_check.js
run nutzersicht  node scripts/nutzersicht_check.js
run admin        node scripts/admin_check.js
run android      node scripts/android_check.js
# v33.49: baut das Android-Paket wirklich (~40 s) und sieht darin nach.
# Ohne die Android-Werkzeuge: „nicht pruefbar" (Exit 2), nie gruen.
run apk          node scripts/apk_check.js
run risiko       node scripts/risiko_check.js
# v33.72: datum_check laeuft in Europe/Zurich mit gestellter Uhr (01:30 nachts) —
# alle anderen laufen in der Zeitzone der Maschine (hier und in CI: UTC), wo
# „lokaler Tag" und „UTC-Tag" dasselbe sind.
TAILN=10 run datum      node scripts/datum_check.js
# v33.59: drei Pruefstaende aus der Sicherheitspruefung vom 10.11.2026. Jeder laedt seine
# Faelle aus einem eigenen Verzeichnis (Dateien mit `_` am Anfang sind Helfer, keine Faelle).
#   sicherheit — kommt Fremdes als Text an? (Playwright, scripts/sicherheit/)
#   edge       — was rechnen die Edge-Functions? (Node, ohne Deno; scripts/edge/)
#   rls        — haelt die Datenbank, was die App ihr glaubt? (lokales Postgres, scripts/rls/;
#                ohne Postgres „nicht pruefbar", Exit 2 — nie gruen)
run sicherheit   node scripts/sicherheit_check.js
run edge         node scripts/edge_check.js
# v33.63 (P-C2): der Zahlungsweg Ende zu Ende — die ECHTEN Handler von stripe-checkout, -portal, -webhook
# gegen eine gestellte Welt (Stripe, supabase-js, Sicht v_user_entitlements), dazu eine SQL-Hälfte im
# lokalen Postgres (ohne es „nicht pruefbar", Exit 2). Aus PR #329, auf zahlung_regeln.mjs umgestellt.
run stripe       node scripts/stripe_check.js
run rls          node scripts/rls_check.js
# Das Brett, an dem sich die KI-Sitzungen austauschen (docs/austausch/README.md):
# stimmt, was eine Sitzung der naechsten hinterlaesst? Braucht nur Node und git.
run austausch    node scripts/austausch_check.js
if [ "$SCHNELL" != "schnell" ]; then
  # v33.60: contrast_check und render_check sind ein TOR (Exit 1 bei einem Fund) — bis v33.59 endeten
  # beide immer mit 0, und „1 Textstelle unter AA" stand in jedem CI-Lauf gruen da.
  TAILN=12 run contrast   node scripts/contrast_check.js
  TAILN=14 run einstellungen node scripts/einstellungen_check.js
  run offline      node scripts/offline_check.js
  run sensor       node scripts/sensor_check.js
  run stimme      node scripts/stimme_check.js
  run stimme_browser node scripts/stimme_browser_check.js
  run stimme_dialog node scripts/stimme_dialog_check.js
fi
[ -n "${GS_NUR_LISTE:-}" ] && exit 0
if [ "$N" = 0 ]; then echo "##### kein einziger Pruefstand gefahren <<< ROT"; exit 1; fi
echo "##### FERTIG${TEIL:+ (Teil $TEIL)} — $N Pruefstaende · rot: $ROT · nicht pruefbar: $WARN"
[ "$ROT" = 0 ]
