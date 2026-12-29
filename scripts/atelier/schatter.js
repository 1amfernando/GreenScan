// schatter.js — liest einen Bildpunkt-Schatter, wie ihn der Kern an die Grafik gibt, und sagt, ob nach einem `discard` noch eine Textur oder eine Ableitung kommt (atelier_check AT71).
// Warum: Wie grob eine Textur zu lesen ist, rechnet die Grafik aus den Nachbarpunkten. Ein weggeworfener Punkt rechnet nicht mehr mit, der Wert ist dann undefiniert, und die Kante flackert — je nach Chip und Treiber.
// Ein neuerer Browser zeigt es hier nicht mehr, darum prüft der Fall die Regel und nicht nur das Bild.
'use strict';
const LIEST = 'texture2D|texture|textureCube|textureProj|dFdx|dFdy|fwidth';

/* Kleiner Vorlauf: #define ohne Argumente, #ifdef, #ifndef, #if, #elif, #else, #endif. Was abgeschaltet ist, zählt nicht */
function vorlauf(t) {
  const def = {}, aus = [], st = [], an = () => st.every(s => s.an);
  const wert = (x) => {
    const y = x.replace(/defined\s*\(\s*(\w+)\s*\)|defined\s+(\w+)/g, (_, a, b) => (a || b) in def ? '1' : '0').replace(/\b[A-Za-z_]\w*\b/g, (n) => { let v = def[n], i = 0; while (v !== undefined && /^[A-Za-z_]\w*$/.test(v) && i++ < 9) v = def[v]; return v === undefined || v === '' ? (n in def ? '1' : '0') : '(' + v + ')'; });
    if (/[^\d\s().!&|<>=+*/-]/.test(y)) throw new Error('#if nicht gelesen: ' + x); return !!Function('return (' + y + ')')();
  };
  for (const z of t.replace(/\/\*[\s\S]*?\*\//g, '').split('\n')) {
    const l = z.replace(/\/\/.*$/, ''), m = l.match(/^\s*#\s*(\w+)\s*(.*)$/); if (!m) { if (an()) aus.push(l); continue; }
    const b = m[1], r = m[2].trim(), oben = st[st.length - 1];
    if (b === 'define') { const d = r.match(/^(\w+)(\([^)]*\))?\s*(.*)$/); if (an() && d && !d[2]) def[d[1]] = d[3].trim(); } else if (b === 'undef') { if (an()) delete def[r]; }
    else if (b === 'ifdef' || b === 'ifndef') { const w = (r in def) === (b === 'ifdef'); st.push({ an: w, hatte: w }); } else if (b === 'if') { const w = an() && wert(r); st.push({ an: w, hatte: w }); }
    else if (b === 'elif') { oben.an = !oben.hatte && st.slice(0, -1).every(s => s.an) && wert(r); oben.hatte = oben.hatte || oben.an; } else if (b === 'else') { oben.an = !oben.hatte; oben.hatte = true; } else if (b === 'endif') st.pop();
  }
  return aus.join('\n');
}
/* Gibt zurück, was in main nach dem ersten `discard` noch liest, auch über eine Hilfsfunktion */
function nachDiscard(quelle) {
  const t = vorlauf(quelle), fn = {}, liest = new RegExp('\\b(' + LIEST + ')\\s*\\(');
  for (const m of t.matchAll(/\b(?:void|float|int|bool|vec[234]|mat[234]|[A-Z]\w+)\s+(\w+)\s*\([^;{}]*\)\s*\{/g)) { let i = m.index + m[0].length, tief = 1; const a = i; for (; i < t.length && tief; i++) tief += t[i] === '{' ? 1 : t[i] === '}' ? -1 : 0; fn[m[1]] = t.slice(a, i - 1); }
  if (!fn.main) throw new Error('kein main gefunden');
  const ueber = new Set(); for (let neu = true; neu;) { neu = false; for (const k in fn) if (k !== 'main' && !ueber.has(k) && (liest.test(fn[k]) || [...ueber].some(x => new RegExp('\\b' + x + '\\s*\\(').test(fn[k])))) { ueber.add(k); neu = true; } }
  const d = fn.main.search(/\bdiscard\b/); if (d < 0) return []; const re = new RegExp('\\b(' + LIEST + [...ueber].map(x => '|' + x).join('') + ')\\s*\\(', 'g');
  return [...fn.main.slice(d).matchAll(re)].map(m => m[1]);
}
/* In der Seite, vor dem Kern: merkt sich jeden Bildpunkt-Schatter */
const MITHOEREN = () => { window.__schatter = []; for (const P of [window.WebGL2RenderingContext, window.WebGLRenderingContext].filter(Boolean).map(x => x.prototype)) { const neu = P.createShader, setze = P.shaderSource; P.createShader = function (art) { const s = neu.call(this, art); if (s) s.__art = art; return s; }; P.shaderSource = function (s, q) { if (s && s.__art === this.FRAGMENT_SHADER) window.__schatter.push(q); return setze.call(this, s, q); }; } };
module.exports = { nachDiscard, MITHOEREN };
