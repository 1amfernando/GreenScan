const fs = require('fs'), acorn = require('/opt/node-tools/node_modules/acorn'), h = fs.readFileSync(process.argv[2], 'utf8'); let n = 0, m; const re = /<script(?![^>]*\bsrc=)([^>]*)>([\s\S]*?)<\/script>/g;
while ((m = re.exec(h))) { if (/type=["']?(?:application|importmap|module)/.test(m[1]) && !/javascript/.test(m[1])) continue; try { acorn.parse(m[2], { ecmaVersion: 2023, sourceType: 'script' }); n++; } catch (e) { console.log('FEHLER', e.message, m[2].slice(Math.max(0, e.pos - 120), e.pos + 80)); process.exitCode = 1; } }
console.log('Skripte parsen:', n);
