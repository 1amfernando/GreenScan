// _gsGiftNennt(sp) ohne zweiten Wert: dieselbe Antwort wie vorher? Einmal wie geladen, einmal mit zwei eigenen Giftpflanzen, die 200 Arten nennen
const pool = DB.filter((s) => s && s.name && !s._eigen), lies = () => pool.filter((s) => _gsGiftNennt(s)).map((s) => s.id), a = lies();
const wer = _gsPersonJetzt(), namen = pool.filter((s, i) => i % 21 === 0).map((s) => s.name.replace(/[.;]/g, ' ')), gem = localStorage.getItem('gs_user_species_db'); let b = [];
try { localStorage.setItem('gs_user_species_db', JSON.stringify([0, 1].map((i) => ({ id: 'USR_g' + i, name: 'Fantasie-Giftkraut ' + 'ab'[i], lat: 'Fantasia venenos' + 'ab'[i], tox: 5, warning: 'Giftig! Verwechslung mit ' + namen.filter((n, k) => k % 2 === i).join(', ') + ' möglich.', uid: wer, scannedAt: '2026-12-01T10:00:00.000Z' })))); gsEigeneArtenLaden('neu'); b = lies(); }
finally { if (gem == null) localStorage.removeItem('gs_user_species_db'); else localStorage.setItem('gs_user_species_db', gem); gsEigeneArtenLaden('neu'); }
return JSON.stringify({ ohne: a.length, mit: b.length, a: a.join(), b: b.join() });
