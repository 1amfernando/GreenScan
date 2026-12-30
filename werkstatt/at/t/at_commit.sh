# at_commit.sh <alt> <neu> <basis> <gegenproben> <worktree> — baut v33.<neu> (von der Infokarte ins Atelier) auf <basis> als drei Commits
set -e
S=@@WERKSTATT@@; A=$1; N=$2; B=$3; GP=$4; W=$5; cd $W; ST=docs/status/2026-12-30-infokarte-atelier.md
ENDE=$'\n\n'"$(cat @@WERKSTATT@@/abspann.txt)"
git symbolic-ref -q HEAD >/dev/null || { echo "kein benannter Zweig"; exit 1; }
git checkout -q -- . ; rm -f $ST assets/atelier/1/karte-blatt.webp; git reset -q --hard $B
PL=NEUA; . $S/jan_ers.sh
python3 $S/at/at_patch.py $W >/dev/null; python3 $S/at/at_fall.py $W >/dev/null; ers
git add index.html assets/atelier/1/karte-blatt.webp scripts/atelier/app_faelle.js scripts/atelier_check.js scripts/robust_check.js
git commit -q -m "Infokarte: ein Knopf führt ins Atelier, wo der Bauplan der Gattung passt

- Pilze mit Hut öffnen den Pilz (Lamellen, Röhren, Leisten oder Stacheln wie bei der Gattung), Bäume den Baum (eigene Gattung, sonst Buche oder Fichte), Kräuter und Sträucher das Blatt von innen.
- Kein Knopf bei Trüffel, Morchel, Kaktus, Fetthenne, Moos, Flechte, Alge, Tier und unbekannter Gattung. Der Knopf steht unter allen Warnungen und nennt, was gezeigt wird.
- \`gsAtelierOeffnen\` nimmt Startwerte an. Von der Karte aus ist das Blatt der Anfang: Zurück-Taste, Pfeil und Escape führen zur Karte (\`eltern\` der Ansicht ruht so lange). Ist die Karte zu, bis die Ansicht geladen ist, geht nichts mehr auf.
- Ohne Empfang bleibt am Knopf und an den zwei Kacheln im Gartenwissen der dunkle Grund statt des Zeichens für ein kaputtes Bild.
- Neues Kartenbild \`karte-blatt.webp\` aus der eigenen Ansicht; keine bestehende Datei des Ateliers ist geändert. AT80 bis AT84, $GP Gegenproben rot.$ENDE"
python3 $S/at/t/texte_at.py $W "$GP" >/dev/null; ers; mv $ST $S/at/t/status_at.md
python3 $S/at/t/nummer_at.py $W $A $N; node scripts/_bump.js --von v33.$N --nach v33.$N --basis ${BB:-$B} > $S/at/t/bump.txt 2>&1 || { cat $S/at/t/bump.txt; exit 1; }; tail -2 $S/at/t/bump.txt; python3 $S/frontend_zeile.py $W v33.$N
git add index.html sw.js STATUS.md data/releases.v1.js docs/ATELIER.md docs/CLAUDE-TAGEBUCH.md docs/HAUPTFUNKTIONEN.md docs/memory/04-pruefstaende.md docs/memory/05-fallen.md
git commit -q -m "v33.$N: Von der Karte ins Innere

- Auf der Infokarte vieler Arten führt ein Knopf in die 3D-Ansicht: in einen Pilz, einen Baum oder ein Blatt. Zurück geht es zur selben Karte.

Dokumente, Nummern, Release-Eintrag und Archiv; der Code steht im Commit davor.$ENDE"
ST=$(echo $ST | sed "s/2026-12-30/$ISO/"); cp $S/at/t/status_at.md $ST; git add $ST
git commit -q -m "[CF-Pages-Skip] Status: v33.$N, von der Infokarte ins Atelier$ENDE"
git log --format='%h %s' -4; git status --short; git grep -n "v33.NEU\|⟨" -- index.html docs/status scripts/atelier scripts/atelier_check.js docs/memory docs/ATELIER.md docs/HAUPTFUNKTIONEN.md docs/CLAUDE-TAGEBUCH.md | head -3; git rev-parse HEAD HEAD^{tree}
