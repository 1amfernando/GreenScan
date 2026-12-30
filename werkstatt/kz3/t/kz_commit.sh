# kz_commit.sh <alt> <neu> <basis> <gegenproben> <worktree> — baut v33.<neu> (Kartei-Zuordnung: Jeder Fund behält seinen Namen) auf <basis> als drei Commits. DATUM=<tt.mm.jjjj>
set -e
S=@@WERKSTATT@@; A=$1; N=$2; B=$3; GP=$4; W=$5; cd $W; ST=docs/status/2026-12-29-fund-behaelt-seinen-namen.md
ENDE=$'\n\n'"$(cat @@WERKSTATT@@/abspann.txt)"
git symbolic-ref -q HEAD >/dev/null || { echo "kein benannter Zweig"; exit 1; }
git checkout -q -- . ; rm -f $ST scripts/_fund_art.js; git reset -q --hard $B
PL=NEUZ; . $S/jan_ers.sh
cat $S/kz3/kopf.py $S/kz3/karte.py $S/kz3/rest.py > $S/kz3/patch.py; python3 -W ignore $S/kz3/patch.py $W >/dev/null; python3 $S/kz3/fall.py $W >/dev/null; ers
git add index.html scripts/scan_check.js scripts/_fund_art.js
git commit -q -m "Scanner: Jeder Fund behält seinen Namen

Kennt die Liste das Binomen eines Funds nicht, nahm die App den Eintrag mit demselben deutschen Namen. Eine Gartenrose stand so als Rosa elliptica in der Kartei, mit deren Bild und Verweis, und wurde nie gelernt.

- \`_gsFundIstArt(sp, lat, name)\` sagt, ob ein Eintrag für den Fund steht: dasselbe Binomen, ein belegter anderer Name oder ein Eintrag für die ganze Gattung. \`_gsFundEintrag\` sagt, welcher es ist.
- \`GS_LAT_UMBENANNT\`: 895 andere lateinische Namen für 652 Arten, aus den Namen echter Fundmeldungen (GBIF Backbone Taxonomy, CC BY 4.0, 29.12.2026). „cf.“, Bindestrich und Schreibweise ändern nichts, „aff.“ ist eine andere Art.
- Führt nur ein anderer Name zum Eintrag und die KI oder der Namensvetter warnt lauter, bleibt der Fund für sich, mit seiner Warnung (\`_gsFundLauter\`).
- Kartei, Verlauf, Ergebniskarte, Scan-Detail, gespeicherte Scan-Ansicht (drei Zeilen), Vergleich, Korrektur, „Zu Garten/Wohnung“ und „Dein Foto zur Art beitragen“ fragen danach.
- Karte, Scan-Fenster und Artenseite warnen gleich laut: eine Rechnung (\`_gsKarteiMarke\`), und was die Karte mehr weiss, steht auf der Seite in einem Kasten (\`_gsKarteiKasten\`).
- Gelernt wird jede Art, die die Liste nicht kennt, auch neben einem Namensvetter; der Lader fragt dieselbe Funktion wie die Karte. Entfernen und Löschen treffen nur die eine.
- Heisst eine gelernte Art wie eine giftige der Liste, warnt jetzt auch ihre Seite, nicht nur die Karte.
- Die KI warnt mit einer Stufe, mit „giftig“ ohne Zahl oder nur als Text: Alles drei zählt (\`_gsFundKi\`). Ein ungeprüfter Eintrag der Liste sagt nichts, über ihm gilt die KI.
- Führt nur ein anderer Name zum Eintrag, reist der Text der KI mit: auf die Seite, ins Fenster und hinter jeden Knopf dort. Er übersteht auch „andere Möglichkeit antippen und zurück“ (\`ki_warnung\` am Verlaufseintrag).
- Eine Form hinter dem Artnamen („var. amara“) hat ihre eigene Karte (\`_gsFundForm\`). Führt die Liste sie nicht, trägt die Karte die Warnung der KI oder „Noch nicht geprüft“ und führt zum Scan.
- Die Warnung hängt weiter am Namen. \`gsMatchScanToDb\`, Prüfwerk und \`_gsArtAnzeige\` sind unverändert.
- \`scan_check\` FA1–FA38 (scripts/_fund_art.js). $GP Gegenproben rot.$ENDE"
python3 $S/kz3/t/texte_kz.py $W "$GP" >/dev/null; ers; mv $ST $S/kz3/t/status_kz.md
python3 $S/kz3/t/nummer_kz.py $W $A $N; node scripts/_bump.js --von v33.$N --nach v33.$N --basis ${BB:-$B} > $S/kz3/t/bump.txt 2>&1 || { cat $S/kz3/t/bump.txt; exit 1; }; tail -2 $S/kz3/t/bump.txt; python3 $S/frontend_zeile.py $W v33.$N
git add index.html sw.js STATUS.md data/releases.v1.js docs/CLAUDE-TAGEBUCH.md docs/HAUPTFUNKTIONEN.md docs/memory/03-daten-eigner.md docs/memory/04-pruefstaende.md docs/memory/05-fallen.md
git commit -q -m "v33.$N: Jeder Fund behält seinen Namen

- Gartenrose, Nelke oder Lavandin stehen in der Kartei unter ihrem eigenen Namen, nicht unter dem einer anderen Art.
- Arten, die die Liste nicht kennt, werden auch gelernt, wenn eine andere gleich heisst. Ein älterer lateinischer Name führt zum Eintrag der Liste.
- Karte, Scan-Fenster und Artenseite warnen gleich laut.
- Bittermandel und Mandel, Zucchini und Zierkürbis haben je ihre eigene Karte.

Dokumente, Nummern, Release-Eintrag und Archiv; der Code steht im Commit davor.$ENDE"
ST=$(echo $ST | sed "s/2026-12-29/$ISO/"); cp $S/kz3/t/status_kz.md $ST; git add $ST
git commit -q -m "[CF-Pages-Skip] Status: v33.$N, jeder Fund behält seinen Namen$ENDE"
git log --format='%h %s' -4; git status --short; git grep -n "v33.NEU\|⟨\|@@" -- index.html docs/status scripts/scan_check.js scripts/_fund_art.js docs/memory docs/HAUPTFUNKTIONEN.md docs/CLAUDE-TAGEBUCH.md | head -3; git rev-parse HEAD HEAD^{tree}
