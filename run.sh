cd "$(dirname "$0")"
for c in sensor_check robust_check scan_check data_check austausch_check nutzersicht_check; do echo "== $c"; node scripts/$c.js 2>&1 | grep -E '^\s*!!|^\s+→' | cut -c1-300 | head -6; done; echo "== offline"; node scripts/offline_check.js 2>&1 | grep -E "Fragen geprueft|^\s*!!"; echo DONE
