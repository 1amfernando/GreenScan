// auswert.js [alt.json] [neu.json] — Matrix vorher → nachher, und die Regeln, die gelten müssen
const fs = require('fs'); const D = __dirname; const alt = JSON.parse(fs.readFileSync(process.argv[2] || D + '/m_alt.json')), neu = JSON.parse(fs.readFileSync(process.argv[3] || D + '/m_neu.json')); const A = new Map(alt.map(z => [z.id, z]));
const RANG = (a) => /Nur gut durchgegart/.test(a) ? 1.5 : /Nicht essbar/.test(a) ? 2 : /Ja, essbar|^Essbar/.test(a) ? 0 : /Nicht giftig|Ungiftig/.test(a) ? 0 : /Leicht giftig/.test(a) ? 1 : /Mässig giftig/.test(a) ? 2 : /Tödlich/.test(a) ? 5 : /Stark giftig/.test(a) ? 4 : /Giftig/.test(a) ? 3 : NaN;
const FR = { se: 'Schnell-Quiz „essbar?“', ee: 'Ersatzfrage „essbar?“', sg: 'Schnell-Quiz „giftig?“', eg: 'Ersatzfrage „giftig?“' };
const out = []; let leiser = 0; const lz = [];
for (const k of ['se', 'ee', 'sg', 'eg']) { const t = {}; for (const z of neu) { const v = A.get(z.id)[k], n = z[k]; const key = (v ? v.a : '–') + '  →  ' + (n ? n.a : 'nicht gefragt'); t[key] = (t[key] || 0) + 1; if (v && n && RANG(n.a) < RANG(v.a)) { leiser++; lz.push(FR[k] + ' ' + z.name + ': ' + v.a + ' → ' + n.a); } if ((v && isNaN(RANG(v.a))) || (n && isNaN(RANG(n.a)))) out.push('!! ohne Rang: ' + key); } out.push('\n' + FR[k]); Object.keys(t).sort().forEach(x => out.push('  ' + String(t[x]).padStart(5) + '  ' + x)); }
out.push('\nleiser als vorher: ' + leiser + ' ' + lz.slice(0, 8).join(' | '));
// Regeln mit eigenem Massstab (nicht mit der Rechnung der App)
const R = {}; const reg = (n, z, s) => { (R[n] = R[n] || []).push(z.name + (s ? ' (' + s + ')' : '')); };
const mess = (liste, wer) => { for (const k in R) delete R[k]; for (const z of liste) for (const k of ['se', 'ee', 'sg', 'eg']) { const q = z[k]; if (!q) continue; const ess = k[1] === 'e';
  const roh = /(?:^|[^a-zäöü])roh (?:giftig|unverträglich|unbekömmlich)|gut (?:durch)?(?:garen|kochen|gegart)|nur (?:gekocht|gegart|durchgegart)|gekocht|gegart/i.test(z.text + ' · ' + z.warn);
  if (ess && /^(?:✅ Ja, essbar|Essbar)/.test(q.a)) { if (z.tox >= 1) reg('„essbar“ ist richtig, die Art hat Stufe 1 oder mehr', z, 'Stufe ' + z.tox); if (z.cat === 'pilz') reg('„essbar“ ist richtig bei einem Pilz, ohne ein Wort vom Garen', z); if (z.warn && z.cat !== 'pilz') reg('„essbar“ ist richtig, der Eintrag trägt eine Warnung', z, z.warn.slice(0, 60)); }
  if (ess && z.edible && q.f.some(x => /gekocht|gegart/i.test(x))) reg('„nur gekocht“ gilt bei einer essbaren Art als falsch', z);
  if (ess && z.tox >= 1 && q.f.some(x => /Nicht essbar/.test(x)) && !z.edible) reg('„nicht essbar“ gilt bei einer giftigen Art als falsch', z);
  if (ess && z.edible && z.tox >= 1 && q.f.some(x => /Giftig/.test(x))) reg('„giftig“ gilt als falsch, die Art hat Stufe 1 oder mehr', z);
  if (!ess && /Nicht giftig|Stufe 0/.test(q.a) && (z.toxic || z.warn.replace(/nicht giftig|ungiftig/i, '').trim() || z.cat === 'pilz')) reg('„nicht giftig“ ist richtig bei einem Pilz oder trotz Warnung', z);
  if (!ess && z.tox === 5 && !/Tödlich/.test(q.a)) reg('Stufe 5 heisst nicht „tödlich giftig“', z);
  if (new Set(q.f.concat(q.a)).size < 4 || q.f.some(x => /^(Unbekannt|Keine Angabe|Verschiedene|Sonstiges)$/.test(x))) reg('weniger als drei echte falsche Antworten', z); }
  return Object.fromEntries(Object.keys(R).map(n => [n, [R[n].length, R[n].slice(0, 4).join(' · ')]])); };
const a = mess(alt, 'alt'), n = mess(neu, 'neu'); out.push('\nRegel (eigener Massstab), Fälle vorher → jetzt'); [...new Set(Object.keys(a).concat(Object.keys(n)))].forEach(k => out.push('  ' + String((a[k] || [0])[0]).padStart(5) + ' → ' + String((n[k] || [0])[0]).padStart(4) + '  ' + k + (n[k] ? '   !! ' + n[k][1] : '   z. B. ' + a[k][1].slice(0, 110))));
console.log(out.join('\n'));
