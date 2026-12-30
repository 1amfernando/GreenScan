return (function () { var name = {}; DB.forEach(function (s) { if (!s || s._eigen || s._unverified || !s.name) return; var k = _gsLatWort(s.lat); if (!name[k]) name[k] = [s.name, s.lat]; });
  var l = [], ohne = []; GS_LAT_UMBENANNT.split(';').forEach(function (z) { var p = z.split('='), n = name[_gsLatWort(p[0])]; p[1].split(',').forEach(function (a) { var o = a.indexOf(' ') < 0 ? p[0].split(' ')[0] + ' ' + a : a; if (!n) { ohne.push(p[0]); return; } l.push([n[0], o.charAt(0).toUpperCase() + o.slice(1), p[0]]); }); });
  return JSON.stringify({ l: l, ohne: ohne }); })();
