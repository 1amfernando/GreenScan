# bz_commit.sh <alt> <neu> <basis> <gegenproben> <worktree> — baut v33.<neu> (Suche 14: Bekanntes zuerst) auf <basis> als drei Commits; geht mit und ohne „Suche 13b“ davor
set -e
S=@@WERKSTATT@@; A=$1; N=$2; B=$3; GP=$4; W=$5; cd $W; ST=docs/status/2026-12-24-suche-bekanntes.md
ENDE=$'\n\n'"$(cat @@WERKSTATT@@/abspann.txt)"
git checkout -q -- . ; rm -f $ST; git reset -q --hard $B
PL=NEUB; . $S/jan_ers.sh
python3 $S/bz_patch.py $W >/dev/null; python3 $S/bz_fall.py $W >/dev/null; ers
git add index.html scripts/scan_check.js
git commit -q -m "Suche: Bekanntes zuerst, und nie eine essbare Art vor einer giftigen, die besser passt

„enz“ zeigte fünfmal „Enzian“ aus einer alten Flora und keinen, über den die App etwas weiss. 1'383 Einträge sind ungeprüft, viele heissen nur wie ihre Gattung, und bei
gleicher Nähe zum Getippten gewann der kürzere Name.

- \`_gsSucheRangzahl\`: geprüft vor ungeprüft; drei und mehr gleichnamige ungeprüfte sind eine Gattung und stehen weiter hinten; ein Wort, das im Namen so beginnt, zählt mehr als
  dieselben Buchstaben mitten im Wort; die von Hand gewählten ersten Listen (\`GS_SUCHE_STAMM\`) zählen, als wäre ihr Name zehn Buchstaben kürzer. Selbst bestimmte Arten bekommen
  keinen Abzug.
- \`_gsSucheGiftVorn\`: Was nach der Nähe vor einer essbaren Art stand und giftig ist, bleibt vor ihr. 9'590 Eingaben, null Paare vertauscht.
- Dieselben Treffer und dieselben Zahlen wie vorher, nur die Reihenfolge ändert sich.
- Unter den ersten drei steht die gemeinte Art bei 418 statt 392 von 457 (Alltagswörter) und 723 statt 637 von 994 Eingaben (in der Schweiz häufig gemeldete Arten).
- \`scan_check\` SU18 neu, SU8 und SU16 kennen die neue Ordnung; $GP Gegenproben rot.$ENDE"
python3 $S/texte_bz.py $W "$GP" >/dev/null; ers; mv $ST $S/status_bz.md
python3 $S/nummer_bz.py $W $A $N; node scripts/_bump.js --von v33.$N --nach v33.$N --basis ${BB:-$B} > $S/bump.txt 2>&1 || { cat $S/bump.txt; exit 1; }; tail -2 $S/bump.txt; python3 $S/frontend_zeile.py $W v33.$N
git add index.html sw.js STATUS.md data/releases.v1.js docs/CLAUDE-TAGEBUCH.md docs/HAUPTFUNKTIONEN.md docs/memory/03-daten-eigner.md docs/memory/04-pruefstaende.md docs/memory/05-fallen.md
git commit -q -m "v33.$N: Die Suche zeigt zuerst, was die App kennt

- Nach „enz“, „kami“ oder „veil“ stehen zuerst Arten, zu denen es etwas nachzulesen gibt.
- Giftige Arten rücken dabei nie hinter essbare, die schlechter passen.

Dokumente, Nummern, Release-Eintrag und Archiv; der Code steht im Commit davor.$ENDE"
ST=$(echo $ST | sed "s/2026-12-2[0-9]/$ISO/"); cp $S/status_bz.md $ST; git add $ST
git commit -q -m "[CF-Pages-Skip] Status: v33.$N, die Suche zeigt zuerst, was die App kennt$ENDE"
git log --format='%h %s' -4; git status --short; git grep -n "v33.NEU\|⟨" -- index.html docs/status scripts/scan_check.js docs/memory docs/HAUPTFUNKTIONEN.md | head -3; git rev-parse HEAD HEAD^{tree}
