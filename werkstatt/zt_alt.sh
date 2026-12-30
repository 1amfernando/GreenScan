# zt_alt.sh <worktree> <html> <ausgabe> — der neue a11y_check gegen eine andere Seite im selben Baum
cd $1; T=scripts/_a11y_$(basename $2 .html).js; sed "s#path.resolve(__dirname, '..', 'index.html')#path.resolve(__dirname, '..', '$(basename $2)')#" scripts/a11y_check.js > $T; grep -c "$(basename $2)" $T; node $T > $3 2>&1; echo "EXIT $?" >> $3; rm -f $T
