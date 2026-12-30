# q2_commit.sh <alt> <neu> <basis mit Paket 1> <gegenproben> <worktree> — baut v33.<neu> (Quiz-Paket 2: eine Frage, eine richtige Antwort) als drei Commits
set -e
S=@@WERKSTATT@@; A=$1; N=$2; B=$3; GP=$4; W=$5; cd $W; ST=docs/status/2026-12-25-quiz-eine-antwort.md
ENDE=$'\n\n'"$(cat @@WERKSTATT@@/abspann.txt)"
git symbolic-ref -q HEAD >/dev/null || { echo "kein benannter Zweig"; exit 1; }
git checkout -q -- . ; rm -f $ST; git reset -q --hard $B
PL=NEUQ; . $S/jan_ers.sh
python3 $S/q2_patch.py $W >/dev/null; python3 $S/q2_fall.py $W >/dev/null; ers; sed -i "s/v33\.ALTQ/v33.$A/g" index.html scripts/quiz_check.js scripts/scan_check.js
git add index.html scripts/quiz_check.js scripts/scan_check.js scripts/sync_check.js
git commit -q -m "Quiz: eine Frage hat eine richtige Antwort, und die Karte der Startseite einen Schreiber

Bei 1'635 von 3'186 Arten galt eine zutreffende Jahreszeit als falsch, bei 1'964 ein zutreffender Standort. Auf der Startseite füllten zwei Funktionen dieselbe Karte.

- \`_gsQuizFrage\` sagt jetzt für jeden Fragetyp, was richtig und was bei dieser Art sicher falsch ist. „Essbar?“ und „giftig?“ bleiben, wie sie seit Paket 1 sind.
- „Üben“ und Battle fragen auch nach Giftigkeit und Essbarkeit. „Üben“ bucht nur, was jemand gesehen hat.
- Das alte Schnell-Quiz und sein Fenster ohne Zugang sind weg; die Tagesfrage steht vom ersten Bild an. Richtige Tagesantworten zählen im Profil.
- \`quiz_check\`: fünf neue Fälle, vier angepasst; \`scan_check\` E4 misst die Ersatzfrage. $GP Gegenproben rot.$ENDE"
python3 $S/q2p/texte_q2.py $W "$GP" >/dev/null; ers; mv $ST $S/status_q2.md
python3 $S/q2p/nummer_q2.py $W $A $N; node scripts/_bump.js --von v33.$N --nach v33.$N --basis ${BB:-$B} > $S/bump.txt 2>&1 || { cat $S/bump.txt; exit 1; }; tail -2 $S/bump.txt; python3 $S/frontend_zeile.py $W v33.$N
git add index.html sw.js STATUS.md data/releases.v1.js docs/CLAUDE-TAGEBUCH.md docs/HAUPTFUNKTIONEN.md docs/memory/03-daten-eigner.md docs/memory/04-pruefstaende.md docs/memory/05-fallen.md
git commit -q -m "v33.$N: Quiz – eine Frage, eine richtige Antwort

- Eine Antwort, die auch stimmt, gilt nicht mehr als falsch; die Tagesfrage steht sofort da; richtige Antworten zählen im Profil.

Dokumente, Nummern, Release-Eintrag und Archiv; der Code steht im Commit davor.$ENDE"
ST=$(echo $ST | sed "s/2026-12-2[0-9]/$ISO/"); cp $S/status_q2.md $ST; git add $ST
git commit -q -m "[CF-Pages-Skip] Status: v33.$N, Quiz – eine Frage, eine richtige Antwort$ENDE"
git log --format='%h %s' -4; git status --short; git grep -n "v33.NEU\|v33.ALT\|⟨" -- index.html docs/status scripts/quiz_check.js scripts/scan_check.js docs/memory docs/HAUPTFUNKTIONEN.md | head -3; git rev-parse HEAD HEAD^{tree}
