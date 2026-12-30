#!/bin/bash
# einrichten.sh <zielordner> <checkout von GreenScan> [ordner node_modules] — holt die Stände aus pakete.bundle und stellt die Werkstatt auf.
#   zielordner     ein neuer, leerer Ordner; dort liegen danach die Skripte und je Stand ein Arbeitsbaum
#   checkout       ein Klon von 1amfernando/GreenScan; er bekommt die Zweige hf/… (nur lokal, gepusht wird nichts)
#   node_modules   Vorgabe: <checkout>/scripts/node_modules (nach `npm ci` in scripts/)
#   ABSPANN="…"    die letzten Zeilen jeder Commit-Nachricht (Co-Authored-By, Claude-Session) der neuen Sitzung
#   BAEUME="…"     nur diese Arbeitsbäume anlegen (Vorgabe: alle; `BAEUME=` legt keinen an)
set -e
[ -n "$2" ] || { sed -n '2,7p' "$0"; exit 1; }
HIER=$(cd "$(dirname "$0")" && pwd); mkdir -p "$1"; Z=$(cd "$1" && pwd); R=$(git -C "$2" rev-parse --show-toplevel); NM=${3:-$R/scripts/node_modules}
[ -z "$(ls -A "$Z")" ] || { echo "Der Zielordner ist nicht leer: $Z"; exit 1; }

echo "1 · Stände holen"
BASIS=ed6f84103d4a0fa3f1a6f1476d4998e7b686a500; ALT=f71ef62e14b8fa61ca8a790fd5ee169f90e466f0   # main v33.172 · der Stand, gegen den _bump.js die Nummern prüft
for c in $BASIS:hf-basis $ALT:hf-vorher; do
  git -C "$R" cat-file -e "${c%%:*}^{commit}" 2>/dev/null || { echo "   ${c%%:*} fehlt im Klon, wird geholt"; git -C "$R" fetch -q --depth=1 origin "${c%%:*}"; }
  git -C "$R" update-ref "refs/${c##*:}" "${c%%:*}"     # hält den Stand fest, auch in einem flachen Klon
done
git -C "$R" fetch -q "$HIER/../pakete.bundle" '+refs/heads/hf/*:refs/heads/hf/*'
git -C "$R" for-each-ref --format='   %(refname:short)  %(objectname:short)' refs/heads/hf

echo "2 · Skripte"
cp -r "$HIER"/. "$Z"/; rm -f "$Z/einrichten.sh"
grep -rlI '@@WERKSTATT@@' "$Z" | while read -r f; do sed -i "s#@@WERKSTATT@@#$Z#g" "$f"; done
printf '%s' "${ABSPANN:-Co-Authored-By: Claude <noreply@anthropic.com>}" > "$Z/abspann.txt"
mkdir -p "$Z"/{gp,m4,rn/scripts,kzr/slots,kz3/g,kz3/w,kz3/z,kz3m,sn/g,sn/l}; ln -sfn "$R" "$Z/repo"; ln -sfn kz3k "$Z/kz3g"
if [ -d "$NM" ]; then ln -sfn "$NM" "$Z/rn/scripts/node_modules"; else echo "   Achtung: $NM gibt es nicht. Ohne Playwright laufen keine Prüfstände (npm ci in scripts/)."; fi

echo "3 · Arbeitsbäume und Grundstände"
baum() { # name stand
  case " ${BAEUME-alle} " in *" alle "*|*" $1 "*) ;; *) return 0 ;; esac
  git -C "$R" worktree add -q -B "werk/$1" "$Z/$1" "$2"; [ -d "$NM" ] && ln -sfn "$NM" "$Z/$1/scripts/node_modules"; echo "   $1 = $2"; }
baum dzfw 00811357d6634e003960b57b6acb8cffa4cd901f   # PR #487, der Stand unter allen Paketen
baum q1n hf/quiz-1; baum kz3k hf/kartei; baum sng hf/sorte; baum at3 hf/infokarte-atelier; baum jn5 hf/januar-8-quiz-2
baum jw_ob hf/januar-2-offline-schild; baum jw_su hf/januar-4-suche-alltag; baum jw_bz hf/januar-5-suche-bekanntes; baum jw_bd hf/januar-6-baender
for x in "kartei kz3k hf/kartei" "sorte sng hf/sorte" "atelier at3 hf/infokarte-atelier"; do set -- $x; [ -d "$Z/$2" ] && bash "$Z/umstellen.sh" $1 $3 | sed 's/^/   /'; done
echo "FERTIG · Werkstatt in $Z"
