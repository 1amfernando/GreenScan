# sm_commit.sh <alt> <neu> <basis> <gegenproben> <worktree> — baut v33.<neu> (Fenster passen auf schmale Telefone) auf <basis> als drei Commits
set -e
S=@@WERKSTATT@@; A=$1; N=$2; B=$3; GP=$4; W=$5; cd $W; ST=docs/status/2026-12-25-schmale-telefone.md
ENDE=$'\n\n'"$(cat @@WERKSTATT@@/abspann.txt)"
git checkout -q -- . ; rm -f $ST; git reset -q --hard $B
PL=NEUW; . $S/jan_ers.sh
python3 $S/sm_patch.py $W >/dev/null; python3 $S/sm_fall.py $W >/dev/null; ers
git add index.html scripts/touch_check.js
git commit -q -m "Schmale Telefone: Felder und Titel sind in jedem Fenster ganz zu sehen

Im Ernte-Tracker ragte das Feld „Käufer“ auf jedem Telefon hinaus. Bei 320 px fehlte beim Eingrenzen ohne Netz ein Teil von „Gruppe“ und „Höhe“, in „Meine Sammlungen“
der Knopf „Anlegen“, und lange Titel lagen unter der Schliess-Taste.

- Felder dürfen schmaler werden als ihr Inhalt, lange Wörter brechen um, ein gemeinsamer Abstand für Titel neben der Schliess-Taste. Kein Ablauf geändert.
- \`touch_check\` hielt jedes Fenster für eine gewollte Seitwärts-Leiste, weil \`overflow-y:auto\` auch die Waagrechte zu \`auto\` macht. Jetzt sieht er hinein, öffnet 61
  statt 42 Fenster je Breite, auch das Artenblatt, und prüft auch Text: vorher 36 Stellen, jetzt keine; $GP Gegenproben rot.$ENDE"
python3 $S/texte_sm.py $W "$GP" >/dev/null; ers; mv $ST $S/status_sm.md
python3 $S/nummer_sm.py $W $A $N; node scripts/_bump.js --von v33.$N --nach v33.$N --basis ${BB:-$B} > $S/bump.txt 2>&1 || { cat $S/bump.txt; exit 1; }; tail -2 $S/bump.txt; python3 $S/frontend_zeile.py $W v33.$N
git add index.html sw.js STATUS.md data/releases.v1.js docs/CLAUDE-TAGEBUCH.md docs/HAUPTFUNKTIONEN.md docs/memory/04-pruefstaende.md docs/memory/05-fallen.md
git commit -q -m "v33.$N: Fenster passen jetzt auch auf schmale Telefone

- Felder und Titel sind in den Fenstern nicht mehr abgeschnitten.

Dokumente, Nummern, Release-Eintrag und Archiv; der Code steht im Commit davor.$ENDE"
ST=$(echo $ST | sed "s/2026-12-2[0-9]/$ISO/"); cp $S/status_sm.md $ST; git add $ST
git commit -q -m "[CF-Pages-Skip] Status: v33.$N, Fenster passen auf schmale Telefone$ENDE"
git log --format='%h %s' -4; git status --short; git grep -n "v33.NEU\|⟨" -- index.html docs/status scripts/touch_check.js docs/memory docs/HAUPTFUNKTIONEN.md | head -3; git rev-parse HEAD HEAD^{tree}
