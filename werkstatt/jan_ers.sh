# jan_ers.sh — eingebunden von den *_commit.sh der Januar-Pakete (PL = Platzhalter der Version): ersetzt Version und Datum in den NEUEN Zeilen
: "${DATUM:?DATUM fehlt, z. B. DATUM=05.01.2027}"; export DATUM; ISO=$(echo "$DATUM" | awk -F. '{print $3"-"$2"-"$1}')
ers() {
  grep -rl "v33.$PL" index.html scripts/*.js docs 2>/dev/null | xargs -r sed -i "s/v33\.$PL/v33.$N/g"
  grep -rlE "(\*\*2[0-9]\.12\.2026 \(v33\.$N\)\*\*|^### 2026-12-2[0-9] - v33\.$N:)" docs 2>/dev/null | xargs -r sed -i -E "s/\*\*2[0-9]\.12\.2026 \(v33\.$N\)\*\*/**$DATUM (v33.$N)**/g; s/^### 2026-12-2[0-9] - v33\.$N:/### $ISO - v33.$N:/"
  return 0
}
