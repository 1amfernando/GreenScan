return (function () {
  var alt = window.getScanHistory, abl = window._gsEigeneAblagen, aus = [];
  var lage = function (was, l) { window.getScanHistory = function () { return l; }; window._gsEigeneAblagen = function () { return []; }; _gsKarteiMerk = Object.create(null);
    var k = _gsKarteiLesen().karten; aus.push(was + ': ' + k.map(function (g) { var m = _gsKarteiMarke(g); return g.name + ' / ' + g.lat + ' „' + (m ? m.label : '') + '“' + ' n' + g.n; }).join(' | ')); };
  var f = function (n, la, x, t) { return Object.assign({ name: n, latin: la, timestamp: '2026-12-2' + t + 'T10:00:00Z', confidence: 0.8 }, x || {}); };
  try {
    lage('zwei Formen, KI 4 bei einer', [f('Quarzblume', 'Zzzus quarzensis var. alba', { tox: 4, toxic: true }, 1), f('Quarzblume', 'Zzzus quarzensis var. rubra', { tox: 0 }, 2)]);
    lage('Art und Form, KI 4 bei der Art', [f('Quarzblume', 'Zzzus quarzensis', { tox: 4, toxic: true }, 1), f('Quarzblume', 'Zzzus quarzensis var. rubra', {}, 2)]);
    lage('Art und Form, KI 4 bei der Form', [f('Quarzblume', 'Zzzus quarzensis', {}, 1), f('Quarzblume', 'Zzzus quarzensis var. rubra', { tox: 4, toxic: true }, 2)]);
    lage('geführte Art, zwei Formen, KI 4 bei einer', [f('Mandel', 'Prunus dulcis var. amara', { tox: 4, toxic: true }, 1), f('Mandel', 'Prunus dulcis var. zzzensis', {}, 2)]);
    lage('geführte Art und Form, KI 4 bei der Art', [f('Mandelbaum', 'Prunus dulcis', { tox: 4, toxic: true }, 1), f('Mandel', 'Prunus dulcis var. zzzensis', {}, 2)]);
  } finally { window.getScanHistory = alt; window._gsEigeneAblagen = abl; _gsKarteiMerk = Object.create(null); }
  return aus.join('\n');
})();
