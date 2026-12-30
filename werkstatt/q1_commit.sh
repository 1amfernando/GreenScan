# q1_commit.sh <alt> <neu> <basis> <gegenproben> <worktree> — baut v33.<neu> (Quiz Paket 1: „essbar?“ und „giftig?“ aus einer Rechnung) auf <basis> als drei Commits
set -e
S=@@WERKSTATT@@; A=$1; N=$2; B=$3; GP=$4; W=$5; cd $W; ST=docs/status/2026-12-25-quiz-essbar-giftig.md
ENDE=$'\n\n'"$(cat @@WERKSTATT@@/abspann.txt)"
git symbolic-ref -q HEAD >/dev/null || { echo "kein benannter Zweig"; exit 1; }
git checkout -q -- . ; rm -f $ST; git reset -q --hard $B
PL=NEUP; . $S/jan_ers.sh
python3 $S/q1_patch.py $W >/dev/null; python3 $S/q1_fall.py $W >/dev/null; ers
git add index.html scripts/quiz_check.js scripts/scan_check.js
git commit -q -m "Quiz: „essbar?“ und „giftig?“ kommen aus einer Rechnung

Das Schnell-Quiz der Startseite und die Ersatzfrage des Tagesquiz werteten „Nur gekocht“ bei jedem Speisepilz als falsch und „Essbar“ als richtig, auch bei Arten mit Warnung.

- \`_gsQuizFrage(sp, typ)\` sagt, was bei dieser Art richtig ist und welche drei Antworten sicher falsch sind. Ist nichts sicher, fragt das Quiz etwas anderes.
- Speisepilze: „Nur gut durchgegart, nach Pilzkontrolle“. „Essbar“ ohne Zusatz nur bei Stufe 0, ohne Warnung und ohne gefährlichen Doppelgänger.
- Kein Wort ist leiser als vorher; Stufe 5 heisst neu „Tödlich giftig“. Jede giftige Art wird weiter gefragt.
- Berührt: \`dqBuildQuestion\`, \`initQuiz\`, je eine Zeile in \`gsBattleBuildQuestions\` und \`_gsTrainingRender\` (beide fragen wie bisher nicht nach Gift und Essbarkeit).
- „Üben“ legt keine Karte mehr an, die es nie zeigt, und zählt nur, was jemand beantwortet hat. Alte Karten zu ungeprüften Arten ruhen.
- Gelesen werden alle Einträge der Art, ohne die eigenen Arten dieses Geräts: Die Frage des Tages ist überall dieselbe. \`_gsGiftNennt\` kennt dafür einen zweiten Wert.
- \`>>>\` statt \`>>\`: Ab 2028 wäre die Ersatzfrage an vielen Tagen leer geblieben.
- \`quiz_check\`: sechs neue Fälle, einer angepasst. $GP Gegenproben rot.$ENDE"
python3 $S/texte_q1.py $W "$GP" >/dev/null; ers; mv $ST $S/status_q1.md
python3 $S/nummer_q1.py $W $A $N; node scripts/_bump.js --von v33.$N --nach v33.$N --basis ${BB:-$B} > $S/bump.txt 2>&1 || { cat $S/bump.txt; exit 1; }; tail -2 $S/bump.txt; python3 $S/frontend_zeile.py $W v33.$N
git add index.html sw.js STATUS.md data/releases.v1.js docs/CLAUDE-TAGEBUCH.md docs/HAUPTFUNKTIONEN.md docs/memory/03-daten-eigner.md docs/memory/04-pruefstaende.md docs/memory/05-fallen.md
git commit -q -m "v33.$N: Quiz – vorsichtiger bei „essbar?“ und „giftig?“

- Speisepilze: Richtig ist jetzt „Nur gut durchgegart, nach Pilzkontrolle“.
- Tödlich giftige Arten heissen auch im Quiz so. Ist eine Frage nicht eindeutig, stellt das Quiz eine andere.

Dokumente, Nummern, Release-Eintrag und Archiv; der Code steht im Commit davor.$ENDE"
ST=$(echo $ST | sed "s/2026-12-2[0-9]/$ISO/"); cp $S/status_q1.md $ST; git add $ST
git commit -q -m "[CF-Pages-Skip] Status: v33.$N, Quiz – „essbar?“ und „giftig?“ aus einer Rechnung$ENDE"
git log --format='%h %s' -4; git status --short; git grep -n "v33.NEU\|⟨" -- index.html docs/status scripts/quiz_check.js docs/memory docs/HAUPTFUNKTIONEN.md docs/CLAUDE-TAGEBUCH.md | head -3; git rev-parse HEAD HEAD^{tree}
