/* GreenScan · Atelier · Szene „Das Blatt" (blatt)
 *
 * Ein einzelnes Laubblatt an einem Stueck Zweig, im Gegenlicht. Hier lernt man die Merkmale, nach denen Bestimmungsbuecher fragen:
 * Blattform, Blattrand, Nervatur, Blattstellung.
 *
 *   1. EIN Netz fuer alle Formen: Jede Blatthaelfte besteht aus 15 Feldern zwischen den Adern. Jede Spalte eines Feldes laeuft von einem
 *      Punkt auf der Ader zu einem Punkt am Rand. Darum fliesst eine Form in die andere, und die Adern fliessen mit.
 *   2. Die Umrisse stehen als wenige Punkte in `ARTEN` (rechte Haelfte, Spreite von 0 bis 1), dazu Fuss und Ende der Seitennerven.
 *   3. Adern, Netz, Relief und Durchlicht rechnet das Material aus Werten je Ecke (Abstand zur Ader, Abstand zum Rand, Weg vom Stiel).
 *   4. Drei Ansichten: `form` (ein Blatt), `rand` (Musterblatt), `stellung` (Trieb mit vielen Blaettern). Die EINE Stelle dafuer ist `lage`.
 *
 * Fachlich: gesaegt = spitze Zaehne und spitze Buchten, gezaehnt = spitze Zaehne und runde Buchten, gekerbt = runde Zaehne und spitze
 * Buchten, gebuchtet = beides rund. Achselknospe sitzt im Winkel ueber dem Blattstiel. Esche, Ahorn und Rosskastanie sind gegenstaendig,
 * Buche, Linde, Weide und Eiche wechselstaendig.
 */
(function () {
  'use strict';
  var A = window.GSAtelier;
  if (!A) return;

  /* ================================================================ Der Blattbau: reine Rechnung in der Ebene, ohne THREE */
  var N = 7;                                                        // Seitennerven je Haelfte: bei jeder Form gleich viele Felder

  /** Dichte Linie durch Punkte (je = Zwischenschritte). bei(t, o): t nach Weglaenge 0…1 → o = [x, y, Richtung x, Richtung y] */
  function linie(pts, je) {
    var x = [], y = [], s = [0], n = pts.length, i, j, t, t2, t3, a, b, c, d;
    if (!je || n < 3) for (i = 0; i < n; i++) { x.push(pts[i][0]); y.push(pts[i][1]); }
    else for (i = 0; i < n - 1; i++) {
      b = pts[i]; c = pts[i + 1]; a = i ? pts[i - 1] : [2 * b[0] - c[0], 2 * b[1] - c[1]]; d = i < n - 2 ? pts[i + 2] : [2 * c[0] - b[0], 2 * c[1] - b[1]];
      for (j = i ? 1 : 0; j <= je; j++) {
        t = j / je; t2 = t * t; t3 = t2 * t;
        x.push(0.5 * (2 * b[0] + (c[0] - a[0]) * t + (2 * a[0] - 5 * b[0] + 4 * c[0] - d[0]) * t2 + (3 * b[0] - a[0] - 3 * c[0] + d[0]) * t3));
        y.push(0.5 * (2 * b[1] + (c[1] - a[1]) * t + (2 * a[1] - 5 * b[1] + 4 * c[1] - d[1]) * t2 + (3 * b[1] - a[1] - 3 * c[1] + d[1]) * t3));
      }
    }
    for (i = 1; i < x.length; i++) s.push(s[i - 1] + Math.sqrt(Math.pow(x[i] - x[i - 1], 2) + Math.pow(y[i] - y[i - 1], 2)));
    var L = { x: x, y: y, s: s, lang: s[s.length - 1] || 1e-9 };
    L.bei = function (t, o) {
      var z = (t < 0 ? 0 : t > 1 ? 1 : t) * L.lang, lo = 0, hi = s.length - 1, m;
      while (hi - lo > 1) { m = (lo + hi) >> 1; if (s[m] <= z) lo = m; else hi = m; }
      var l = s[hi] - s[lo] || 1e-9, f = (z - s[lo]) / l;
      o = o || [0, 0, 0, 0]; o[0] = x[lo] + (x[hi] - x[lo]) * f; o[1] = y[lo] + (y[hi] - y[lo]) * f; o[2] = (x[hi] - x[lo]) / l; o[3] = (y[hi] - y[lo]) / l;
      return o;
    };
    /** Stelle, an der die Linie die Hoehe yy zuletzt aufwaerts erreicht */
    L.beiY = function (yy) { for (var i = x.length - 2; i >= 0; i--) if (y[i] <= yy && y[i + 1] >= yy) return (s[i] + (s[i + 1] - s[i]) * ((yy - y[i]) / (y[i + 1] - y[i] || 1e-9))) / L.lang; return 0; };
    return L;
  }

  /* Zahnformen: ph = laufende Zahl der Zaehne, die Zahnspitze liegt immer bei n + 0,5 (so wechselt beim Umschalten allein die Form).
     seite −1 / +1 = kurz vor / kurz nach der Ecke. Ergebnis 0 (Bucht) … 1 (Zahnspitze). */
  function bruch(x) { return x - Math.floor(x); }
  var ZAHN = {
    glatt: null,
    saege: function (ph, seite) { var f = bruch(ph + 0.5); if (f < 1e-6 || f > 1 - 1e-6) f = seite < 0 ? 1 : 0; return Math.pow(f, 1.2); },
    zahn: function (ph) { return Math.pow(Math.abs(2 * bruch(ph + 0.5) - 1), 2); },
    kerb: function (ph) { return 1 - Math.pow(Math.abs(2 * bruch(ph) - 1), 2.3); },
    bucht: function (ph) { return Math.pow(0.5 - 0.5 * Math.cos(2 * Math.PI * ph), 0.8); }
  };
  var ECKEN = { glatt: [], saege: [0.5], zahn: [0.5], kerb: [0], bucht: [] };          // hier hat der Rand eine scharfe Ecke

  /** Gelappter Rand mit runden Lappen und runden Buchten: Spitzen und Buchten im Wechsel [x, Hoehe an der Mittelader]; `scher` neigt die Lappen nach vorn */
  function wellenrand(punkte, scher) {
    var p = [], i, k, t, a, b, f, x;
    for (i = 0; i < punkte.length; i++) {
      a = punkte[i]; p.push([a[0], a[1] + a[0] * scher, i % 2 ? 'e' : 'S']);
      if (i < punkte.length - 1) for (k = 1; k < 6; k++) {
        t = k / 6; b = punkte[i + 1]; f = 0.5 - 0.5 * Math.cos(Math.PI * t); x = a[0] + (b[0] - a[0]) * f;
        p.push([x, a[1] + (b[1] - a[1]) * (t + 0.135 * Math.sin(2 * Math.PI * t)) + x * scher]);
      }
    }
    return p;
  }

  /* Je Form: `huelle` = glatter Umriss mit Zaehnen darauf · `umriss` = Lappen (S = Bucht, E = scharfe, e = runde Spitze einer Ader) ·
     `fieder` = Blaettchen an einer Spindel. `fuss` = Ansatz der Seitennerven am Mittelnerv (0…1), `eltern` = sitzt auf dieser Ader.
     Die Zeilen darunter sind Koerper und Farbe: L Laenge der Spreite, stiel Laenge, dick halbe Stieldicke (Szeneneinheiten),
     th Neigung am Knoten, am Blattgrund, an der Spitze (Bogenmass, + = zur Kamera). */
  var ARTEN = {
    buche: {
      huelle: [[0, 0], [0.06, 0.012], [0.15, 0.065], [0.24, 0.175], [0.295, 0.315], [0.305, 0.455], [0.278, 0.6], [0.212, 0.745], [0.122, 0.865], [0.046, 0.945], [0.012, 0.982], [0, 1]],
      fuss: [0.045, 0.135, 0.235, 0.345, 0.46, 0.58, 0.70], endeY: [0.195, 0.33, 0.46, 0.58, 0.69, 0.79, 0.875], bogen: [0.02], zahn: 'glatt', welle: 0.005, versatz: 0.022, breit: [0.00903, 0.004176, 0.00128], quer: 0.80, leiter: 27,
      L: 2.75, stiel: 0.36, dick: 0.027, th: [0.75, 0.1, -0.5], falt: 0.24, puff: 0.024, wellig: 0.05, haeng: 0,
      oben: '#3f7d25', unten: '#8bab63', ader: '#b4c56a', durch: '#9ccc2e', stielF: '#8f7a4c'
    },
    linde: {
      huelle: [[0, 0], [0.05, -0.045], [0.14, -0.088], [0.255, -0.078], [0.375, -0.005], [0.46, 0.115], [0.488, 0.26], [0.465, 0.41], [0.398, 0.555], [0.29, 0.68], [0.17, 0.775], [0.082, 0.84], [0.034, 0.9], [0.012, 0.955], [0, 1]],
      fuss: [0, 0, 0.15, 0.29, 0.43, 0.56, 0.69], endeY: [-0.045, 0.33, 0.5, 0.62, 0.715, 0.79, 0.85], bogen: [0.02, 0.05], zahn: 'saege', zaehne: 38, tiefe: 0.015, schief: 0.13, versatz: 0.015, breit: [0.00946, 0.004896, 0.00136], leiter: 27,
      L: 2.1, stiel: 0.98, dick: 0.022, th: [0.85, 0.08, -0.55], falt: 0.1, puff: 0.018, wellig: 0.05, haeng: 0.05,
      oben: '#4a922a', unten: '#8db069', ader: '#b9ca70', durch: '#a6d235', stielF: '#a8a455'
    },
    weide: {
      huelle: [[0, 0], [0.024, 0.03], [0.053, 0.11], [0.078, 0.23], [0.09, 0.37], [0.087, 0.50], [0.073, 0.64], [0.05, 0.78], [0.026, 0.90], [0.009, 0.97], [0, 1]],
      fuss: [0.06, 0.17, 0.28, 0.39, 0.50, 0.61, 0.73], endeY: [0.17, 0.29, 0.405, 0.515, 0.625, 0.735, 0.84], bogen: [0.06], zahn: 'saege', zaehne: 42, tiefe: 0.0055, versatz: 0.02, breit: [0.007568, 0.001872, 0.0008], quer: 0.95, leiter: 34,
      L: 3.0, stiel: 0.24, dick: 0.021, th: [0.7, 0.12, -0.75], falt: 0.3, puff: 0.004, wellig: 0.02, haeng: 0,
      oben: '#6c9a5c', unten: '#bccbb6', ader: '#dfe6b8', durch: '#a9cf5c', stielF: '#b3a85e'
    },
    eiche: {
      umriss: [[0, 0, 'S'], [0.026, -0.02], [0.062, -0.012], [0.078, 0.014], [0.07, 0.042]].concat(
        wellenrand([[0.052, 0.03], [0.156, 0.066], [0.094, 0.121], [0.252, 0.186], [0.146, 0.252], [0.318, 0.334], [0.186, 0.416], [0.322, 0.516], [0.194, 0.604], [0.24, 0.712], [0.136, 0.79]], 0.62).slice(1),
        [[0.122, 0.918], [0.104, 0.966, 'e'], [0.07, 0.987, 'S'], [0.036, 0.998, 'e'], [0.016, 1.002, 'S'], [0, 1.003]]),
      fuss: [0.05, 0.16, 0.29, 0.45, 0.61, 0.78, 0.88], bogen: [0.02, 0.02, 0.02, 0.02, 0.02, 0.005, 0.002], zahn: 'glatt', versatz: 0.05, breit: [0.00903, 0.00432, 0.00128], quer: 0.88, leiter: 26,
      L: 2.85, stiel: 0.16, dick: 0.027, th: [0.7, 0.08, -0.5], falt: 0.1, puff: 0.02, wellig: 0.08, haeng: 0,
      oben: '#356f22', unten: '#8fae69', ader: '#b2c468', durch: '#97c62e', stielF: '#a19a52'
    },
    ahorn: {
      umriss: [[0, 0, 'S'], [0.045, -0.055], [0.14, -0.1], [0.255, -0.128], [0.385, -0.212, 'E'], [0.402, -0.16], [0.445, -0.132, 'S'], [0.54, -0.138], [0.68, -0.155, 'E'], [0.56, -0.06], [0.455, 0.012], [0.413, 0.1, 'S'], [0.475, 0.165], [0.585, 0.193], [0.74, 0.215, 'E'],
        [0.672, 0.295], [0.66, 0.385, 'S'], [0.706, 0.47], [0.805, 0.622, 'E'], [0.655, 0.558], [0.55, 0.562, 'S'], [0.478, 0.592], [0.398, 0.648, 'E'], [0.33, 0.515], [0.24, 0.41], [0.165, 0.39, 'S'], [0.142, 0.46], [0.175, 0.565], [0.222, 0.645], [0.285, 0.745, 'E'],
        [0.19, 0.728], [0.132, 0.762, 'S'], [0.128, 0.81], [0.142, 0.885, 'E'], [0.08, 0.86], [0.05, 0.885, 'S'], [0.026, 0.935], [0, 1]],
      eltern: [1, -1, 3, -1, 3, -1, -1], fuss: [0.3, 0, 0.48, 0, 0.48, 0.45, 0.68], bogen: [0.01, 0.01, 0.015, 0.012, 0.015, -0.03, -0.012], zahn: 'glatt', versatz: 0.02, breit: [0.00989, 0.00612, 0.00144], leiter: 22,
      L: 1.74, stiel: 1.2, dick: 0.024, th: [0.95, 0.06, -0.5], falt: 0.02, puff: 0.02, wellig: 0.07, haeng: 0.12,
      oben: '#468a2c', unten: '#86ad62', ader: '#b9ca70', durch: '#a2d034', stielF: '#a86a4c'
    },
    esche: {
      fieder: { felder: [1, 2, 3, 4, 5], fuss: [0.03, 0.185, 0.335, 0.475, 0.605], winkel: [66, 62, 58, 54, 49], lang: [0.34, 0.385, 0.4, 0.38, 0.345], neig: 0.028, ende: 0.695, stiel: 0.035, seiten: 11, cot: 0.72,
        profil: [[0, 0], [0.04, 0.014], [0.13, 0.072], [0.26, 0.122], [0.4, 0.143], [0.54, 0.133], [0.68, 0.103], [0.81, 0.06], [0.9, 0.026], [0.96, 0.008], [1, 0]] },
      zahn: 'saege', zaehne: 17, tiefe: 0.0055, vor: 1.3, versatz: 0.006, breit: [0.00903, 0.0036, 0.00104], leiter: 1,
      L: 2.65, stiel: 0.55, dick: 0.028, th: [0.75, 0.08, -0.5], falt: 0.16, puff: 0.012, wellig: 0.05, haeng: 0.35,
      oben: '#326f26', unten: '#8db06a', ader: '#b2c66c', durch: '#9dcb32', stielF: '#8c9a50'
    },
    kastanie: {
      fieder: { felder: [1, 3, 5], fuss: [0, 0, 0], winkel: [122, 80, 40], lang: [0.56, 0.79, 0.94], neig: 0.03, ende: 0, stiel: 0, seiten: 17, cot: 0.62,
        profil: [[0, 0], [0.08, 0.012], [0.2, 0.034], [0.34, 0.07], [0.48, 0.12], [0.6, 0.166], [0.69, 0.19], [0.77, 0.19], [0.84, 0.157], [0.895, 0.098], [0.94, 0.044], [0.972, 0.016], [1, 0]] },
      zahn: 'saege', zaehne: 18, tiefe: 0.0095, vor: 1.1, versatz: 0, breit: [0.00903, 0.00612, 0.00128], leiter: 1,
      L: 1.8, stiel: 1.2, dick: 0.03, th: [0.95, 0.05, -0.42], falt: 0.16, puff: 0.05, wellig: 0.05, haeng: 0.2,
      oben: '#2f6c22', unten: '#89ab64', ader: '#b4c76c', durch: '#98c92f', stielF: '#93a052'
    },
    muster: {
      huelle: [[0, 0], [0.08, 0.015], [0.185, 0.085], [0.27, 0.21], [0.31, 0.355], [0.31, 0.495], [0.272, 0.64], [0.2, 0.775], [0.112, 0.888], [0.045, 0.96], [0, 1]],
      fuss: [0.05, 0.15, 0.265, 0.385, 0.505, 0.625, 0.745], bogen: [0.03], zahn: 'glatt', zaehne: 9, tiefe: 0.046, amZahn: true, versatz: 0, breit: [0.00903, 0.004176, 0.00128], quer: 0.98, leiter: 26,
      L: 2.7, stiel: 0.38, dick: 0.026, th: [0.75, 0.06, -0.38], falt: 0.2, puff: 0.022, wellig: 0.03, haeng: 0,
      oben: '#458628', unten: '#8bad65', ader: '#b4c66a', durch: '#a0ce33', stielF: '#9aa050'
    }
  };

  /** Rechte Blatthaelfte in der Ebene. Ergebnis: 15 Felder, je Feld n + 1 Spalten { weg: [x, y] auf der Ader, rand: [x, y, Zahn] am Rand }.
   *  Feld 2i liegt unter der Ader i, Feld 2i + 1 darueber, Feld 14 an der Spitze. Spalte 0 = Bucht zwischen zwei Adern, Spalte n = Aderspitze. */
  function flach(id, form, nm, nv) {
    var a = ARTEN[id], n = nm + nv, zf = ZAHN[form], ecken = ECKEN[form], mitte = linie([[0, 0], [0, 1]]), felder = [], adern = [], i, h, k, t;

    /** n Schritte am Rand von ta bis tb; Zahnecken werden genau getroffen. anA/anE: Seite der Ecke am Anfang und am Ende */
    function randPunkte(ta, tb, schritte, proZahn, aussen, anA, anE) {
      var pflicht = [[ta, anA]], lo = Math.floor(ta * proZahn) - 1, hi = Math.ceil(tb * proZahn) + 1, i, j, te, gap = [], r = [], rest = schritte, best, w, aus = [], e;
      if (form === 'saege' && anA === -1) pflicht.push([ta, 1]);
      if (proZahn) for (i = lo; i <= hi; i++) for (j = 0; j < ecken.length; j++) {
        te = (i + ecken[j]) / proZahn; if (te <= ta + 1e-5 || te >= tb - 1e-5) continue;
        pflicht.push([te, -1]); if (form === 'saege') pflicht.push([te, 1]);
      }
      pflicht.push([tb, anE]);
      while (pflicht.length - 1 > schritte) pflicht.splice(1 + ((pflicht.length - 2) >> 1), 1);
      for (i = 0; i < pflicht.length - 1; i++) { gap.push(pflicht[i + 1][0] - pflicht[i][0]); r.push(1); rest--; }
      while (rest > 0) { best = 0; w = -1; for (i = 0; i < gap.length; i++) if (gap[i] / r[i] > w) { w = gap[i] / r[i]; best = i; } r[best]++; rest--; }
      for (i = 0; i < gap.length; i++) for (j = 0; j < r[i]; j++) { e = pflicht[i]; aus.push(j ? aussen(e[0] + gap[i] * j / r[i], 0) : aussen(e[0], e[1])); }
      e = pflicht[pflicht.length - 1]; aus.push(aussen(e[0], e[1]));
      return aus;
    }
    /** Leicht gebogene Ader vom Fuss f zur Spitze e */
    function aderLinie(f, e, bogen) {
      var dx = e[0] - f[0], dy = e[1] - f[1], p = [], k, t, b;
      for (k = 0; k <= 10; k++) { t = k / 10; b = 4 * t * (1 - t) * bogen; p.push([f[0] + dx * t + dy * b, f[1] + dy * t - dx * b]); }
      return linie(p);
    }
    for (i = 0; i < N; i++) adern.push(null);

    if (a.fieder) {                                                 // ---- zusammengesetzt: jedes Blaettchen hat seinen eigenen Rand
      var F = a.fieder, profil = linie(F.profil, 6), za = Math.min(a.zaehne, (nv - 2) >> 1), tief = a.tiefe * a.zaehne / za, y0 = 0;
      var halb = function (u) { var i = 1; while (i < profil.x.length - 1 && profil.x[i] < u) i++; return Math.max(0, profil.y[i - 1] + (profil.y[i] - profil.y[i - 1]) * Math.max(0, Math.min(1, (u - profil.x[i - 1]) / (profil.x[i] - profil.x[i - 1] || 1)))); };
      var feldBau = function (vonY, bisY, lin, seite) {             // erst nm Schritte auf der Spindel, dann das halbe Blaettchen
        var weg = [], rand = [], j, y, u, q;
        for (j = 0; j < nm; j++) { y = vonY + (bisY - vonY) * j / nm; weg.push([0, y]); rand.push([0, y, 0]); }
        for (j = 0; j <= nv; j++) { u = Math.pow(j / nv, 1.15); q = lin.bei(u); weg.push([q[0], q[1]]); }
        return { weg: weg, rand: rand.concat(randPunkte(0, 1, nv, za, function (t, s) {
          var q = lin.bei(t), z = zf ? zf(t * za, s) : 0, hu = Math.min(1, t / 0.2, (1 - t) / 0.08), b = halb(t) * lin.lang + z * tief * hu, vor = z * tief * hu * a.vor;
          return [q[0] + seite * q[3] * b + q[2] * vor, q[1] - seite * q[2] * b + q[3] * vor, z];
        }, 1, -1)) };
      };
      for (i = 0; i < N; i++) {
        k = F.felder.indexOf(i);
        if (k < 0) { var pt = []; for (h = 0; h <= n; h++) pt.push([0, y0, 0]); felder.push({ weg: pt, rand: pt }); felder.push({ weg: pt, rand: pt }); continue; }
        var wr = F.winkel[k] * Math.PI / 180, l = F.lang[k], fy = F.fuss[k];
        adern[i] = { lin: aderLinie([0, fy], [Math.sin(wr) * l, fy + Math.cos(wr) * l], F.neig), eltern: -1, u: fy };
        felder.push(feldBau(y0, fy, adern[i].lin, 1)); felder.push(feldBau(fy, fy, adern[i].lin, -1)); y0 = fy;
      }
      felder.push(feldBau(y0, F.ende + F.stiel, linie([[0, F.ende + F.stiel], [0, 1]]), 1));
      return { felder: felder, adern: adern, mitte: mitte, art: a };
    }

    /* ---- einfaches Blatt: ein Umriss, darin die Adern */
    var L, tE = [], tS = [0], zz = zf ? a.zaehne || 0 : 0;
    if (a.huelle) {
      L = linie(a.huelle, 10);
      for (i = 0; i < N; i++) { t = a.amZahn ? (i + 1.5) / a.zaehne : L.beiY(a.endeY[i]); if (zz && !a.amZahn) t = (Math.round(t * zz - 0.5) + 0.5) / zz; tE.push(t); }     // Adern enden in den Zaehnen
      for (i = 1; i < N; i++) tS.push((tE[i - 1] + tE[i]) / 2);
      tS.push(tE[N - 1] + (1 - tE[N - 1]) * 0.4);
    } else {
      var stueck = [], teile = [], xy = [], marke = [];
      for (i = 0; i < a.umriss.length; i++) { stueck.push(a.umriss[i]); if (a.umriss[i][2] === 'E' && i < a.umriss.length - 1) { teile.push(stueck); stueck = [a.umriss[i]]; } }
      teile.push(stueck);                                           // an scharfen Spitzen beginnt ein neuer Bogen
      for (i = 0; i < teile.length; i++) {
        var li = linie(teile[i], 8);
        for (k = i ? 1 : 0; k < li.x.length; k++) xy.push([li.x[k], li.y[k]]);
        for (k = i ? 1 : 0; k < teile[i].length; k++) marke.push(teile[i][k][2] || '');
      }
      L = linie(xy); tS = [];
      for (i = 0; i < marke.length; i++) { t = L.s[Math.min(L.s.length - 1, i * 8)] / L.lang; if (marke[i] === 'S') tS.push(t); else if (marke[i]) tE.push(t); }
    }
    var tiefe = a.tiefe || 0;
    function aussen(t, s) {
      var q = L.bei(t), z = zf ? zf(t * zz, s) : 0, hu = Math.min(1, t / (a.amZahn ? 0.26 : 0.06), (1 - t) / (a.amZahn ? 0.24 : 0.05)), d = z * tiefe * hu, vor = form === 'saege' ? 0.95 : 0;
      if (a.welle) d += a.welle * (Math.sin(t * 43) + 0.6 * Math.sin(t * 27 + 1)) * hu;
      return [q[0] + q[3] * d + q[2] * d * vor, q[1] - q[2] * d + q[3] * d * vor, z];
    }
    function ader(i) {
      if (adern[i]) return adern[i];
      var e = a.eltern ? a.eltern[i] : -1, u = e < 0 ? a.fuss[i] : Math.round(a.fuss[i] * nv) / nv, f = (e < 0 ? mitte : ader(e).lin).bei(u), z = aussen(tE[i], -1);
      adern[i] = { lin: aderLinie(f, z, (z[1] < f[1] ? -1 : 1) * a.bogen[Math.min(i, a.bogen.length - 1)]), eltern: e, u: u };
      return adern[i];
    }
    for (i = 0; i < N; i++) ader(i);
    function linVon(i) { return i < 0 ? mitte : adern[i].lin; }
    /** Weg vom Blattgrund bis zum Ende der Ader i: Liste [Ader, bis]. −1 ist der Mittelnerv. */
    function route(i) { if (i < 0) return [[-1, 1]]; var r = route(adern[i].eltern); r[r.length - 1][1] = adern[i].u; r.push([i, 1]); return r; }
    /** Weg zu i ab der Stelle, an der er sich vom Weg zu j trennt (ohne j: ab dem Blattgrund): nm Punkte davor, dann nv + 1 auf der Ader selbst */
    function wegAb(i, j) {
      var ri = route(i), rj = j === null ? [[-9, 0]] : route(j), k = 0, u = 0, vor = [], p = [], m, z, q, eig = linVon(i), u0 = 0;
      while (k < ri.length - 1 && k < rj.length - 1 && ri[k][0] === rj[k][0] && ri[k][1] === rj[k][1]) k++;
      if (ri[k][0] === rj[k][0]) u = Math.min(ri[k][1], rj[k][1]);
      if (k === ri.length - 1) u0 = u;
      else for (m = k; m < ri.length - 1; m++) for (z = m === k ? 0 : 1; z <= 12; z++) { q = linVon(ri[m][0]).bei((m === k ? u : 0) + (ri[m][1] - (m === k ? u : 0)) * z / 12); vor.push([q[0], q[1]]); }
      q = eig.bei(u0); if (!vor.length) vor = [[q[0], q[1]], [q[0], q[1] + 1e-7]];
      var vl = linie(vor);
      for (z = 0; z < nm; z++) { q = vl.bei(z / nm); p.push([q[0], q[1]]); }
      for (z = 0; z <= nv; z++) { q = eig.bei(i < 0 ? u0 + (1 - u0) * z / nv : Math.max(u0, z / nv)); p.push([q[0], q[1]]); }     // beide Seiten einer Ader haben dieselben Punkte: keine Ritzen
      return p;
    }
    /** Gelappter Rand: jede Spalte sucht sich ihren Randpunkt quer zur Ader, damit keine ueber eine Bucht springt */
    function randQuer(weg, tVon, tBis) {
      var A0 = weg[0], E0 = weg[n], dx = E0[0] - A0[0], dy = E0[1] - A0[1], ll = dx * dx + dy * dy || 1e-9, w = [], m = 0, k, q, aus = [], v, j = 0;
      for (k = 0; k <= 80; k++) { q = L.bei(tVon + (tBis - tVon) * k / 80); m = Math.max(m, Math.min(1, ((q[0] - A0[0]) * dx + (q[1] - A0[1]) * dy) / ll)); w.push(0.3 * k / 80 + 0.7 * m); }
      for (k = 0; k <= n; k++) {
        v = ((weg[k][0] - A0[0]) * dx + (weg[k][1] - A0[1]) * dy) / ll; v = w[0] + (w[80] - w[0]) * (0.3 * k / n + 0.7 * Math.max(0, Math.min(1, v)));
        while (j < 79 && w[j + 1] < v) j++;
        aus.push(aussen(tVon + (tBis - tVon) * (k === n ? 1 : k ? (j + Math.max(0, Math.min(1, (v - w[j]) / (w[j + 1] - w[j] || 1e-9)))) / 80 : 0), 0));
      }
      return aus;
    }
    for (h = 0; h <= 2 * N; h++) {
      i = h >> 1; var wg = h === 2 * N ? wegAb(-1, N - 1) : h % 2 ? wegAb(i, i < N - 1 ? i + 1 : -1) : wegAb(i, i ? i - 1 : null), rd;
      if (a.umriss) rd = h === 2 * N ? randQuer(wg, tS[N], 1) : h % 2 ? randQuer(wg, tS[i + 1], tE[i]) : randQuer(wg, tS[i], tE[i]);
      else rd = h === 2 * N ? randPunkte(tS[N], 1, n, zz, aussen, 0, 0) : h % 2 ? randPunkte(tE[i], tS[i + 1], n, zz, aussen, -1, 0).reverse() : randPunkte(tS[i], tE[i], n, zz, aussen, 0, -1);
      felder.push({ weg: wg, rand: rd });
    }
    return { felder: felder, adern: adern, mitte: mitte, art: a };
  }

  A.szene({
    id: 'blatt', reihe: 'pflanze', breite: 0.12, eltern: 'baum', flaechen: ['blatt', 'boden', 'faser', 'pilzhaut'],
    titel: 'bl_titel', satz: 'bl_satz', mehr: 'bl_mehr', quellen: ['bl_q1', 'bl_q2', 'bl_q3'],

    baue: function (w) {
      var T = w.THREE, H = w.H, g = w.gruppe, rnd = w.rnd, q = w.q, i, j, k;
      function V(x, y, z) { return new T.Vector3(x, y, z); }

      /* ---------- 1 · Masse (1 Einheit ≈ 3,7 cm) ---------- */
      var M = {
        knoten: V(0, -1.5, -0.16),                           // hier sitzt das Blatt am Zweig
        nm: [5, 8, 12][q.stufe], nv: [16, 28, 44][q.stufe],    // Spalten je Feld: Weg zur Ader, Ader
        r: q.stufe === 0 ? [0, 0.1, 0.45, 1] : (q.stufe === 1 ? [0, 0.05, 0.2, 0.5, 0.82, 1] : [0, 0.035, 0.11, 0.28, 0.55, 0.82, 1]),      // Zeilen von der Ader zum Rand
        rl: [22, 32, 46][q.stufe], rr: [5, 7, 9][q.stufe]      // Stiel und Mittelader: Laenge, Umfang
      };
      var n = M.nm + M.nv, R = M.r.length, FELD = (n + 1) * R, NB = 30 * FELD, NR = (M.rl + 1) * (M.rr + 1), NE = NB + NR;

      /* ---------- 2 · Ein Blatt in den Raum bringen: Lage, Normale, Aderwerte je Ecke ---------- */
      var index = (function () {
        var a = [], s, h, j, r, o, x, y, z, u, um;
        for (s = 0; s < 2; s++) for (h = 0; h < 15; h++) {
          o = (s * 15 + h) * FELD; um = (h % 2 === 1) !== (s === 1);                  // die Oberseite schaut immer nach vorn
          for (j = 0; j < n; j++) for (r = 0; r < R - 1; r++) {
            x = o + j * R + r; y = x + 1; z = x + R + 1; u = x + R;
            if (um) a.push(x, z, y, x, u, z); else a.push(x, y, z, x, z, u);
          }
        }
        for (j = 0; j < M.rl; j++) for (r = 0; r < M.rr; r++) { x = NB + j * (M.rr + 1) + r; u = x + M.rr + 1; a.push(x, x + 1, u + 1, x, u + 1, u); }
        return new T.BufferAttribute(NE > 65535 ? new Uint32Array(a) : new Uint16Array(a), 1);
      })();

      /** Rueckgrat: Stiel und Mittelader als EINE gebogene Linie in der Ebene x = 0. bei(s) → [y, z, Neigung] */
      function rueckgrat(a, stiel, L) {
        var K = 80, ges = stiel + L, y = [0], z = [0], w = [], i, s, t, th = a.th;
        for (i = 0; i <= K; i++) {
          s = ges * i / K;
          if (s < stiel) { t = s / stiel; w.push(th[0] + (th[1] - th[0]) * t * (2 - t)); } else { t = (s - stiel) / L; w.push(th[1] + (th[2] - th[1]) * t * t * (1.6 - 0.6 * t)); }
          if (i) { y.push(y[i - 1] + Math.cos((w[i] + w[i - 1]) / 2) * ges / K); z.push(z[i - 1] + Math.sin((w[i] + w[i - 1]) / 2) * ges / K); }
        }
        return function (s, o) {
          var f = Math.max(0, Math.min(K - 1e-6, s / ges * K)), i = Math.floor(f); f -= i;
          o[0] = y[i] + (y[i + 1] - y[i]) * f; o[1] = z[i] + (z[i + 1] - z[i]) * f; o[2] = w[i] + (w[i + 1] - w[i]) * f; return o;
        };
      }
      /* Abstand eines Punkts zu einer Linie; `nahS` ist danach die Weglaenge bis zum naechsten Punkt */
      var nahS = 0;
      function abstand(px, py, l) {
        var b = 1e9, i, dx, dy, t, ex, ey, d, x = l.x, y = l.y, s = l.s;
        for (i = 0; i < x.length - 1; i++) {
          dx = x[i + 1] - x[i]; dy = y[i + 1] - y[i]; t = ((px - x[i]) * dx + (py - y[i]) * dy) / (dx * dx + dy * dy || 1e-12); t = t < 0 ? 0 : t > 1 ? 1 : t;
          ex = x[i] + dx * t - px; ey = y[i] + dy * t - py; d = ex * ex + ey * ey;
          if (d < b) { b = d; nahS = s[i] + (s[i + 1] - s[i]) * t; }
        }
        return Math.sqrt(b);
      }
      function weich(a, b, x) { x = H.klemm((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); }

      var vorrat = {};                                                    // fertig gerechnete Formen
      /** Rechnet eine Form: p Lage, n Normale, a (Abstand zur Ader, halbe Aderbreite, Leiter, Weg), b (Zahn, Abstand zum Rand, Stiel, Leiterkraft), f flache Lage */
      function form(id, rand, kurz) {
        var key = id + '|' + (rand || ''); if (vorrat[key]) return vorrat[key];
        var a = ARTEN[id], F = flach(id, rand || a.zahn, M.nm, M.nv), L = a.L, stiel = a.stiel, weg = rueckgrat(a, stiel, L), o = [0, 0, 0], og = [0, 0, 0]; weg(stiel, og);
        var E = { p: new Float32Array(NE * 3), n: new Float32Array(NE * 3), a: new Float32Array(NE * 4), b: new Float32Array(NE * 4), f: new Float32Array(NE * 2), v: new Float32Array(NE), art: a, orte: {} };
        var gefiedert = !!a.fieder, s, h, i, j, r, e = 0, H1, mx, my, rx, ry, x, y, rr, d, w0, lt, pf, dm, puff, z, lz, m, dd, ss, gg, d1, d2, br, len, seite;
        var ad = F.adern.map(function (v) {                               // je Ader: Linie, halbe Breite am Fuss und am Ende, Weg vom Blattgrund bis zum Fuss
          if (!v) return null; var haupt = v.eltern < 0;
          return { l: v.lin, b0: a.breit[1] * (haupt ? 1 : 0.62), b1: a.breit[2], vor: haupt ? v.u : v.u * F.adern[v.eltern].lin.lang };
        });
        var mit = { l: F.mitte, b0: a.breit[0], b1: a.breit[2], vor: 0 };
        for (seite = 1; seite >= -1; seite -= 2) for (h = 0; h < 15; h++) {
          H1 = F.felder[h]; i = h >> 1; m = [];
          var eig = h === 14 ? mit : ad[i], nb = gefiedert ? null : (h === 14 ? ad[6] : (h % 2 ? (i < 6 ? ad[i + 1] : mit) : (i ? ad[i - 1] : null)));
          if (gefiedert) m = [eig || mit]; else { m = [mit]; if (eig !== mit) m.push(eig); if (nb && nb !== mit) m.push(nb); if (a.eltern) for (k = 0; k < 7; k++) if (a.eltern[k] < 0 && m.indexOf(ad[k]) < 0) m.push(ad[k]); }
          for (j = 0; j <= n; j++) for (r = 0; r < R; r++, e++) {
            mx = H1.weg[j][0]; my = H1.weg[j][1]; rx = H1.rand[j][0]; ry = H1.rand[j][1]; rr = M.r[r];
            x = mx + (rx - mx) * rr; y = my + (ry - my) * rr;
            /* naechste Ader */
            d = 1e9; for (k = 0; k < m.length; k++) { dd = abstand(x, y, m[k].l); if (dd < d) { d = dd; ss = nahS; gg = m[k]; } if (m[k] === mit) dm = dd; }
            w0 = gg.b0 + (gg.b1 - gg.b0) * ss / gg.l.lang; pf = gg.vor + ss + d;
            /* Leiter der feinen Nerven und Woelbung zwischen den Adern */
            if (gefiedert) {
              lt = eig ? (ss / eig.l.lang - d / eig.l.lang * a.fieder.cot - d * d * 1.2) * a.fieder.seiten : 0; puff = 0; lz = 1;
              z = a.falt * d - a.haeng * ss * ss * (eig === mit ? 0 : 1) + (eig && eig !== mit ? Math.sin(i * 7.3 + seite * 2.1) * 0.05 * ss : 0);
            } else {
              d1 = abstand(x, y, eig.l); d2 = nb ? abstand(x, y, nb.l) : 1; br = d1 + d2 || 1; lz = 0;
              lt = (a.quer ? x * Math.sin(a.quer) + y * Math.cos(a.quer) : Math.sqrt(x * x + y * y)) * a.leiter + ((h + 1) >> 1) * 0.37 + seite * 0.21 + 0.22 * H.rausch(x * 6 + seite * 3, y * 6, 5);
              puff = nb ? 4 * d1 * d2 / (br * br) * weich(0, 0.09, dm) * (1 - 0.85 * weich(0.55, 1, rr)) : 0;
              z = a.falt * (Math.sqrt(x * x + 0.0009) - 0.03) + a.puff * puff - a.haeng * (x * x + Math.min(0, y) * Math.min(0, y));
            }
            z += a.wellig * H.rausch(x * 2.6 * seite + 7.3, y * 2.7 + 1.1, 3.7) * Math.min(1, x * 4) - 0.55 * w0 * Math.exp(-(d * d) / (w0 * w0 * 2.2));
            /* links und rechts nie ganz gleich: Adern versetzt, Grund schief */
            var sat = Math.min(1, x / 0.12), yy = y + seite * a.versatz * sat * H.klemm(4 * y * (1 - y), 0, 1) + (a.schief ? seite * a.schief * x * Math.max(0, 1 - y / 0.35) * 0.5 : 0), xx = seite * x * (1 + seite * 0.025 * Math.sin(5 * y));
            /* auf das Rueckgrat legen; unter dem Blattgrund geht die Flaeche gerade weiter (der Stiel laeuft dahinter) */
            if (yy >= 0) weg(stiel + yy * L, o); else { o[0] = og[0] + Math.cos(og[2]) * yy * L; o[1] = og[1] + Math.sin(og[2]) * yy * L; o[2] = og[2]; }
            E.p[e * 3] = xx * L; E.p[e * 3 + 1] = o[0] - Math.sin(o[2]) * z * L; E.p[e * 3 + 2] = o[1] + Math.cos(o[2]) * z * L;
            E.a[e * 4] = d * L; E.a[e * 4 + 1] = w0 * L; E.a[e * 4 + 2] = lt; E.a[e * 4 + 3] = pf * L;
            len = Math.sqrt((rx - x) * (rx - x) + (ry - y) * (ry - y));
            E.b[e * 4] = (H1.rand[j][2] || 0) * weich(0.5, 1, rr); E.b[e * 4 + 1] = len * L; E.b[e * 4 + 2] = 0; E.b[e * 4 + 3] = lz;
            E.f[e * 2] = xx * L; E.f[e * 2 + 1] = yy * L; E.v[e] = H.klemm(pf / 1.25, 0, 1);
          }
        }
        normalen(E, NB);
        /* Stiel und Mittelader als Rohr: es ragt unten aus dem Blatt und oben ein wenig */
        var ges = stiel + L * (gefiedert && a.fieder.ende ? 1 : 0.985), c, sn, rad, ent;
        for (j = 0; j <= M.rl; j++) {
          s = ges * Math.pow(j / M.rl, 0.92); weg(s, o); y = (s - stiel) / L;
          rad = y < 0 ? a.dick * (1 + 0.55 * Math.pow(1 - s / stiel, 5)) : a.dick * (0.92 - 0.8 * Math.pow(y, 0.72)); ent = y < 0 ? 0 : -rad * 0.62 * weich(0, 0.05, y);
          for (r = 0; r <= M.rr; r++, e++) {
            c = Math.cos(r / M.rr * Math.PI * 2); sn = Math.sin(r / M.rr * Math.PI * 2);
            E.p[e * 3] = c * rad; E.p[e * 3 + 1] = o[0] - Math.sin(o[2]) * (sn * rad + ent); E.p[e * 3 + 2] = o[1] + Math.cos(o[2]) * (sn * rad + ent);
            E.n[e * 3] = c; E.n[e * 3 + 1] = -Math.sin(o[2]) * sn; E.n[e * 3 + 2] = Math.cos(o[2]) * sn;
            E.a[e * 4] = 0; E.a[e * 4 + 1] = 1; E.a[e * 4 + 2] = 0; E.a[e * 4 + 3] = s - stiel; E.b[e * 4] = 1 - weich(-0.02, 0.45, y); E.b[e * 4 + 1] = 1; E.b[e * 4 + 2] = 1; E.b[e * 4 + 3] = 0;
            E.f[e * 2] = c * 0.1; E.f[e * 2 + 1] = s; E.v[e] = H.klemm(y / 1.25, 0, 1);
          }
        }
        return (vorrat[key] = E);
      }
      /** Glatte Normalen: Ecken an derselben flachen Stelle teilen sich eine Normale (die Felder haben eigene Ecken) */
      function normalen(E, bis) {
        var ix = index.array, p = E.p, nn = E.n, m = new Map(), i, a, b, c, ux, uy, uz, vx, vy, vz, x, y, z, k, l, s;
        for (i = 0; i < 30 * n * (R - 1) * 6; i += 3) {
          a = ix[i] * 3; b = ix[i + 1] * 3; c = ix[i + 2] * 3;
          ux = p[b] - p[a]; uy = p[b + 1] - p[a + 1]; uz = p[b + 2] - p[a + 2]; vx = p[c] - p[a]; vy = p[c + 1] - p[a + 1]; vz = p[c + 2] - p[a + 2];
          x = uy * vz - uz * vy; y = uz * vx - ux * vz; z = ux * vy - uy * vx;
          nn[a] += x; nn[a + 1] += y; nn[a + 2] += z; nn[b] += x; nn[b + 1] += y; nn[b + 2] += z; nn[c] += x; nn[c + 1] += y; nn[c + 2] += z;
        }
        for (i = 0; i < bis; i++) { k = Math.round((E.f[i * 2] + 4) * 3000) * 40000 + Math.round((E.f[i * 2 + 1] + 4) * 3000); s = m.get(k); if (!s) m.set(k, s = [0, 0, 0]); s[0] += nn[i * 3]; s[1] += nn[i * 3 + 1]; s[2] += nn[i * 3 + 2]; }
        for (i = 0; i < bis; i++) { k = Math.round((E.f[i * 2] + 4) * 3000) * 40000 + Math.round((E.f[i * 2 + 1] + 4) * 3000); s = m.get(k); l = Math.sqrt(s[0] * s[0] + s[1] * s[1] + s[2] * s[2]); if (l < 1e-12) { nn[i * 3] = 0; nn[i * 3 + 1] = 0; nn[i * 3 + 2] = 1; } else { nn[i * 3] = s[0] / l; nn[i * 3 + 1] = s[1] / l; nn[i * 3 + 2] = s[2] / l; } }
      }

      /* ---------- 3 · Material: Adern, Netz, Relief und Durchlicht ---------- */
      function lin(f) { return new T.Color(f).convertSRGBToLinear(); }
      /** Laubblatt im Gegenlicht. Werte je Ecke wie in `form`. Auf Stufe 0 Licht je Ecke und ohne Relief. */
      function laub(o) {
        var einfach = q.stufe === 0, tx = H.textur('blatt'), m;
        tx.repeat.set(1, 1);
        if (einfach) m = new T.MeshLambertMaterial({ color: 0xffffff, side: T.DoubleSide, map: tx });
        else { m = new T.MeshStandardMaterial({ color: 0xffffff, side: T.DoubleSide, map: tx, roughness: 0.46, metalness: 0 }); m.envMapIntensity = 0.8; }
        m.extensions = { derivatives: true };
        var u = m.userData.u = {
          gsOben: { value: lin(o.oben) }, gsUnten: { value: lin(o.unten) }, gsAder: { value: lin(o.ader) }, gsLicht: { value: lin(o.durch) }, gsStiel: { value: lin(o.stielF) },
          gsSaum: { value: 0 }, gsPuls: { value: new T.Vector4(0, 0, 0, 0) }, gsZeit: { value: 0 }, gsTiefe: { value: o.tiefe === undefined ? 1 : o.tiefe }
        };
        m.onBeforeCompile = function (sh) {
          for (var k in u) if (Object.prototype.hasOwnProperty.call(u, k)) sh.uniforms[k] = u[k];
          sh.vertexShader = sh.vertexShader
            .replace('#include <common>', '#include <common>\nattribute vec4 gsA;\nattribute vec4 gsB;\nattribute vec2 gsF;\nvarying vec4 gsAv;\nvarying vec4 gsBv;\nvarying vec2 gsFv;')
            .replace('#include <begin_vertex>', '#include <begin_vertex>\ngsAv = gsA; gsBv = gsB; gsFv = gsF * 1.15;');
          var fs = sh.fragmentShader
            .replace('#include <common>', '#include <common>\nvarying vec4 gsAv;\nvarying vec4 gsBv;\nvarying vec2 gsFv;\n' +
              'uniform vec3 gsOben;\nuniform vec3 gsUnten;\nuniform vec3 gsAder;\nuniform vec3 gsLicht;\nuniform vec3 gsStiel;\nuniform float gsSaum;\nuniform vec4 gsPuls;\nuniform float gsZeit;\nuniform float gsTiefe;\nvec3 gsDurch;\nvec3 gsGluehen;\nfloat gsRau;')
            .replace('#include <map_pars_fragment>', '#include <map_pars_fragment>\n' +
              /* Hauptader und Leiter als 0…1 */
              'float gsHaupt( vec4 a ) { float e = fwidth( a.x ); return 1.0 - smoothstep( a.y * 0.55 - e * 0.5, a.y * 1.05 + e, a.x ); }\n' +
              'float gsLeiter( vec4 a, float kraft ) { float f = 0.5 - abs( fract( a.z ) - 0.5 ), e = fwidth( a.z ), b = mix( 0.022, 0.045, kraft ); return ( 1.0 - smoothstep( b * 0.4, b * 0.6 + b + e, f ) ) * clamp( 1.4 - e * 3.0, 0.0, 1.0 ); }\n' +
              /* Hoehe der Oberseite: Adern liegen vertieft, dazwischen woelbt sich das Blatt */
              'float gsHoehe( vec4 a, float kraft, vec2 uv ) { float f = fract( a.z ) - 0.5, r = 0.5 - abs( f ); return -0.022 * exp( -a.x * a.x / ( a.y * a.y * 2.4 ) ) - mix( 0.0035, 0.012, kraft ) * exp( -r * r * 260.0 ) + mix( 0.004, 0.02, kraft ) * ( 1.0 - 4.0 * f * f ) + 0.0085 * texture2D( map, uv ).g; }')
            .replace('#include <map_fragment>',
              'float gsVorn = gl_FrontFacing ? 1.0 : 0.0;\n' +
              'float gsN = texture2D( map, gsFv ).g, gsG = texture2D( map, gsFv * 0.17 + 0.31 ).g;\n' +
              'float gsH = gsHaupt( gsAv ) * ( 1.0 - gsBv.z ), gsQ = gsLeiter( gsAv, gsBv.w ) * ( 1.0 - gsH ) * ( 1.0 - gsBv.z );\n' +
              'float gsK = 1.0 - smoothstep( 0.0, 0.035, gsBv.y ), gsStielM = gsBv.z;\n' +
              'vec3 gsC = mix( gsUnten * 0.8, gsOben * 0.72, gsVorn ) * ( 0.5 + 0.62 * gsG );\n' +
              'float gsM = 1.0 - smoothstep( 0.56, 0.86, gsN );\n' +                          // die feinsten Maschen: hell, denn dort fehlt das Blattgruen
              'gsC *= mix( 0.74, 1.0, smoothstep( 0.0, 0.1, gsAv.x ) ) * ( 1.0 - 0.10 * gsM );\n' +
              'gsC = mix( gsC, gsAder, gsM * 0.2 );\n' +
              'gsC = mix( gsC, gsAder, gsQ * mix( 0.15, 0.5, gsBv.w ) * ( 0.35 + 0.9 * gsG ) );\n' +
              'gsC = mix( gsC, gsAder, gsH * 0.86 );\n' +
              'gsC = mix( gsC, gsLicht * 0.8, gsK * 0.3 );\n' +
              'gsC = mix( gsC, mix( gsAder * 0.62, gsStiel, gsBv.x ) * ( 0.7 + 0.35 * gsN ), gsStielM );\n' +
              /* Durchlicht: duenne Stellen und der Rand lassen mehr durch, dicke Adern weniger, das feine Netz bleibt hell */
              'gsDurch = gsLicht * ( 0.18 + 0.42 * gsG * gsG + 0.34 * gsM + 0.3 * gsQ + 0.55 * gsK ) * mix( 0.7, 1.0, smoothstep( 0.0, 0.12, gsAv.x ) ) * ( 1.0 - 0.3 * gsH ) * ( 1.0 - 0.94 * gsStielM );\n' +
              /* Rand in der Ansicht „Blattrand“: Spitzen warm, Buchten kuehl */
              'float gsS = gsSaum * ( 1.0 - smoothstep( 0.012, 0.055, gsBv.y ) ) * ( 1.0 - gsStielM );\n' +
              'vec3 gsT = mix( vec3( 0.02, 0.30, 0.52 ), vec3( 0.95, 0.40, 0.03 ), smoothstep( 0.1, 0.72, gsBv.x ) );\n' +
              'gsC = mix( gsC, gsT, gsS * 0.85 ); gsDurch *= 1.0 - 0.8 * gsS; gsGluehen = gsS * gsT * 0.55;\n' +
              /* Wasser und Zucker als Welle in den Adern */
              'float gsW = max( gsH, max( gsQ * 0.6, gsStielM ) );\n' +
              'float gsP1 = pow( 0.5 + 0.5 * sin( gsAv.w * 5.2 - gsZeit * 2.6 ), 6.0 ), gsP2 = pow( 0.5 + 0.5 * sin( gsAv.w * 4.1 + gsZeit * 1.7 + 1.5 ), 6.0 );\n' +
              'gsGluehen += gsW * ( gsP1 * gsPuls.x * vec3( 0.12, 0.5, 0.95 ) + gsP2 * gsPuls.y * vec3( 1.0, 0.5, 0.1 ) );\n' +
              'diffuseColor.rgb = gsC;\n' +
              'gsRau = mix( 0.72, 0.42, gsVorn ) + 0.12 * gsH + 0.2 * gsStielM;')
            .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += gsGluehen;');
          if (einfach) fs = fs.replace('#include <aomap_fragment>', 'reflectedLight.directDiffuse += ( gl_FrontFacing ? vLightBack : vLightFront ) * gsDurch * RECIPROCAL_PI;\n#include <aomap_fragment>');
          else fs = fs
            .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp( gsRau, 0.05, 1.0 );')
            .replace('#include <normal_fragment_maps>',
              '#include <normal_fragment_maps>\n{\n' +
              'float gsKr = gsBv.w, gsGl = 1.0 - gsBv.z; vec4 gsAx = dFdx( gsAv ), gsAy = dFdy( gsAv ); vec2 gsFx = dFdx( gsFv ), gsFy = dFdy( gsFv );\n' +
              'float gsH0 = gsHoehe( gsAv, gsKr, gsFv ); vec2 gsDh = vec2( gsHoehe( gsAv + gsAx, gsKr, gsFv + gsFx ) - gsH0, gsHoehe( gsAv + gsAy, gsKr, gsFv + gsFy ) - gsH0 ) * gsGl * gsTiefe * ( gl_FrontFacing ? 1.0 : - 1.0 );\n' +
              'vec3 gsPx = dFdx( - vViewPosition ), gsPy = dFdy( - vViewPosition ), gsR1 = cross( gsPy, normal ), gsR2 = cross( normal, gsPx );\n' +
              'float gsD = dot( gsPx, gsR1 );\n' +
              'vec3 gsGr = sign( gsD ) * ( gsDh.x * gsR1 + gsDh.y * gsR2 );\n' +
              'normal = normalize( abs( gsD ) * normal - gsGr );\n}')
            .replace('#include <lights_fragment_end>',
              '#include <lights_fragment_end>\n#if NUM_DIR_LIGHTS > 0\n#pragma unroll_loop_start\nfor ( int i = 0; i < NUM_DIR_LIGHTS; i ++ ) {\n' +
              'reflectedLight.directDiffuse += saturate( dot( - normal, directionalLights[ i ].direction ) ) * directionalLights[ i ].color * gsDurch;\n}\n#pragma unroll_loop_end\n#endif');
          sh.fragmentShader = fs;
        };
        m.customProgramCacheKey = function () { return 'gs-laub-' + (einfach ? 0 : 1); };
        return m;
      }

      /* ---------- 4 · Das Blatt: ein Netz, das von Form zu Form fliesst ---------- */
      var K0 = M.knoten, start = form('buche', ''), blattG = new T.Group(); blattG.position.copy(K0); blattG.rotation.set(0.06, -0.34, 0.05); g.add(blattG);
      var blattGeo = new T.BufferGeometry();
      var bp = new T.BufferAttribute(start.p.slice(), 3), bn = new T.BufferAttribute(start.n.slice(), 3), ba = new T.BufferAttribute(start.a.slice(), 4), bb = new T.BufferAttribute(start.b.slice(), 4), bf = new T.BufferAttribute(start.f.slice(), 2);
      [bp, bn, ba, bb, bf].forEach(function (x) { x.setUsage(T.DynamicDrawUsage); });
      blattGeo.setAttribute('position', bp); blattGeo.setAttribute('normal', bn); blattGeo.setAttribute('gsA', ba); blattGeo.setAttribute('gsB', bb); blattGeo.setAttribute('gsF', bf); blattGeo.setAttribute('uv', new T.BufferAttribute(new Float32Array(NE * 2), 2)); blattGeo.setIndex(index);
      var blattMat = laub(ARTEN.buche), blatt = new T.Mesh(blattGeo, blattMat); blatt.frustumCulled = false; blatt.castShadow = true; blatt.receiveShadow = false; blattG.add(blatt);
      /* Uebergang. Verwandte Formen fliessen ineinander (vom Grund zur Spitze). Bei anderem Bauplan (Ahorn: Adern am Blattgrund verzweigt)
         faltet sich das Blatt laengs zusammen wie in der Knospe und geht in der neuen Form wieder auf: sonst risse es an der Mittelader. */
      var U = { t: 0.5, falten: true, alt: start, nach: start, p: start.p.slice(), n: start.n.slice(), a: start.a.slice(), b: start.b.slice(), f: start.f.slice() };
      function formZu(E, sofort) {
        if (U.nach === E && !sofort) return;
        U.p.set(bp.array); U.n.set(bn.array); U.a.set(ba.array); U.b.set(bb.array); U.f.set(bf.array);
        U.falten = !!E.art.eltern !== !!U.nach.art.eltern; U.nach = E; U.t = sofort ? 1 : 0; if (sofort) setzeForm(1);
      }
      function setzeForm(t) {
        var E = U.nach, v = E.v, i, i2, i3, i4, k, m, c, s, x, vor, P = bp.array, N1 = bn.array, A1 = ba.array, B1 = bb.array, F1 = bf.array, Q, S1;
        if (U.falten && t < 1) {
          vor = t < 0.5; Q = vor ? U : E; c = vor ? 1 - t * 2 : t * 2 - 1; c = 0.05 + 0.95 * c * c * (3 - 2 * c); s = Math.sqrt(1 - c * c); S1 = Q.n;
          for (i = 0; i < NE; i++) {
            i3 = i * 3; x = Q.p[i3]; P[i3] = x * c; P[i3 + 1] = Q.p[i3 + 1]; P[i3 + 2] = Q.p[i3 + 2] + (x < 0 ? -x : x) * s * 0.9; k = i < NB ? (x > 0 ? -s : s) : 0;
            N1[i3] = S1[i3] * c + k; N1[i3 + 1] = S1[i3 + 1]; N1[i3 + 2] = S1[i3 + 2] * (i < NB ? c : 1) + 0.02;
          }
          A1.set(Q.a); B1.set(Q.b); F1.set(Q.f);
        } else for (i = 0; i < NE; i++) {
          k = t * 1.5 - v[i] * 0.5; k = k < 0 ? 0 : k > 1 ? 1 : k; k = k * k * (3 - 2 * k); m = 1 - k; i2 = i * 2; i3 = i * 3; i4 = i * 4;
          P[i3] = U.p[i3] * m + E.p[i3] * k; P[i3 + 1] = U.p[i3 + 1] * m + E.p[i3 + 1] * k; P[i3 + 2] = U.p[i3 + 2] * m + E.p[i3 + 2] * k;
          N1[i3] = U.n[i3] * m + E.n[i3] * k; N1[i3 + 1] = U.n[i3 + 1] * m + E.n[i3 + 1] * k; N1[i3 + 2] = U.n[i3 + 2] * m + E.n[i3 + 2] * k;
          A1[i4] = U.a[i4] * m + E.a[i4] * k; A1[i4 + 1] = U.a[i4 + 1] * m + E.a[i4 + 1] * k; A1[i4 + 2] = U.a[i4 + 2] * m + E.a[i4 + 2] * k; A1[i4 + 3] = U.a[i4 + 3] * m + E.a[i4 + 3] * k;
          B1[i4] = U.b[i4] * m + E.b[i4] * k; B1[i4 + 1] = U.b[i4 + 1] * m + E.b[i4 + 1] * k; B1[i4 + 2] = U.b[i4 + 2] * m + E.b[i4 + 2] * k; B1[i4 + 3] = U.b[i4 + 3] * m + E.b[i4 + 3] * k;
          F1[i2] = U.f[i2] * m + E.f[i2] * k; F1[i2 + 1] = U.f[i2 + 1] * m + E.f[i2 + 1] * k;
        }
        bp.needsUpdate = bn.needsUpdate = ba.needsUpdate = bb.needsUpdate = bf.needsUpdate = true;
      }
      function formTakt(dt) { if (U.t >= 1) return; U.t = Math.min(1, U.t + dt / (U.falten ? 1.7 : 1.3)); setzeForm(U.t); }

      /* ---------- 5 · Zweig, Achselknospen, Nebenblaetter ---------- */
      var RAND = { mitte: [0, 0], halb: [2.1, 4], weich: 0.9 };
      var zweigG = new T.Group(); g.add(zweigG);
      var zweigMat = H.rand(H.haut({ art: 'pilzhaut', farbe: '#9a8560', rau: 0.72, mass: [2, 10], relief: 0.01, glanz: 0.35 }), RAND);
      var zweigBahn = H.bahn([V(-3.2, -1.94, -0.36), V(-1.5, -1.7, -0.26), V(-0.5, -1.58, -0.2), V(0, K0.y - 0.045, K0.z - 0.06), V(0.55, -1.44, -0.24), V(1.7, -1.3, -0.36), V(3.2, -1.06, -0.5)]);
      var zweigGeo = H.rohr(zweigBahn, function (u) { var d = Math.abs(u - 0.5); return 0.1 - 0.03 * u + 0.036 * Math.exp(-d * d * 900); }, { lang: q.seg(84), rund: q.seg(14), kappen: false });
      var poren = [zweigGeo], P0 = V(0, 0, 0);
      for (i = 0; i < 26; i++) {                                                     // Korkporen: kleine helle Laengsstriche auf der Rinde
        var pu = 0.16 + 0.68 * (i + rnd()) / 26, pw = rnd() * 6.283, pr = 0.1 - 0.03 * pu + 0.036 * Math.exp(-(pu - 0.5) * (pu - 0.5) * 900); zweigBahn.getPointAt(pu, P0);
        poren.push(H.faerbe(H.lege(new T.SphereGeometry(1, 5, 3), P0.x, P0.y + Math.cos(pw) * pr * 0.985, P0.z + Math.sin(pw) * pr * 0.985, 0.017 + rnd() * 0.012, 0.007, 0.007, 0, 0, 0.12), '#e9dcc0'));
      }
      H.faerbe(zweigGeo, '#ffffff');
      zweigMat.vertexColors = true;
      var zweig = new T.Mesh(H.zusammen(poren), zweigMat); zweig.castShadow = zweig.receiveShadow = true; zweigG.add(zweig);

      /* Knospe als Einheitskoerper (Hoehe 1, Radius 1): Kern und Schuppen [Winkel, unten, oben, halbe Breite] */
      function profilR(y) { return y < 0.3 ? 0.55 + 0.45 * Math.sin(y / 0.3 * Math.PI / 2) : Math.pow(Math.max(0, 1 - Math.pow((y - 0.3) / 0.7, 1.7)), 0.85) + 0.02; }
      function knospe(schuppen, form) {
        var pr = form || profilR, prof = [], y, l = [], i, u, v, nu = q.seg(8), nv2 = q.seg(8), c = new T.Color();
        for (y = 0; y <= 12; y++) prof.push([pr(y / 12) * 0.96, y / 12]);
        l.push(H.faerbe(H.drehform(prof, { seg: q.seg(16), glatt: 0 }), '#d8cdb4'));
        for (i = 0; i < schuppen.length; i++) {
          var s = schuppen[i], gs = new T.PlaneGeometry(1, 1, nu, nv2), p = gs.attributes.position, f = new Float32Array(p.count * 3), hoehe, ww, rr;
          for (k = 0; k < p.count; k++) {
            u = p.getX(k) * 2; v = p.getY(k) + 0.5; hoehe = s[1] + (s[2] - s[1]) * v; ww = s[0] + u * s[3] * Math.pow(Math.max(0, 1 - Math.pow(v, 2.4)), 0.6);
            rr = pr(hoehe) * (1.0 + 0.012 * (schuppen.length - i) / schuppen.length) + 0.05 * (1 - Math.pow(Math.abs(u), 3)) * (0.5 + 0.5 * v) + 0.02;
            p.setXYZ(k, Math.sin(ww) * rr, hoehe, Math.cos(ww) * rr);
            c.setRGB(1, 1, 1).multiplyScalar(0.78 + 0.22 * v - 0.32 * Math.pow(Math.abs(u), 6) + (v > 0.86 ? 0.25 : 0)); f[k * 3] = c.r; f[k * 3 + 1] = c.g; f[k * 3 + 2] = c.b;
          }
          gs.setAttribute('color', new T.BufferAttribute(f, 3)); gs.computeVertexNormals(); l.push(gs);
        }
        return H.zusammen(l);
      }
      var viele = [], paare = [], esche = [];
      for (i = 0; i < 15; i++) viele.push([i * 2.399, Math.max(0, 0.04 + i * 0.045), 0.3 + i * 0.046, 0.95 - i * 0.025]);
      viele.reverse();
      for (i = 3; i >= 0; i--) for (j = 0; j < 2; j++) paare.push([(i % 2) * Math.PI / 2 + j * Math.PI, 0, 0.42 + i * 0.19, 1.25 - i * 0.1]);
      for (i = 1; i >= 0; i--) for (j = 0; j < 2; j++) esche.push([(i % 2) * Math.PI / 2 + j * Math.PI, 0, 0.72 + i * 0.26, 1.45]);
      var KNOSPEN = {
        viele: knospe(viele), paare: knospe(paare), kappe: knospe([[0, 0, 0.98, 1.9]]), esche: knospe(esche, function (y) { return y < 0.25 ? 0.8 + 0.2 * Math.sin(y / 0.25 * Math.PI / 2) : Math.pow(Math.max(0, 1 - Math.pow((y - 0.25) / 0.75, 1.35)), 0.9) + 0.03; })
      };
      var knospenMat = H.haut({ art: 'faser', farbe: '#8a5a34', rau: 0.5, doppelt: true, ecken: true, relief: 0.004, glanz: 0.6 });
      var knospeG = new T.Group(), gegenG = new T.Group(), knospen = {}, gegenKnospen = {};
      knospeG.position.set(0.085, K0.y + 0.055, K0.z + 0.03); knospeG.rotation.set(0.22, 0, -0.62); zweigG.add(knospeG);
      gegenG.position.set(0.02, K0.y - 0.13, K0.z - 0.02); zweigG.add(gegenG);
      Object.keys(KNOSPEN).forEach(function (x) {
        var a = knospen[x] = new T.Mesh(KNOSPEN[x], knospenMat), b = gegenKnospen[x] = new T.Mesh(KNOSPEN[x], knospenMat); a.scale.setScalar(1e-4); b.scale.setScalar(1e-4); a.castShadow = true;
        b.rotation.set(0.1, 0, -2.45); b.position.set(0.06, -0.02, 0.02); a.userData.z = [1e-4, 1e-4]; b.userData.z = [1e-4, 1e-4]; knospeG.add(a); gegenG.add(b);
      });
      /* gegenstaendige Arten: Stiel des zweiten Blatts am selben Knoten, sein Blatt liegt ausserhalb des Bildes */
      var gegenMat = H.haut({ art: 'faser', farbe: '#a86a4c', rau: 0.6, relief: 0.004 });
      var gegenStiel = new T.Mesh(H.rohr(H.bahn([V(0, 0.02, 0), V(-0.04, -0.3, 0.1), V(-0.16, -0.9, 0.16), V(-0.4, -1.9, 0.05)]), function (u) { return 0.028 + 0.02 * Math.exp(-u * 14); }, { lang: q.seg(24), rund: q.seg(9) }), gegenMat);
      gegenG.add(gegenStiel); gegenG.scale.setScalar(1e-4);

      /* Nebenblaetter: ein Paar am Grund des Stiels */
      var nbUmriss = [[0, 0], [0.1, 0.05], [0.17, 0.25], [0.16, 0.5], [0.09, 0.78], [0, 1], [-0.09, 0.78], [-0.16, 0.5], [-0.17, 0.25], [-0.1, 0.05]];
      function nbTeil(seite) { return H.lege(H.blech(linie(nbUmriss.concat([nbUmriss[0]]), 3).x.map(function (x, i, l) { return i; }).slice(0, -1).map((function (l) { return function (i) { return [l.x[i], l.y[i]]; }; })(linie(nbUmriss.concat([nbUmriss[0]]), 3))), { teilung: 1, woelbung: 0.5, bogen: 0.28 }), seite * 0.05, 0.02, 0.05, 1, 1, 1, 0.35, seite * 0.5, -seite * 0.62); }
      var nbMat = H.haut({ art: 'faser', farbe: '#a7b866', rau: 0.6, doppelt: true, relief: 0.006, leuchten: '#5a5a20', leuchtkraft: 0.08 }), nbG = new T.Mesh(H.zusammen([nbTeil(1), nbTeil(-1)]), nbMat);
      nbG.position.set(0, K0.y + 0.0, K0.z + 0.02); nbG.scale.setScalar(1e-4); nbG.userData.z = [1e-4, 1e-4]; zweigG.add(nbG);

      /* Koerper am Knoten je Art: Knospe [Bauform, halbe Dicke, Laenge, Farbe], Nebenblaetter [Breite, Laenge, Farbe] oder null, gegenstaendig, Zweigfarbe */
      var KNOTEN = {
        buche: { k: ['viele', 0.05, 0.42, '#a06a3c'], nb: [0.26, 0.46, '#c09a6c'], gegen: 0, z: '#8d8069' },
        linde: { k: ['paare', 0.075, 0.2, '#a34a35'], nb: [0.72, 0.36, '#b9c274'], gegen: 0, z: '#8f7350' },
        weide: { k: ['kappe', 0.042, 0.19, '#b98a4a'], nb: [0.36, 0.26, '#a9ba78'], gegen: 0, z: '#a39355' },
        eiche: { k: ['viele', 0.07, 0.17, '#9a6a3e'], nb: [0.2, 0.34, '#b08d5e'], gegen: 0, z: '#8b8570' },
        ahorn: { k: ['paare', 0.07, 0.19, '#9c4f34'], nb: null, gegen: 1, z: '#9a8a68' },
        esche: { k: ['esche', 0.09, 0.17, '#2b2623'], nb: null, gegen: 1, z: '#93967f' },
        kastanie: { k: ['paare', 0.11, 0.31, '#7d3f22'], nb: null, gegen: 1, z: '#95846a' },
        muster: { k: ['viele', 0.055, 0.24, '#9a6a3e'], nb: [0.5, 0.34, '#b3c07a'], gegen: 0, z: '#94825f' },
        fichte: { k: ['viele', 0.05, 0.02, '#9a6a3e'], nb: null, gegen: 0, z: '#a3743f' }
      };

      /* ---------- 6 · Fichtentrieb: viele Nadeln auf kleinen Nadelkissen ---------- */
      var fichteG = new T.Group(); fichteG.position.copy(K0); g.add(fichteG);
      var FN = [96, 168, 236][q.stufe], FL = 2.8, nadelDaten = [], fBahn = H.bahn([V(0, 0, 0), V(0.05, 0.5, 0.12), V(-0.02, 1.35, 0.2), V(-0.1, FL, 0.05)]);
      var fichteMat = H.haut({ art: 'faser', farbe: '#8a5524', rau: 0.75, mass: [2, 5], relief: 0.01 });
      var fStamm = new T.Mesh(H.rohr(fBahn, function (u) { return 0.062 - 0.03 * u; }, { lang: q.seg(40), rund: q.seg(10) }), fichteMat); fStamm.castShadow = true; fichteG.add(fStamm);
      /** Eine Fichtennadel: vierkantig, leicht gebogen, spitz, rundum gleich gruen. Laenge 1 entlang Y. gsF = quer ueber die Seite (−1…1), Weg */
      var nadelGeo = (function () {
        var l = q.stufe === 0 ? 4 : 7, pos = [], nor = [], col = [], quer = [], idx = [], i, j, k, t, r, z, a, b, c = new T.Color(), gr = lin('#3f7d37'), fuss = lin('#8d7a3c');
        for (k = 0; k < 4; k++) for (i = 0; i <= l; i++) for (j = 0; j < 2; j++) {
          t = i / l; r = 0.034 * Math.pow(1 - Math.pow(t, 5), 0.5) * (i ? 1 : 0.5) + 0.002; a = (k + j) * Math.PI / 2 + Math.PI / 4; b = (k + 0.5) * Math.PI / 2 + Math.PI / 4; z = 0.16 * t * t;
          pos.push(Math.cos(a) * r * 0.92, t, Math.sin(a) * r + z); nor.push(Math.cos(b), 0, Math.sin(b)); quer.push(j * 2 - 1, t);
          c.copy(i ? gr : fuss).multiplyScalar(0.8 + 0.4 * t); col.push(c.r, c.g, c.b);
        }
        for (k = 0; k < 4; k++) for (i = 0; i < l; i++) { a = k * (l + 1) * 2 + i * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
        var ge = new T.BufferGeometry(); ge.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); ge.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); ge.setAttribute('color', new T.Float32BufferAttribute(col, 3));
        ge.setAttribute('gsF', new T.Float32BufferAttribute(quer, 2)); ge.setIndex(idx); return ge;
      })();
      var nadelMat = q.stufe === 0 ? new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }) : new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: 0.44, metalness: 0 });
      nadelMat.onBeforeCompile = function (sh) {                              // je Seite zwei feine Punktreihen: die Spaltoeffnungen. Aus der Ferne verschwinden sie
        sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 gsF;\nvarying vec2 gsFv;').replace('#include <begin_vertex>', '#include <begin_vertex>\ngsFv = gsF;');
        sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 gsFv;').replace('#include <color_fragment>', '#include <color_fragment>\n{\n' +
          'float gsQ = abs( abs( gsFv.x ) - 0.34 ), gsE = fwidth( gsFv.x ), gsY = fract( gsFv.y * 78.0 + step( 0.0, gsFv.x ) * 0.5 ), gsW = fwidth( gsFv.y * 78.0 );\n' +
          'float gsP = ( 1.0 - smoothstep( 0.045, 0.085 + gsE, gsQ ) ) * mix( smoothstep( 0.16, 0.3, gsY ) * ( 1.0 - smoothstep( 0.7, 0.84, gsY ) ), 0.5, clamp( gsW * 1.6, 0.0, 1.0 ) ) * smoothstep( 0.05, 0.1, gsFv.y ) * ( 1.0 - smoothstep( 0.9, 0.97, gsFv.y ) );\n' +
          'diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.55, 0.70, 0.50 ), gsP * 0.6 * clamp( 1.5 - gsE * 3.0, 0.0, 1.0 ) );\n' +
          'diffuseColor.rgb *= 1.0 - 0.28 * smoothstep( 0.72, 1.0, abs( gsFv.x ) );\n}');
      };
      nadelMat.customProgramCacheKey = function () { return 'gs-nadel-' + (q.stufe === 0 ? 0 : 1); };
      var nadeln = new T.InstancedMesh(nadelGeo, nadelMat, FN); nadeln.frustumCulled = false; nadeln.castShadow = true; fichteG.add(nadeln);
      /* Nadelkissen: der braune Hoecker unter jeder Nadel. Ganz unten sind die Nadeln abgefallen, die Hoecker stehen noch */
      var kissenGeo = H.lege(new T.CylinderGeometry(0.6, 1, 1, 6, 1), 0, 0.5, 0), KN = FN + [10, 16, 22][q.stufe];
      (function () { var p = kissenGeo.attributes.position, n = kissenGeo.attributes.normal, f = new Float32Array(p.count * 3), i, c = new T.Color(), seite = lin('#8a5426'), oben = lin('#c99a62'); for (i = 0; i < p.count; i++) { c.copy(n.getY(i) > 0.9 ? oben : seite); if (p.getY(i) < 0.1) c.multiplyScalar(0.8); f[i * 3] = c.r; f[i * 3 + 1] = c.g; f[i * 3 + 2] = c.b; } kissenGeo.setAttribute('color', new T.BufferAttribute(f, 3)); })();
      var kissen = new T.InstancedMesh(kissenGeo, H.haut({ art: null, farbe: '#ffffff', rau: 0.8, ecken: true, glanz: 0.3 }), KN); kissen.frustumCulled = false; fichteG.add(kissen);
      var sm = new T.Matrix4(), sq = new T.Quaternion(), sq2 = new T.Quaternion(), sp = V(0, 0, 0), ss2 = V(1, 1, 1), st2 = V(0, 0, 0), auf = V(0, 1, 0);
      for (i = 0; i < KN; i++) {                                             // von unten nach oben; die ersten (KN − FN) sind Hoecker ohne Nadel
        var nu = 0.035 + 0.955 * i / (KN - 1), nw = i * 2.39996, nt = fBahn.getTangentAt(Math.min(1, nu)).clone(), nl = (0.52 + 0.06 * rnd()) * (nu > 0.86 ? 1 - (nu - 0.86) * 4.6 : 1) * (nu < 0.2 ? 0.8 : 1);
        fBahn.getPointAt(nu, sp); var ax = V(Math.cos(nw), 0, Math.sin(nw)); ax.addScaledVector(nt, -ax.dot(nt)).normalize();
        var steil = 0.5 + 0.75 * nu * nu * nu + 0.16 * (rnd() - 0.5), ri = ax.clone().multiplyScalar(Math.cos(steil)).addScaledVector(nt, Math.sin(steil)).normalize();
        nadelDaten.push({ p: sp.clone().addScaledVector(ax, 0.054 - 0.028 * nu), r: ri, a: ax.clone(), l: nl, u: nu });
      }
      var nx = V(0, 0, 0), ny = V(0, 0, 0), nz = V(0, 0, 0), ohne = KN - FN;
      function nadelLage(k) {                                              // k 0…1: der Trieb waechst von unten nach oben
        for (var i = 0; i < KN; i++) {
          var d = nadelDaten[i], s = H.gleiten((k * 1.45 - d.u) / 0.45);
          ny.copy(d.r); nz.copy(d.a).multiplyScalar(-1).addScaledVector(ny, d.a.dot(ny)).normalize(); nx.crossVectors(ny, nz);
          sm.makeBasis(nx, ny, nz); sm.scale(ss2.set(0.021 * s + 1e-5, 0.056 * s + 1e-5, 0.021 * s + 1e-5)); sm.setPosition(d.p); kissen.setMatrixAt(i, sm);
          if (i < ohne) continue;
          s *= d.l; sm.makeBasis(nx, ny, nz); sm.scale(ss2.set(s * 1.05 + 1e-5, s + 1e-5, s * 1.05 + 1e-5)); sm.setPosition(sp.copy(d.p).addScaledVector(d.r, 0.05)); nadeln.setMatrixAt(i - ohne, sm);
        }
        nadeln.instanceMatrix.needsUpdate = kissen.instanceMatrix.needsUpdate = true;
      }
      /* Endknospen am Trieb */
      var fKnospen = new T.Group(), fkMat = H.haut({ art: 'faser', farbe: '#8a4722', rau: 0.7, doppelt: true, ecken: true, relief: 0.004 }); fichteG.add(fKnospen);
      [[0, 0, 0.082, 0.26], [0.75, 0.5, 0.055, 0.15], [-0.75, -0.4, 0.055, 0.15]].forEach(function (x) { var m1 = new T.Mesh(KNOSPEN.viele, fkMat); m1.position.copy(fBahn.getPointAt(1)).add(sp.set(-x[0] * 0.05, x[0] ? -0.03 : 0, 0.02)); m1.rotation.set(x[1], 0, x[0]); m1.scale.set(x[2], x[3], x[2]); fKnospen.add(m1); });

      /* ---------- 7 · Trieb mit vielen Blaettern: die Blattstellung ---------- */
      var triebG = new T.Group(), TN = 12; triebG.position.set(0, -0.1, 0); g.add(triebG);
      /* Ein leichtes Blatt: jede dritte Spalte des Musterblatts, der Stiel als flacher Streifen */
      var kleinGeo = (function () {
        var spalten = [3, 4, 6][q.stufe], reihen = [2, 3, 4][q.stufe], pos = [], a4 = [], b4 = [], f2 = [], idx = [], s, h, j, r, o, F = flach('muster', 'glatt', 1, spalten - 1), x, y, zz, th, e, L = 0.82, st = 0.2, um;
        function raum(x, y, z) {                                          // y laeuft vom Knoten nach aussen (+Z) und neigt sich
          var s = st + y * L; th = 0.95 - 0.55 * s; return [x * L, Math.cos(1.0) * s * 1.02 - 0.30 * s * s + z * 0.8, Math.sin(1.0) * s * 1.05 + 0.02 * s * s];
        }
        for (s = 1; s >= -1; s -= 2) for (h = 0; h < 15; h++) {
          o = pos.length / 3; um = (h % 2 === 1) === (s === -1);
          for (j = 0; j <= spalten; j++) for (r = 0; r <= reihen; r++) {
            e = r / reihen; x = F.felder[h].weg[j][0] + (F.felder[h].rand[j][0] - F.felder[h].weg[j][0]) * e; y = F.felder[h].weg[j][1] + (F.felder[h].rand[j][1] - F.felder[h].weg[j][1]) * e;
            zz = raum(s * x, y, 0.24 * x - 0.02 * Math.exp(-x * 60)); pos.push(zz[0], zz[1], zz[2]);
            a4.push(x * L, 0.0125 * L, (y - x * 0.78 - x * x * 0.5) * 8 + 0.2 + s * 0.08, y * L); b4.push(0, Math.hypot(F.felder[h].rand[j][0] - x, F.felder[h].rand[j][1] - y) * L, 0, 0.75); f2.push(s * x * L * 1.6, y * L * 1.6);
          }
          for (j = 0; j < spalten; j++) for (r = 0; r < reihen; r++) { x = o + j * (reihen + 1) + r; y = x + reihen + 1; if (um) idx.push(x, y + 1, x + 1, x, y, y + 1); else idx.push(x, x + 1, y + 1, x, y + 1, y); }
        }
        var ge = new T.BufferGeometry(); ge.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); ge.setIndex(idx); ge.computeVertexNormals();
        /* Stiel dazu */
        var rs = [], rn = pos.length / 3; for (j = 0; j <= 4; j++) { zz = raum(0, (-st + (st + 0.02) * j / 4) / L, 0); rs.push(V(zz[0], zz[1] - 0.004, zz[2])); }
        var sg2 = H.rohr(H.bahn(rs), function (u) { return 0.017 - 0.005 * u; }, { lang: 5, rund: 5, kappen: false }), sc = sg2.attributes.position.count;
        var P2 = new Float32Array((rn + sc) * 3), N2 = new Float32Array((rn + sc) * 3); P2.set(ge.attributes.position.array); P2.set(sg2.attributes.position.array, rn * 3); N2.set(ge.attributes.normal.array); N2.set(sg2.attributes.normal.array, rn * 3);
        for (j = 0; j < sc; j++) { a4.push(0, 1, 0, 0); b4.push(0.6, 1, 1, 0); f2.push(0, 0); }
        for (j = 0; j < sg2.index.count; j++) idx.push(sg2.index.array[j] + rn);
        /* Normalen an den Feldgrenzen glaetten */
        var mp = new Map(), key; for (j = 0; j < rn; j++) { key = Math.round(P2[j * 3] * 2000) * 1e8 + Math.round(P2[j * 3 + 1] * 2000) * 1e4 + Math.round(P2[j * 3 + 2] * 2000); r = mp.get(key); if (!r) mp.set(key, r = [0, 0, 0]); r[0] += N2[j * 3]; r[1] += N2[j * 3 + 1]; r[2] += N2[j * 3 + 2]; }
        for (j = 0; j < rn; j++) { key = Math.round(P2[j * 3] * 2000) * 1e8 + Math.round(P2[j * 3 + 1] * 2000) * 1e4 + Math.round(P2[j * 3 + 2] * 2000); r = mp.get(key); e = Math.hypot(r[0], r[1], r[2]) || 1; N2[j * 3] = r[0] / e; N2[j * 3 + 1] = r[1] / e; N2[j * 3 + 2] = r[2] / e; }
        var aus = new T.BufferGeometry(); aus.setAttribute('position', new T.BufferAttribute(P2, 3)); aus.setAttribute('normal', new T.BufferAttribute(N2, 3)); aus.setAttribute('uv', new T.BufferAttribute(new Float32Array((rn + sc) * 2), 2));
        aus.setAttribute('gsA', new T.Float32BufferAttribute(a4, 4)); aus.setAttribute('gsB', new T.Float32BufferAttribute(b4, 4)); aus.setAttribute('gsF', new T.Float32BufferAttribute(f2, 2)); aus.setIndex(idx); ge.dispose(); sg2.dispose(); return aus;
      })();
      var triebMat = laub(ARTEN.muster), blaetter = new T.InstancedMesh(kleinGeo, triebMat, TN); blaetter.frustumCulled = false; blaetter.castShadow = true; blaetter.receiveShadow = false; triebG.add(blaetter);
      var stengelMat = H.haut({ art: 'faser', farbe: '#64803a', rau: 0.6, mass: [2, 6], relief: 0.006 }), stengel = new T.Mesh(H.lege(new T.CylinderGeometry(0.03, 0.052, 1, q.seg(14), q.stufe === 0 ? 4 : 10), 0, 0.5, 0), stengelMat); stengel.castShadow = true; triebG.add(stengel);
      /* nach unten laeuft der Staengel duenner werdend in den dunklen Grund aus: hier ist er nicht abgeschnitten, er geht weiter */
      var auslaufMat = H.haut({ art: 'faser', farbe: '#64803a', rau: 0.6, mass: [2, 6], relief: 0.006, ecken: true }); auslaufMat.transparent = true;
      var auslaufGeo = H.lege(new T.CylinderGeometry(0.052, 0.02, 1, q.seg(14), 12, true), 0, -0.5, 0);
      (function () { var p = auslaufGeo.attributes.position, f = new Float32Array(p.count * 4), i, a; for (i = 0; i < p.count; i++) { a = 1 + p.getY(i); a = a * a * (3 - 2 * a); f[i * 4] = f[i * 4 + 1] = f[i * 4 + 2] = 1; f[i * 4 + 3] = a; } auslaufGeo.setAttribute('color', new T.BufferAttribute(f, 4)); })();
      var auslauf = new T.Mesh(auslaufGeo, auslaufMat); auslauf.renderOrder = 2; triebG.add(auslauf);
      var knotenRinge = new T.InstancedMesh(new T.SphereGeometry(1, q.seg(12), q.seg(8)), stengelMat, TN), tKnospen = new T.InstancedMesh(KNOSPEN.kappe, knospenMat, TN); knotenRinge.frustumCulled = tKnospen.frustumCulled = false; triebG.add(knotenRinge); triebG.add(tKnospen);
      /* Erdscholle fuer die Rosette: ein Stueck Boden wie im Museumsmodell */
      var bodenGeo = H.lege(new T.SphereGeometry(1, q.seg(40), q.seg(20)), 0, 0, 0, 1.3, 0.34, 1.3);
      (function () { var p = bodenGeo.attributes.position, i, x, y, z, d; for (i = 0; i < p.count; i++) { x = p.getX(i); y = p.getY(i); z = p.getZ(i); d = 1 + 0.12 * H.wolke(x * 1.6, y * 2, z * 1.6, 3); if (y > 0) y *= 0.35; p.setXYZ(i, x * d, y * d + 0.05 * H.wolke(x * 4, 2, z * 4, 2), z * d); } bodenGeo.computeVertexNormals(); })();
      var bodenMat = H.haut({ art: 'boden', farbe: '#4e3a26', rau: 0.95, mass: [4, 2], relief: 0.05, glanz: 0.2 }), bodenM = new T.Mesh(bodenGeo, bodenMat); bodenM.receiveShadow = true; bodenM.position.y = -1.1; triebG.add(bodenM);

      /* je Stellung: Hoehe und Winkel jedes Blatts, Neigung, Groesse; Laenge des Staengels, Neigung des Modells, Boden */
      var STELL = {
        wechsel: { h: 3.2, y0: -1.5, kipp: 0.42, boden: 0, f: function (i, o) { var u = i / 6; o.y = i < 7 ? 0.18 + u * 0.8 : 1; o.w = Math.PI / 2 + i * Math.PI; o.g = i < 7 ? 1.42 - 0.5 * u * u : 0; o.n = -0.1 - 0.25 * u; } },
        gegen: { h: 3.2, y0: -1.5, kipp: 0.44, boden: 0, f: function (i, o) { var s = i >> 1, u = s / 4; o.y = s < 5 ? 0.18 + u * 0.8 : 1; o.w = Math.PI / 2 + (i % 2) * Math.PI + (s % 2) * Math.PI / 2; o.g = s < 5 ? 1.38 - 0.55 * u * u : 0; o.n = -0.1 - 0.25 * u; } },
        quirl: { h: 3.2, y0: -1.5, kipp: 0.44, boden: 0, f: function (i, o) { var s = Math.floor(i / 4), u = s / 2; o.y = 0.24 + u * 0.72; o.w = Math.PI / 4 + (i % 4) * Math.PI / 2 + s * 0.785; o.g = 1.36 - 0.42 * u * u; o.n = 0.05 - 0.2 * u; } },
        rosette: { h: 0.12, y0: -1.0, kipp: 0.92, boden: 1, f: function (i, o) { o.y = 0.2 + i * 0.06; o.w = 0.4 + i * 2.39996; o.g = 1.72 - i * 0.075; o.n = Math.min(0.345, 0.42 - i * 0.055); } }
      };
      var TB = []; for (i = 0; i < TN; i++) TB.push({ y: 0.2 + 0.06 * i, w: 1.57 + i * 3.14159, g: 1, n: 0, yz: 0, wz: 0, gz: 0, nz: 0 });
      var Tr = { h: 2.75, hz: 2.75, y0: -1.3, y0z: -1.3, kipp: 0.38, kippz: 0.38, boden: 0, bodenz: 0 }, tO = { y: 0, w: 0, g: 0, n: 0 };
      function triebZu(id, sofort) {
        var s = STELL[id], i, b, d; Tr.hz = s.h; Tr.y0z = s.y0; Tr.kippz = s.kipp; Tr.bodenz = s.boden;
        for (i = 0; i < TN; i++) { b = TB[i]; s.f(i, tO); b.yz = tO.y; b.gz = tO.g; b.nz = tO.n; d = (tO.w - b.w) % 6.28319; if (d > 3.14159) d -= 6.28319; if (d < -3.14159) d += 6.28319; b.wz = b.w + d; if (sofort) { b.y = b.yz; b.g = b.gz; b.n = b.nz; b.w = b.wz; } }
        if (sofort) { Tr.h = Tr.hz; Tr.y0 = Tr.y0z; Tr.kipp = Tr.kippz; Tr.boden = Tr.bodenz; }
      }
      var eY = V(0, 1, 0), eX = V(1, 0, 0);
      function triebLage(dt, t, k) {                                        // k 0…1: der Trieb waechst
        var i, b, y, r, wind;
        Tr.h = H.geh(Tr.h, Tr.hz, 3, dt); Tr.y0 = H.geh(Tr.y0, Tr.y0z, 3, dt); Tr.kipp = H.geh(Tr.kipp, Tr.kippz, 3, dt); Tr.boden = H.geh(Tr.boden, Tr.bodenz, 3.5, dt);
        triebG.rotation.set(Tr.kipp, 0, 0);
        stengel.position.y = Tr.y0; stengel.scale.set(1, Math.max(1e-3, Tr.h * H.gleiten(k * 1.3)), 1);
        auslauf.position.y = Tr.y0; auslauf.scale.set(1, Math.max(1e-3, 0.95 * k * (1 - Tr.boden)), 1); auslauf.visible = Tr.boden < 0.9;
        for (i = 0; i < TN; i++) {
          b = TB[i]; b.y = H.geh(b.y, b.yz, 3.2, dt); b.w = H.geh(b.w, b.wz, 3.2, dt); b.g = H.geh(b.g, b.gz, 3.2, dt); b.n = H.geh(b.n, b.nz, 3.2, dt);
          y = Tr.y0 + Tr.h * b.y * H.gleiten(k * 1.3); r = H.gleiten((k * 1.7 - b.y * 0.6) * 1.1) * b.g; wind = Math.sin(t * 1.1 + i * 1.7) * 0.025;
          sq.setFromAxisAngle(eY, b.w); sq2.setFromAxisAngle(eX, b.n + wind); sq.multiply(sq2); sp.set(Math.sin(b.w) * 0.035, y, Math.cos(b.w) * 0.035);
          sm.compose(sp, sq, ss2.setScalar(r + 1e-5)); blaetter.setMatrixAt(i, sm);
          sm.compose(sp.set(0, y, 0), sq, ss2.set(0.056, 0.03, 0.056).multiplyScalar(r > 0.02 ? Math.min(1, 0.4 + b.g) * (1 - 0.35 * b.y) : 1e-5)); knotenRinge.setMatrixAt(i, sm);
          sq2.setFromAxisAngle(eX, 0.32); sq.setFromAxisAngle(eY, b.w).multiply(sq2); sp.set(Math.sin(b.w) * 0.044, y + 0.028, Math.cos(b.w) * 0.044);
          sm.compose(sp, sq, ss2.set(0.026, 0.12, 0.024).multiplyScalar((r > 0.02 ? Math.min(1, r) : 1e-5) * (1 - 0.9 * Tr.boden))); tKnospen.setMatrixAt(i, sm);
        }
        blaetter.instanceMatrix.needsUpdate = knotenRinge.instanceMatrix.needsUpdate = tKnospen.instanceMatrix.needsUpdate = true;
        bodenM.scale.setScalar(Math.max(1e-3, Tr.boden * k));
      }

      /* ---------- 8 · Weiches Licht im Hintergrund: Sonnenflecken im Laub ---------- */
      var fn = [10, 16, 22][q.stufe], fp = new Float32Array(fn * 3), fc = new Float32Array(fn * 3), fz = H.zufall(77), fcol = new T.Color();
      for (i = 0; i < fn; i++) { fp[i * 3] = (fz() - 0.5) * 9; fp[i * 3 + 1] = (fz() - 0.35) * 7; fp[i * 3 + 2] = -3.2 - fz() * 2.6; fcol.setHSL(0.2 + fz() * 0.14, 0.5, 0.16 + fz() * 0.22); fc[i * 3] = fcol.r; fc[i * 3 + 1] = fcol.g; fc[i * 3 + 2] = fcol.b; }
      var fgeo = new T.BufferGeometry(); fgeo.setAttribute('position', new T.BufferAttribute(fp, 3)); fgeo.setAttribute('color', new T.BufferAttribute(fc, 3));
      var flecken = new T.Points(fgeo, new T.PointsMaterial({ size: 1.5, map: H.schein({}).material.map, vertexColors: true, transparent: true, opacity: 0.5, depthWrite: false, blending: T.AdditiveBlending, fog: false })); flecken.renderOrder = -1; flecken.frustumCulled = false; g.add(flecken);

      /* ---------- 9 · Zustand: Ziele setzen, im Bild weich nachfuehren ---------- */
      var Zs = { ansicht: 'form', bereit: false, blatt: 1, blattZ: 1, fichte: 0, fichteZ: 0, fichteAlt: -1, trieb: 0, triebZ: 0, saum: 0, saumZ: 0, gegen: 0, gegenZ: 0, knoten: 1, wasser: 0.16, wasserZ: 0.16, zucker: 0.1, zuckerZ: 0.1, senk: 0, senkZ: 0 };
      triebMat.userData.u.gsPuls = blattMat.userData.u.gsPuls; triebMat.userData.u.gsZeit = blattMat.userData.u.gsZeit;      // Wasser und Zucker laufen auch in den Blaettern am Trieb
      var bu = blattMat.userData.u, FARB = [[bu.gsOben.value, lin(ARTEN.buche.oben)], [bu.gsUnten.value, lin(ARTEN.buche.unten)], [bu.gsAder.value, lin(ARTEN.buche.ader)], [bu.gsLicht.value, lin(ARTEN.buche.durch)], [bu.gsStiel.value, lin(ARTEN.buche.stielF)], [zweigMat.color, lin(KNOTEN.buche.z)], [knospenMat.color, lin(KNOTEN.buche.k[3])], [nbMat.color, lin(KNOTEN.buche.nb[2])], [gegenMat.color, lin('#a86a4c')]];

      /** Ecke des Blattnetzes: Seite 1 rechts / 0 links, Feld h, Spalte j, Zeile r */
      function eckeNr(seite, h, j, r) { return ((seite ? 0 : 15) + h) * FELD + Math.round(j) * R + r; }
      function rohrNr(anteil, a) { return NB + Math.round(M.rl * Math.pow(anteil, 1 / 0.92)) * (M.rr + 1) + Math.round(M.rr / 4); }
      var ECKE = {}, ECKEZ = {}, FERN = 1e4, mitteR = R >> 1;
      function ecken(a, E) {                                                // welche Ecke traegt welche Marke
        var f = a.fieder ? a.fieder.felder : [1, 2, 3, 4], o = f[f.length - 1], ges = a.stiel + a.L;
        E.spitze = eckeNr(1, 14, n, R - 1);
        E.grund = a.fieder ? eckeNr(0, 2 * f[0], M.nm + 2, R - 1) : eckeNr(0, 0, n * (a.umriss ? 0.45 : 0.5), R - 1);
        E.rand = a.fieder ? eckeNr(1, 2 * o, M.nm + M.nv * 0.7, R - 1) : eckeNr(1, a.umriss ? 6 : 8, n, R - 1);
        E.seitennerv = eckeNr(0, 6, M.nm + M.nv * 0.58, a.fieder ? 1 : 0);
        E.netz = eckeNr(1, a.fieder ? 2 * f[1] + 1 : 5, M.nm + M.nv * 0.5, mitteR);
        E.spreite = eckeNr(0, a.fieder ? 2 * o + 1 : 9, M.nm + M.nv * 0.45, mitteR);
        E.unterseite = eckeNr(0, a.fieder ? 2 * f[0] + 1 : 3, M.nm + M.nv * 0.5, mitteR);
        E.mittelnerv = rohrNr((a.stiel + a.L * (a.fieder && a.fieder.ende ? 0.42 : 0.36)) / ges); E.stiel = rohrNr(a.stiel * 0.55 / ges);
      }

      /* Teile. b = Blickabstand, Winkel, Hoehe [, Versatz x, y]. wo = in welchen Ansichten es das Teil gibt: e Einzelblatt, t Trieb (Blattstellung), f Fichte */
      var TEILE = {
        spreite: { b: [3.3, 8, 10], wo: 'et' }, spitze: { b: [1.75, -14, 14, 0, -0.3], wo: 'e' }, grund: { b: [2.0, -14, 6], wo: 'e' }, rand: { b: [1.65, 10, 10], wo: 'e' }, mittelnerv: { b: [2.4, -26, 4], wo: 'e' },
        seitennerv: { b: [2.0, 14, 14], wo: 'e' }, netz: { b: [1.25, 172, 4], wo: 'e' }, stiel: { b: [2.0, 30, 6], wo: 'et' }, knospe: { b: [1.25, 24, 14], wo: 'et' }, nebenblatt: { b: [1.25, -10, 12], wo: 'e' }, unterseite: { b: [3.5, 166, 8], wo: 'e' },
        nadel: { b: [1.5, 6, 8], wo: 'f' }, spaltreihen: { b: [0.62, 4, 6], wo: 'f' }, nadelkissen: { b: [0.85, 0, 8, 0, 0.06], wo: 'f' }, endknospe: { b: [1.15, 8, 34, 0, -0.04], wo: 'f' }
      };
      var hv = V(0, 0, 0), teile = [], teilVon = {}, mB = new T.Matrix4(), mF = new T.Matrix4(), mT = new T.Matrix4(), mK = new T.Matrix4();
      mB.compose(K0, new T.Quaternion().setFromEuler(new T.Euler(0.06, -0.34, 0.05)), V(1, 1, 1)); mF.compose(K0, new T.Quaternion().setFromEuler(new T.Euler(0, -0.2, 0)), V(1, 1, 1));
      zweigG.updateMatrixWorld(true); mK.copy(knospeG.matrixWorld);
      /* Nadeln, die eine Marke tragen: rechts aussen, links vorn, und ein Hoecker ohne Nadel vorn */
      function besteNadel(von, bis, x, z) { var i, b = von, w0 = -9, d, k; for (i = von; i < bis; i++) { d = nadelDaten[i].a; k = d.x * x + d.z * z; if (k > w0) { w0 = k; b = i; } } return nadelDaten[b]; }
      var nR = besteNadel(Math.round(KN * 0.42), Math.round(KN * 0.56), 0.9, 0.35), nL = besteNadel(Math.round(KN * 0.44), Math.round(KN * 0.6), -0.7, 0.7), nK = besteNadel(1, ohne, 0.3, 0.95);
      var Wahl = { form: 'buche', rand: 'saege', stellung: 'wechsel' };              // zuletzt Gewaehltes je Reihe
      function wahl(id) { return Wahl[id]; }
      function sicht() { return Zs.ansicht === 'stellung' ? 't' : (Zs.ansicht === 'form' && Wahl.form === 'fichte' ? 'f' : 'e'); }
      /** Gibt es dieses Teil in der jetzigen Ansicht? */
      function gibt(id) { return TEILE[id].wo.indexOf(sicht()) >= 0 && (id !== 'nebenblatt' || !!KNOTEN[Zs.ansicht === 'rand' ? 'muster' : Wahl.form].nb); }
      var LAUB = ['buche', 'linde', 'weide', 'eiche', 'ahorn', 'esche', 'kastanie'], RAENDER = ['glatt', 'saege', 'zahn', 'kerb', 'bucht'], STELLUNGEN = ['wechsel', 'gegen', 'quirl', 'rosette'];
      /** Dasselbe als Bedingung fuer den Kern (`nur`). Die erste Form der Liste stellt er her, wenn jemand das Teil anderswo waehlt (`blicke` haelt die Reihenfolge nach). */
      function nurBei(id) {
        var wo = TEILE[id].wo, nb = id === 'nebenblatt', l = [];
        if (wo === 'f') return [{ form: ['fichte'] }];
        l.push({ form: nb ? LAUB.filter(function (x) { return !!KNOTEN[x].nb; }) : LAUB.slice() }); if (!nb || KNOTEN.muster.nb) l.push({ rand: RAENDER }); if (wo.indexOf('t') >= 0) l.push({ stellung: STELLUNGEN });
        return l;
      }
      /** Sonst: welche Blattform zeigt es? */
      function formFuer(id) { return TEILE[id].wo === 'f' ? 'fichte' : (id === 'nebenblatt' ? 'linde' : (Wahl.form === 'fichte' ? 'buche' : Wahl.form)); }

      /** Lage am Fichtentrieb und am Trieb in deren eigenen Koordinaten */
      function anFichte(id, v) {
        if (id === 'endknospe') return v.copy(fKnospen.children[0].position).add(st2.set(0.02, 0.17, 0.08));
        if (id === 'nadelkissen') return v.copy(nK.p).addScaledVector(nK.r, 0.055);
        var d = id === 'nadel' ? nR : nL; return v.copy(d.p).addScaledVector(d.r, 0.05 + d.l * (id === 'nadel' ? 0.62 : 0.5)).addScaledVector(d.a, -0.16 * d.l * 0.3);
      }
      function amTrieb(id, v, ziel) {
        var b = TB[id === 'spreite' ? 2 : 0], w1 = ziel ? b.wz : b.w, g1 = ziel ? b.gz : b.g, y1 = (ziel ? Tr.y0z : Tr.y0) + (ziel ? Tr.hz : Tr.h) * (ziel ? b.yz : b.y), l = id === 'spreite' ? 0.6 : 0.2;
        if (id === 'knospe') return v.set(Math.sin(w1) * 0.12, y1 + 0.2, Math.cos(w1) * 0.12);       // neben der Knospenspitze, damit sie frei bleibt
        return v.set(Math.sin(w1) * l * g1, y1 + l * 0.5 * g1, Math.cos(w1) * l * g1);
      }
      function amKnoten(id, v, z0, z1) {                                       // neben der Knospe bzw. auf dem rechten Nebenblatt
        if (id === 'nebenblatt') return v.set(nbG.position.x + 0.34 * z0, nbG.position.y + 0.42 * z1, nbG.position.z + 0.08);
        return v.set(0, z1 * 1.13, 0.02);
      }
      function amBlatt(name) { return function (v) { var e = ECKE[name] * 3; return v.set(bp.array[e], bp.array[e + 1], bp.array[e + 2]).applyMatrix4(blattG.matrixWorld); }; }
      function ort(id) {
        var am = ECKENTEIL[id] ? amBlatt(id) : null;
        return function (v) {
          if (!gibt(id)) return v.set(0, FERN, 0);                            // ausserhalb des Bildes: die Marke verschwindet
          var s = sicht(), k;
          if (s === 't') return amTrieb(id, v, false).applyMatrix4(triebG.matrixWorld);
          if (s === 'f') return anFichte(id, v).applyMatrix4(fichteG.matrixWorld);
          if (am) return am(v);
          if (id === 'nebenblatt') return amKnoten(id, v, nbG.scale.x, nbG.scale.y);
          k = KNOTEN[Zs.ansicht === 'rand' ? 'muster' : Wahl.form].k; return knospeG.localToWorld(amKnoten(id, v, k[1], k[2]));
        };
      }
      var ECKENTEIL = { spreite: 1, spitze: 1, grund: 1, rand: 1, mittelnerv: 1, seitennerv: 1, netz: 1, stiel: 1, unterseite: 1 };
      Object.keys(TEILE).forEach(function (id) {
        var t = TEILE[id], d = { id: id, titel: 'bl_' + id, satz: 'bl_' + id + '_s', mehr: 'bl_' + id + '_m', ort: ort(id), nur: nurBei(id), rang: { spreite: 1, rand: 1, mittelnerv: 1, stiel: 1, nadel: 1, nadelkissen: 1, endknospe: 1, spitze: 2, grund: 2, knospe: 2, seitennerv: 2, spaltreihen: 2 }[id] || 3, blick: { auf: [0, 0, 0], abstand: t.b[0], winkel: t.b[1], hoehe: t.b[2] } };
        if (id === 'unterseite') d.seite = [0, 0, -1];
        if (id === 'spreite') d.tiefer = 'blatt-innen';
        teile.push(d); teilVon[id] = d;
      });
      teilVon.knospe.hell = [knospeG]; teilVon.nebenblatt.hell = [nbG]; teilVon.endknospe.hell = [fKnospen];

      /** Ziel der Kamera je Teil: dorthin, wo das Teil nach dem Uebergang sitzt. Gibt es das Teil hier nicht, wechselt `zeigen` die Ansicht —
          die Kamera fliegt dann schon an den Platz in der neuen Ansicht, nie ins Leere. */
      function blicke() {
        var s = sicht();
        Object.keys(TEILE).forEach(function (id) {
          var da = gibt(id), b = teilVon[id].blick, t = TEILE[id].b, w1 = da ? s : (TEILE[id].wo === 'f' ? 'f' : 'e'), f, rnd1, E, EK, e, kn;
          b.abstand = t[0]; b.winkel = t[1]; b.hoehe = t[2];
          if (w1 === 't') { amTrieb(id, hv, true).applyMatrix4(mT); b.abstand = id === 'spreite' ? 2.6 : 1.7; b.hoehe = 14; b.winkel = 20; }
          else if (w1 === 'f') anFichte(id, hv).applyMatrix4(mF);
          else {
            f = da ? (Zs.ansicht === 'rand' ? 'muster' : Wahl.form) : formFuer(id); rnd1 = da && Zs.ansicht === 'rand' ? Wahl.rand : ''; kn = KNOTEN[f];
            if (id === 'nebenblatt') amKnoten(id, hv, kn.nb[0], kn.nb[1]);
            else if (id === 'knospe') amKnoten(id, hv, kn.k[1], kn.k[2]).applyMatrix4(mK);
            else {
              E = form(f, rnd1); EK = ECKEZ; ecken(ARTEN[f], EK); e = EK[id === 'spreite' || id === 'unterseite' ? 'mittelnerv' : id] * 3;
              hv.set(E.p[e], E.p[e + 1] + (id === 'spreite' || id === 'unterseite' ? 0.1 : 0), E.p[e + 2]).applyMatrix4(mB);
            }
          }
          b.auf[0] = hv.x + (t[3] || 0); b.auf[1] = hv.y + (t[4] || 0); b.auf[2] = hv.z;
          kn = teilVon[id].nur[0].form; e = kn.indexOf(formFuer(id)); if (e > 0) kn.unshift(kn.splice(e, 1)[0]);
        });
      }

      /** Die EINE Stelle, an der Ansicht und Regler wirken. */
      function lage(melden) {
        var a = Zs.ansicht, f = wahl('form'), fichte = a === 'form' && f === 'fichte', art = a === 'form' ? (fichte ? null : f) : 'muster', E, kn, i, nm = fichte ? 'fichte' : (art || 'muster');
        Zs.blattZ = a === 'stellung' || fichte ? 0 : 1; Zs.fichteZ = fichte ? 1 : 0; Zs.triebZ = a === 'stellung' ? 1 : 0; Zs.saumZ = a === 'rand' ? 1 : 0; Zs.senkZ = a === 'stellung' ? 1 : 0;
        if (art && a !== 'stellung') {
          E = form(art, a === 'rand' ? wahl('rand') : ''); ecken(ARTEN[art], ECKE); formZu(E);
          FARB[0][1].copy(lin(ARTEN[art].oben)); FARB[1][1].copy(lin(ARTEN[art].unten)); FARB[2][1].copy(lin(ARTEN[art].ader)); FARB[3][1].copy(lin(ARTEN[art].durch)); FARB[4][1].copy(lin(ARTEN[art].stielF)); FARB[8][1].copy(lin(ARTEN[art].stielF));
        }
        kn = KNOTEN[nm]; Zs.gegenZ = kn.gegen; FARB[5][1].copy(lin(kn.z)); FARB[6][1].copy(lin(kn.k[3])); if (kn.nb) FARB[7][1].copy(lin(kn.nb[2]));
        Object.keys(knospen).forEach(function (x) { knospen[x].userData.z[0] = gegenKnospen[x].userData.z[0] = x === kn.k[0] ? kn.k[1] : 1e-4; knospen[x].userData.z[1] = gegenKnospen[x].userData.z[1] = x === kn.k[0] ? kn.k[2] : 1e-4; });
        nbG.userData.z[0] = kn.nb ? kn.nb[0] : 1e-4; nbG.userData.z[1] = kn.nb ? kn.nb[1] : 1e-4;
        if (a === 'stellung') { triebZu(wahl('stellung'), Zs.trieb < 0.02); mT.compose(triebG.position, sq.setFromAxisAngle(eX, Tr.kippz), ss2.set(1, 1, 1)); }
        blicke();
        if (melden && Zs.bereit) w.sag(a === 'form' ? 'bl_sf_' + f : (a === 'rand' ? 'bl_sr_' + wahl('rand') : 'bl_ss_' + wahl('stellung')));
      }
      /** Drei Reihen, aber immer genau EIN gewaehlter Wert: er bestimmt die Ansicht. Die anderen Reihen werden dabei geloest (leerer Wert). */
      function waehle(id, v) { if (!v) return; Wahl[id] = v; Zs.ansicht = id; if (Zs.bereit) loese(); lage(true); }
      function loese() { for (var i = 0; i < 3; i++) { regler[i].start = ''; if (regler[i].id !== Zs.ansicht && w.regler[regler[i].id] && A._tu) A._tu('regler', regler[i].id, ''); } }
      function werte(l, vor) { return l.map(function (x) { return { id: x, titel: vor + x }; }); }
      var regler = [
        { id: 'form', titel: 'bl_r_form', art: 'wahl', werte: werte(LAUB.concat('fichte'), 'bl_f_'), start: 'buche', wechsel: function (v) { waehle('form', v); } },
        { id: 'rand', titel: 'bl_r_rand', art: 'wahl', werte: werte(RAENDER, 'bl_z_'), start: '', wechsel: function (v) { waehle('rand', v); } },
        { id: 'stellung', titel: 'bl_r_stellung', art: 'wahl', werte: werte(STELLUNGEN, 'bl_t_'), start: '', wechsel: function (v) { waehle('stellung', v); } }
      ];

      function gruppe(x, ziel, k) { x.scale.x = H.misch(x.scale.x, ziel[0], k); x.scale.z = x.scale.x; x.scale.y = H.misch(x.scale.y, ziel[1], k); x.visible = x.scale.y > 0.002; }

      /* ---------- 10 · Rueckgabe an den Kern ---------- */
      if (w.ruhig) U.t = 1; else setzeForm(0.5);                              // beim Oeffnen entfaltet sich das Blatt wie aus der Knospe
      return {
        kamera: { auf: [0, 0.02, 0.1], abstand: 4.5, winkel: 0, hoehe: 8, min: 1.1, max: 8, hoeheMin: -50, hoeheMax: 70, schwenk: 1.4 },
        stoffe: ['wasser', 'zucker'],
        teile: teile,
        regler: regler,

        bild: function (dt, t) {
          var k, x, i; if (w.ruhig) dt = 1; if (!Zs.bereit) { Zs.bereit = true; loese(); }        // weniger Bewegung: neue Zustaende stehen sofort
          formTakt(dt);
          k = 1 - Math.exp(-3 * dt); for (i = 0; i < FARB.length; i++) FARB[i][0].lerp(FARB[i][1], k);
          /* erst zieht sich das Alte zurueck, dann waechst das Neue */
          Zs.blatt = H.geh(Zs.blatt, Zs.blattZ && (Zs.fichte > 0.12 || Zs.trieb > 0.12) ? 0 : Zs.blattZ, Zs.blattZ ? 4 : 6, dt);
          Zs.fichte = H.geh(Zs.fichte, Zs.fichteZ && (Zs.blatt > 0.12 || Zs.trieb > 0.12) ? 0 : Zs.fichteZ, Zs.fichteZ ? 2.2 : 6, dt);
          Zs.trieb = H.geh(Zs.trieb, Zs.triebZ && (Zs.blatt > 0.12 || Zs.fichte > 0.12) ? 0 : Zs.triebZ, Zs.triebZ ? 2.2 : 6, dt);
          blattG.visible = Zs.blatt > 0.004; blattG.scale.setScalar(Math.max(1e-3, Zs.blatt));
          blattG.rotation.set(0.06 + Math.sin(t * 0.9) * 0.012, -0.34 + Math.sin(t * 0.63) * 0.022, 0.05 + Math.sin(t * 0.77 + 1) * 0.012);
          fichteG.visible = Zs.fichte > 0.004; if (fichteG.visible) { fichteG.scale.setScalar(Math.max(1e-3, Math.min(1, 0.4 + Zs.fichte))); if (Math.abs(Zs.fichte - Zs.fichteAlt) > 0.002) { nadelLage(Zs.fichte); Zs.fichteAlt = Zs.fichte; } fichteG.rotation.set(Math.sin(t * 0.8) * 0.01, -0.2, Math.sin(t * 0.7) * 0.012); }
          triebG.visible = Zs.trieb > 0.004; if (triebG.visible) triebLage(dt, t, Zs.trieb);
          /* Zweig, Knospe, Nebenblaetter */
          Zs.senk = H.geh(Zs.senk, Zs.senkZ, 3.5, dt); zweigG.position.y = -2.2 * Zs.senk; zweigG.visible = Zs.senk < 0.98;
          for (x in knospen) if (Object.prototype.hasOwnProperty.call(knospen, x)) { gruppe(knospen[x], knospen[x].userData.z, k); gruppe(gegenKnospen[x], gegenKnospen[x].userData.z, k); }
          gruppe(nbG, nbG.userData.z, k);
          Zs.gegen = H.geh(Zs.gegen, Zs.gegenZ, 3, dt); gegenG.visible = Zs.gegen > 0.01; gegenG.scale.setScalar(Math.max(1e-4, Zs.gegen));
          /* Ringe am Rand, Wasser und Zucker in den Adern */
          Zs.saum = H.geh(Zs.saum, Zs.saumZ, 3, dt); bu.gsSaum.value = Zs.saum * (0.82 + 0.18 * Math.sin(t * 2.2));
          Zs.wasser = H.geh(Zs.wasser, Zs.wasserZ, 3, dt); Zs.zucker = H.geh(Zs.zucker, Zs.zuckerZ, 3, dt); bu.gsPuls.value.x = Zs.wasser; bu.gsPuls.value.y = Zs.zucker; bu.gsZeit.value = t * H.tempoFaktor;
        },
        folge: function (stoff) { Zs.wasserZ = stoff ? (stoff === 'wasser' ? 2 : 0) : 0.16; Zs.zuckerZ = stoff ? (stoff === 'zucker' ? 2 : 0) : 0.1; if (!stoff || !Zs.bereit) return; if (sicht() === 'f') A._tu('regler', 'form', 'buche'); w.sag('bl_sag_' + stoff); },
        zeigen: function (id) {                                                // Der Kern hat die Ansicht eben erst gewechselt (`nur`)? Dann steht das Neue schon, wenn die Kamera losfliegt:
          if (!id || (Zs.blattZ ? Zs.blatt : (Zs.fichteZ ? Zs.fichte : Zs.trieb)) > 0.3) return;   // Die Liste deckt das Bild gerade zu
          Zs.blatt = Zs.blattZ; Zs.fichte = Zs.fichteZ * 0.6; Zs.trieb = Zs.triebZ * 0.6; Zs.senk = Zs.senkZ;
        }
      };
    }
  });

  /* ================================================================ Texte (de · fr · it · en · es) */
  A.texte({
    bl_titel: { de: 'Das Blatt', fr: 'La feuille', it: 'La foglia', en: 'The leaf', es: 'La hoja' },
    bl_satz: {
      de: 'Ein Laubblatt am Zweig, im Gegenlicht. An Form, Rand, Nerven und Stellung der Blätter erkennt man viele Pflanzenarten.',
      fr: 'Une feuille sur son rameau, à contre-jour. La forme, le bord, les nervures et la disposition des feuilles aident à reconnaître beaucoup d’espèces.',
      it: 'Una foglia sul ramo, in controluce. Forma, margine, nervature e disposizione delle foglie aiutano a riconoscere molte specie.',
      en: 'A leaf on its twig, lit from behind. Shape, margin, veins and arrangement of the leaves help you recognise many plant species.',
      es: 'Una hoja en su ramita, a contraluz. La forma, el borde, los nervios y la disposición de las hojas ayudan a reconocer muchas especies.'
    },
    bl_mehr: {
      de: 'Die Beispiele sind auf ähnliche Grösse gebracht: Blätter von Esche, Ahorn und Rosskastanie sind in Wirklichkeit viel grösser, die Fichtennadeln haben etwa ihre natürliche Grösse. Für Blattrand und Blattstellung siehst du Musterblätter. Wasser und Zucker sind als Lichtwellen gezeigt.',
      fr: 'Les exemples sont ramenés à une taille semblable : les feuilles du frêne, de l’érable et du marronnier sont en réalité bien plus grandes, les aiguilles d’épicéa ont à peu près leur taille naturelle. Pour le bord et la disposition, tu vois des feuilles modèles. L’eau et le sucre sont montrés comme des ondes de lumière.',
      it: 'Gli esempi sono portati a una grandezza simile: le foglie di frassino, acero e ippocastano sono in realtà molto più grandi, gli aghi di abete rosso hanno all’incirca la loro grandezza naturale. Per il margine e la disposizione vedi foglie modello. Acqua e zucchero sono mostrati come onde di luce.',
      en: 'The examples are brought to a similar size: leaves of ash, maple and horse chestnut are much larger in reality, while the spruce needles are about life-size. For margin and arrangement you see model leaves. Water and sugar are shown as waves of light.',
      es: 'Los ejemplos se han ajustado a un tamaño parecido: las hojas de fresno, arce y castaño de Indias son en realidad mucho más grandes, y las acículas de pícea tienen más o menos su tamaño natural. Para el borde y la disposición ves hojas modelo. El agua y el azúcar se muestran como ondas de luz.'
    },

    bl_r_form: { de: 'Blattform', fr: 'Forme', it: 'Forma', en: 'Leaf shape', es: 'Forma' },
    bl_r_rand: { de: 'Blattrand', fr: 'Bord', it: 'Margine', en: 'Leaf margin', es: 'Borde' },
    bl_r_stellung: { de: 'Blattstellung', fr: 'Disposition', it: 'Disposizione', en: 'Arrangement', es: 'Disposición' },

    bl_f_buche: { de: 'elliptisch · Rotbuche', fr: 'elliptique · hêtre', it: 'ellittica · faggio', en: 'elliptic · beech', es: 'elíptica · haya' },
    bl_f_linde: { de: 'herzförmig · Linde', fr: 'en cœur · tilleul', it: 'a cuore · tiglio', en: 'heart-shaped · linden', es: 'acorazonada · tilo' },
    bl_f_weide: { de: 'lanzettlich · Silberweide', fr: 'lancéolée · saule blanc', it: 'lanceolata · salice bianco', en: 'lanceolate · white willow', es: 'lanceolada · sauce blanco' },
    bl_f_eiche: { de: 'gelappt · Eiche', fr: 'lobée · chêne', it: 'lobata · quercia', en: 'lobed · oak', es: 'lobulada · roble' },
    bl_f_ahorn: { de: 'handförmig gelappt · Ahorn', fr: 'palmatilobée · érable', it: 'palmato-lobata · acero', en: 'palmately lobed · maple', es: 'palmatilobulada · arce' },
    bl_f_esche: { de: 'gefiedert · Esche', fr: 'pennée · frêne', it: 'pennata · frassino', en: 'pinnate · ash', es: 'pinnada · fresno' },
    bl_f_kastanie: { de: 'gefingert · Rosskastanie', fr: 'digitée · marronnier', it: 'digitata · ippocastano', en: 'palmate · horse chestnut', es: 'digitada · falso castaño' },
    bl_f_fichte: { de: 'nadelförmig · Fichte', fr: 'en aiguille · épicéa', it: 'aghiforme · abete rosso', en: 'needle-like · spruce', es: 'acicular · pícea' },
    bl_z_glatt: { de: 'ganzrandig', fr: 'entier', it: 'intero', en: 'entire (smooth)', es: 'entero' },
    bl_z_saege: { de: 'gesägt', fr: 'denté en scie', it: 'seghettato', en: 'serrate (saw-toothed)', es: 'aserrado' },
    bl_z_zahn: { de: 'gezähnt', fr: 'denté', it: 'dentato', en: 'dentate (toothed)', es: 'dentado' },
    bl_z_kerb: { de: 'gekerbt', fr: 'crénelé', it: 'crenato', en: 'crenate (scalloped)', es: 'crenado' },
    bl_z_bucht: { de: 'gebuchtet', fr: 'sinué', it: 'sinuato', en: 'sinuate (wavy)', es: 'sinuado' },
    bl_t_wechsel: { de: 'wechselständig', fr: 'alterne', it: 'alterna', en: 'alternate', es: 'alterna' },
    bl_t_gegen: { de: 'gegenständig', fr: 'opposée', it: 'opposta', en: 'opposite', es: 'opuesta' },
    bl_t_quirl: { de: 'quirlständig', fr: 'verticillée', it: 'verticillata', en: 'whorled', es: 'verticilada' },
    bl_t_rosette: { de: 'grundständige Rosette', fr: 'rosette basale', it: 'rosetta basale', en: 'basal rosette', es: 'roseta basal' },

    bl_sf_buche: {
      de: 'Elliptisch: in der Mitte am breitesten, nach beiden Enden gleich verschmälert. Der Rand der Rotbuche ist leicht gewellt.',
      fr: 'Elliptique : la plus large au milieu, rétrécie de la même façon vers les deux bouts. Le bord du hêtre est légèrement ondulé.',
      it: 'Ellittica: più larga al centro e ristretta in modo uguale verso le due estremità. Il margine del faggio è leggermente ondulato.',
      en: 'Elliptic: widest in the middle and tapering equally towards both ends. The margin of the beech leaf is slightly wavy.',
      es: 'Elíptica: más ancha en el centro y estrechada por igual hacia los dos extremos. El borde del haya es algo ondulado.'
    },
    bl_sf_linde: {
      de: 'Herzförmig: am Grund eingebuchtet, oben zugespitzt. Bei der Winterlinde ist der Blattgrund oft schief.',
      fr: 'En cœur : échancrée à la base, pointue au sommet. Chez le tilleul à petites feuilles, la base est souvent asymétrique.',
      it: 'A cuore: incavata alla base e appuntita in cima. Nel tiglio selvatico la base è spesso asimmetrica.',
      en: 'Heart-shaped: notched at the base and pointed at the tip. In the small-leaved linden the base is often lopsided.',
      es: 'Acorazonada: con una escotadura en la base y punta en el ápice. En el tilo de hoja pequeña la base suele ser asimétrica.'
    },
    bl_sf_weide: {
      de: 'Lanzettlich: viel länger als breit und an beiden Enden verschmälert. Das Blatt der Silberweide ist dazu fein gesägt.',
      fr: 'Lancéolée : beaucoup plus longue que large et rétrécie aux deux bouts. Chez le saule blanc, le bord est en plus finement denté en scie.',
      it: 'Lanceolata: molto più lunga che larga e ristretta alle due estremità. Nel salice bianco il margine è anche finemente seghettato.',
      en: 'Lanceolate: much longer than wide and tapering at both ends. The leaf of the white willow is also finely serrate.',
      es: 'Lanceolada: mucho más larga que ancha y estrechada en los dos extremos. En el sauce blanco el borde es además finamente aserrado.'
    },
    bl_sf_eiche: {
      de: 'Gelappt: Einschnitte teilen die Spreite in Lappen. Bei der Stieleiche sind sie rund, am Grund sitzen meist zwei kleine Öhrchen, und der Stiel ist kurz.',
      fr: 'Lobée : des échancrures divisent le limbe en lobes. Chez le chêne pédonculé, ils sont arrondis, la base porte souvent deux petites oreillettes et le pétiole est court.',
      it: 'Lobata: delle incisioni dividono la lamina in lobi. Nella farnia sono arrotondati, la base porta di solito due piccole orecchiette e il picciolo è corto.',
      en: 'Lobed: notches divide the blade into lobes. In the pedunculate oak they are rounded, the base usually has two small ears, and the stalk is short.',
      es: 'Lobulada: unas escotaduras dividen el limbo en lóbulos. En el roble común son redondeados, la base suele tener dos pequeñas aurículas y el pecíolo es corto.'
    },
    bl_sf_ahorn: {
      de: 'Handförmig gelappt: Die Hauptnerven gehen vom Stielansatz aus wie Finger. Beim Spitzahorn sind die Lappen lang zugespitzt.',
      fr: 'Palmatilobée : les nervures principales partent du haut du pétiole comme des doigts. Chez l’érable plane, les lobes finissent en longues pointes.',
      it: 'Palmato-lobata: le nervature principali partono dal picciolo come dita. Nell’acero riccio i lobi finiscono in lunghe punte.',
      en: 'Palmately lobed: the main veins spread from the top of the stalk like fingers. In the Norway maple the lobes end in long points.',
      es: 'Palmatilobulada: los nervios principales salen del pecíolo como dedos. En el arce real los lóbulos acaban en puntas largas.'
    },
    bl_sf_esche: {
      de: 'Gefiedert: Viele Blättchen sitzen an einer Achse und bilden zusammen ein einziges Blatt. Bei der Esche sind es meist 9 bis 13.',
      fr: 'Pennée : de nombreuses folioles le long d’un axe forment ensemble une seule feuille. Chez le frêne, il y en a le plus souvent 9 à 13.',
      it: 'Pennata: molte foglioline lungo un asse formano insieme una sola foglia. Nel frassino sono di solito da 9 a 13.',
      en: 'Pinnate: many leaflets along one axis together make a single leaf. In the ash there are usually 9 to 13 of them.',
      es: 'Pinnada: muchos folíolos a lo largo de un eje forman juntos una sola hoja. En el fresno suelen ser de 9 a 13.'
    },
    bl_sf_kastanie: {
      de: 'Gefingert: Alle Blättchen gehen von einem Punkt aus. Bei der Rosskastanie sind es 5 bis 7, das mittlere ist am grössten.',
      fr: 'Digitée : toutes les folioles partent d’un même point. Chez le marronnier d’Inde, il y en a 5 à 7 ; celle du milieu est la plus grande.',
      it: 'Digitata: tutte le foglioline partono da un punto. Nell’ippocastano sono da 5 a 7 e quella centrale è la più grande.',
      en: 'Palmate: all leaflets start from one point. In the horse chestnut there are 5 to 7, and the middle one is the largest.',
      es: 'Digitada: todos los folíolos salen de un mismo punto. En el castaño de Indias son de 5 a 7 y el central es el más grande.'
    },
    bl_sf_fichte: {
      de: 'Nadelförmig: Auch eine Nadel ist ein Blatt. Bei der Fichte steht jede einzeln auf dem Zweig, ist vierkantig und endet spitz.',
      fr: 'En aiguille : une aiguille est aussi une feuille. Chez l’épicéa, chacune est isolée sur le rameau, a quatre arêtes et finit en pointe.',
      it: 'Aghiforme: anche un ago è una foglia. Nell’abete rosso ogni ago sta da solo sul ramo, ha quattro spigoli ed è appuntito.',
      en: 'Needle-like: a needle is a leaf too. On the spruce each one stands singly on the twig, has four edges and ends in a point.',
      es: 'Acicular: una acícula también es una hoja. En la pícea cada una nace sola en la ramita, tiene cuatro aristas y acaba en punta.'
    },
    bl_sr_glatt: {
      de: 'Ganzrandig: Der Rand läuft ohne Zähne und Einschnitte durch. So ist es beim Flieder.',
      fr: 'Entier : le bord est continu, sans dents ni échancrures. C’est le cas du lilas.',
      it: 'Intero: il margine è continuo, senza denti né incisioni. È così nel lillà.',
      en: 'Entire: the margin runs without teeth or notches. The lilac is an example.',
      es: 'Entero: el borde no tiene dientes ni escotaduras. Así es en la lila.'
    },
    bl_sr_saege: {
      de: 'Gesägt: spitze Zähne und spitze Buchten, nach vorn gerichtet wie bei einer Säge. So ist es bei der Kirsche.',
      fr: 'Denté en scie : dents pointues et creux pointus, dirigés vers l’avant comme sur une scie. C’est le cas du cerisier.',
      it: 'Seghettato: denti appuntiti e insenature appuntite, rivolti in avanti come in una sega. È così nel ciliegio.',
      en: 'Serrate: pointed teeth and pointed notches, facing forward as on a saw. The cherry is an example.',
      es: 'Aserrado: dientes puntiagudos y senos puntiagudos, dirigidos hacia delante como en una sierra. Así es en el cerezo.'
    },
    bl_sr_zahn: {
      de: 'Gezähnt: Die Zähne sind spitz, die Buchten dazwischen rund.',
      fr: 'Denté : les dents sont pointues, les creux entre elles sont arrondis.',
      it: 'Dentato: i denti sono appuntiti, le insenature tra loro sono arrotondate.',
      en: 'Dentate: the teeth are pointed, the notches between them are rounded.',
      es: 'Dentado: los dientes son puntiagudos y los senos entre ellos, redondeados.'
    },
    bl_sr_kerb: {
      de: 'Gekerbt: Die Zähne sind rund, die Einschnitte dazwischen spitz.',
      fr: 'Crénelé : les dents sont arrondies, les creux entre elles sont pointus.',
      it: 'Crenato: i denti sono arrotondati, le insenature tra loro sono appuntite.',
      en: 'Crenate: the teeth are rounded, the notches between them are pointed.',
      es: 'Crenado: los dientes son redondeados y los senos entre ellos, puntiagudos.'
    },
    bl_sr_bucht: {
      de: 'Gebuchtet: Zähne und Buchten sind beide rund. So ist es bei der Eiche.',
      fr: 'Sinué : les dents et les creux sont tous deux arrondis. C’est le cas du chêne.',
      it: 'Sinuato: denti e insenature sono entrambi arrotondati. È così nella quercia.',
      en: 'Sinuate: teeth and notches are both rounded. The oak is an example.',
      es: 'Sinuado: los dientes y los senos son redondeados. Así es en el roble.'
    },
    bl_ss_wechsel: {
      de: 'Wechselständig: An jedem Knoten sitzt ein Blatt, das nächste steht versetzt. So bei Buche, Linde, Weide und Eiche.',
      fr: 'Alterne : chaque nœud porte une feuille, la suivante est décalée. C’est le cas du hêtre, du tilleul, du saule et du chêne.',
      it: 'Alterna: ogni nodo porta una foglia, la successiva è spostata. Esempi: faggio, tiglio, salice e quercia.',
      en: 'Alternate: each node carries one leaf, and the next one is offset. Examples are beech, linden, willow and oak.',
      es: 'Alterna: cada nudo lleva una hoja y la siguiente está desplazada. Así es en el haya, el tilo, el sauce y el roble.'
    },
    bl_ss_gegen: {
      de: 'Gegenständig: Am selben Knoten stehen sich zwei Blätter gegenüber. So bei Ahorn, Esche und Rosskastanie.',
      fr: 'Opposée : deux feuilles se font face au même nœud. C’est le cas de l’érable, du frêne et du marronnier d’Inde.',
      it: 'Opposta: due foglie stanno una di fronte all’altra sullo stesso nodo. Esempi: acero, frassino e ippocastano.',
      en: 'Opposite: two leaves face each other at the same node. Examples are maple, ash and horse chestnut.',
      es: 'Opuesta: dos hojas están enfrentadas en el mismo nudo. Así es en el arce, el fresno y el castaño de Indias.'
    },
    bl_ss_quirl: {
      de: 'Quirlständig: Mehr als zwei Blätter sitzen rund um denselben Knoten. Bei der Quirlblättrigen Weisswurz sind es 3 bis 7.',
      fr: 'Verticillée : plus de deux feuilles entourent le même nœud. Chez le sceau-de-Salomon verticillé, il y en a 3 à 7.',
      it: 'Verticillata: più di due foglie circondano lo stesso nodo. Nel sigillo di Salomone verticillato sono da 3 a 7.',
      en: 'Whorled: more than two leaves sit around the same node. In whorled Solomon’s seal there are 3 to 7.',
      es: 'Verticilada: más de dos hojas rodean el mismo nudo. En el sello de Salomón verticilado son de 3 a 7.'
    },
    bl_ss_rosette: {
      de: 'Grundständige Rosette: Die Blätter stehen dicht über dem Boden im Kreis. So wächst der Breit-Wegerich.',
      fr: 'Rosette basale : les feuilles sont disposées en cercle au ras du sol. Ainsi pousse le grand plantain.',
      it: 'Rosetta basale: le foglie stanno in cerchio vicino al suolo. Così cresce la piantaggine maggiore.',
      en: 'Basal rosette: the leaves stand in a circle close to the ground. This is how greater plantain grows.',
      es: 'Roseta basal: las hojas están en círculo a ras de suelo. Así crece el llantén mayor.'
    },
    bl_sag_wasser: {
      de: 'Wasser kommt durch den Stiel und verteilt sich über die Nerven im ganzen Blatt.',
      fr: 'L’eau arrive par le pétiole et se répartit dans toute la feuille par les nervures.',
      it: 'L’acqua arriva dal picciolo e si distribuisce in tutta la foglia lungo le nervature.',
      en: 'Water arrives through the stalk and spreads through the whole leaf along the veins.',
      es: 'El agua llega por el pecíolo y se reparte por toda la hoja a través de los nervios.'
    },
    bl_sag_zucker: {
      de: 'Zucker aus der Fotosynthese verlässt das Blatt durch dieselben Nerven, aber in eigenen Leitbahnen.',
      fr: 'Le sucre de la photosynthèse quitte la feuille par les mêmes nervures, mais dans ses propres conduits.',
      it: 'Lo zucchero della fotosintesi lascia la foglia lungo le stesse nervature, ma in vie proprie.',
      en: 'Sugar from photosynthesis leaves the leaf through the same veins, but in channels of its own.',
      es: 'El azúcar de la fotosíntesis sale de la hoja por los mismos nervios, pero por conductos propios.'
    },

    bl_spreite: { de: 'Blattspreite', fr: 'Limbe', it: 'Lamina fogliare', en: 'Leaf blade', es: 'Limbo' },
    bl_spreite_s: {
      de: 'Der dünne, flache Teil des Blatts. Hier fängt es Licht ein und tauscht Gase mit der Luft aus.',
      fr: 'La partie mince et plate de la feuille. C’est là qu’elle capte la lumière et échange des gaz avec l’air.',
      it: 'La parte sottile e piatta della foglia. Qui cattura la luce e scambia gas con l’aria.',
      en: 'The thin, flat part of the leaf. Here it captures light and exchanges gases with the air.',
      es: 'La parte fina y plana de la hoja. Aquí capta la luz e intercambia gases con el aire.'
    },
    bl_spreite_m: {
      de: 'Für die Blattform schaust du, wo die Spreite am breitesten ist: in der Mitte (elliptisch), unter der Mitte (eiförmig) oder darüber (verkehrt eiförmig).',
      fr: 'Pour la forme, regarde où le limbe est le plus large : au milieu (elliptique), sous le milieu (ovale) ou au-dessus (obovale).',
      it: 'Per la forma, guarda dove la lamina è più larga: al centro (ellittica), sotto il centro (ovata) o sopra (obovata).',
      en: 'For the leaf shape, look where the blade is widest: in the middle (elliptic), below the middle (ovate) or above it (obovate).',
      es: 'Para la forma, mira dónde es más ancho el limbo: en el centro (elíptica), por debajo (ovada) o por encima (obovada).'
    },
    bl_spitze: { de: 'Blattspitze', fr: 'Sommet (apex)', it: 'Apice', en: 'Leaf tip', es: 'Ápice' },
    bl_spitze_s: {
      de: 'Das obere Ende der Spreite. Bestimmungsbücher fragen, ob es spitz, lang zugespitzt, stumpf oder abgerundet ist.',
      fr: 'Le bout du limbe. Les livres de détermination demandent s’il est aigu, longuement pointu, obtus ou arrondi.',
      it: 'L’estremità superiore della lamina. I libri di determinazione chiedono se è acuta, lungamente appuntita, ottusa o arrotondata.',
      en: 'The upper end of the blade. Identification books ask whether it is acute, long-pointed, blunt or rounded.',
      es: 'El extremo superior del limbo. Los libros de determinación preguntan si es agudo, largamente puntiagudo, obtuso o redondeado.'
    },
    bl_spitze_m: {
      de: 'Zwei Beispiele: Bei der Winterlinde sitzt eine kurze Spitze wie aufgesetzt auf dem runden Blatt, die Nadel der Fichte endet stechend spitz.',
      fr: 'Deux exemples : chez le tilleul à petites feuilles, une pointe courte semble posée sur la feuille ronde ; l’aiguille de l’épicéa finit en pointe piquante.',
      it: 'Due esempi: nel tiglio selvatico una punta corta sembra posata sulla foglia rotonda, l’ago dell’abete rosso termina con una punta pungente.',
      en: 'Two examples: in the small-leaved linden a short tip looks as if it were set on the round leaf, while the spruce needle ends in a prickly point.',
      es: 'Dos ejemplos: en el tilo de hoja pequeña una punta corta parece añadida a la hoja redonda; la acícula de la pícea acaba en una punta punzante.'
    },
    bl_grund: { de: 'Blattgrund', fr: 'Base du limbe', it: 'Base della lamina', en: 'Leaf base', es: 'Base del limbo' },
    bl_grund_s: {
      de: 'Der untere Rand der Spreite, dort wo der Stiel ansetzt. Er kann keilförmig, abgerundet, herzförmig oder schief sein.',
      fr: 'Le bas du limbe, là où commence le pétiole. Il peut être en coin, arrondi, en cœur ou asymétrique.',
      it: 'La parte bassa della lamina, dove inizia il picciolo. Può essere a cuneo, arrotondata, a cuore o asimmetrica.',
      en: 'The lower edge of the blade, where the stalk begins. It can be wedge-shaped, rounded, heart-shaped or lopsided.',
      es: 'La parte baja del limbo, donde empieza el pecíolo. Puede ser en cuña, redondeada, acorazonada o asimétrica.'
    },
    bl_grund_m: {
      de: 'Genauer heisst diese Stelle Spreitengrund. In der Botanik meint Blattgrund auch den Ansatz des ganzen Blatts am Zweig.',
      fr: 'En botanique, « base de la feuille » désigne aussi l’endroit où la feuille entière s’attache au rameau.',
      it: 'In botanica si chiama base fogliare anche il punto in cui l’intera foglia si attacca al ramo.',
      en: 'In botany, leaf base can also mean the place where the whole leaf joins the twig.',
      es: 'En botánica, base foliar también es el lugar donde la hoja entera se une a la ramita.'
    },
    bl_rand: { de: 'Blattrand', fr: 'Bord (marge)', it: 'Margine', en: 'Leaf margin', es: 'Borde (margen)' },
    bl_rand_s: {
      de: 'Der Rand kann glatt, gesägt, gezähnt, gekerbt oder gebuchtet sein. Schau auf die Zähne und auf die Buchten dazwischen.',
      fr: 'Le bord peut être entier, denté en scie, denté, crénelé ou sinué. Regarde les dents et les creux entre elles.',
      it: 'Il margine può essere intero, seghettato, dentato, crenato o sinuato. Guarda i denti e le insenature tra loro.',
      en: 'The margin can be smooth, serrate, dentate, crenate or sinuate. Look at the teeth and at the notches between them.',
      es: 'El borde puede ser entero, aserrado, dentado, crenado o sinuado. Fíjate en los dientes y en los senos entre ellos.'
    },
    bl_rand_m: {
      de: 'Merkhilfe: gesägt = spitze Zähne, spitze Buchten; gezähnt = spitze Zähne, runde Buchten; gekerbt = runde Zähne, spitze Buchten; gebuchtet = beides rund. Wähle unten einen Blattrand: Die Zähne leuchten warm, die Buchten blau.',
      fr: 'Pour s’en souvenir : denté en scie = dents pointues, creux pointus ; denté = dents pointues, creux arrondis ; crénelé = dents arrondies, creux pointus ; sinué = tout est arrondi. Choisis un bord en bas : les dents brillent d’un ton chaud, les creux en bleu.',
      it: 'Per ricordare: seghettato = denti e insenature appuntiti; dentato = denti appuntiti, insenature arrotondate; crenato = denti arrotondati, insenature appuntite; sinuato = tutto arrotondato. Scegli un margine qui sotto: i denti brillano di un tono caldo, le insenature di blu.',
      en: 'To remember: serrate = pointed teeth, pointed notches; dentate = pointed teeth, rounded notches; crenate = rounded teeth, pointed notches; sinuate = both rounded. Choose a margin below: the teeth glow warm, the notches blue.',
      es: 'Para recordarlo: aserrado = dientes y senos puntiagudos; dentado = dientes puntiagudos, senos redondeados; crenado = dientes redondeados, senos puntiagudos; sinuado = todo redondeado. Elige un borde abajo: los dientes brillan en tono cálido y los senos en azul.'
    },
    bl_mittelnerv: { de: 'Mittelnerv', fr: 'Nervure principale', it: 'Nervatura principale', en: 'Midrib', es: 'Nervio central' },
    bl_mittelnerv_s: {
      de: 'Die kräftigste Ader. Sie setzt den Stiel fort, gibt der Spreite Halt und leitet Wasser und Zucker.',
      fr: 'La nervure la plus forte. Elle prolonge le pétiole, soutient le limbe et conduit l’eau et le sucre.',
      it: 'La nervatura più robusta. Continua il picciolo, sostiene la lamina e conduce acqua e zucchero.',
      en: 'The strongest vein. It continues the stalk, supports the blade and carries water and sugar.',
      es: 'El nervio más fuerte. Prolonga el pecíolo, sostiene el limbo y conduce agua y azúcar.'
    },
    bl_mittelnerv_m: {
      de: 'In den Nerven liegen Leitbündel. Im Blatt liegt der Holzteil mit dem Wasser oben, der Siebteil mit dem Zucker unten.',
      fr: 'Les nervures contiennent des faisceaux conducteurs. Dans la feuille, le xylème avec l’eau est en haut, le phloème avec le sucre en bas.',
      it: 'Nelle nervature si trovano fasci conduttori. Nella foglia lo xilema con l’acqua sta sopra, il floema con lo zucchero sotto.',
      en: 'The veins contain vascular bundles. In a leaf the xylem with the water lies on top, the phloem with the sugar below.',
      es: 'Los nervios contienen haces conductores. En la hoja, el xilema con el agua está arriba y el floema con el azúcar, abajo.'
    },
    bl_seitennerv: { de: 'Seitennerven', fr: 'Nervures secondaires', it: 'Nervature secondarie', en: 'Side veins', es: 'Nervios secundarios' },
    bl_seitennerv_s: {
      de: 'Sie zweigen vom Mittelnerv ab und laufen zum Rand. Bei der Rotbuche sind es auf jeder Seite 5 bis 9.',
      fr: 'Elles partent de la nervure principale vers le bord. Chez le hêtre, il y en a 5 à 9 de chaque côté.',
      it: 'Partono dalla nervatura principale e corrono verso il margine. Nel faggio sono da 5 a 9 per lato.',
      en: 'They branch off the midrib and run towards the margin. In the beech there are 5 to 9 on each side.',
      es: 'Salen del nervio central y van hacia el borde. En el haya son de 5 a 9 a cada lado.'
    },
    bl_seitennerv_m: {
      de: 'Zweigen sie der Reihe nach ab wie an einer Feder, heisst das Blatt fiedernervig. Beim Ahorn gehen mehrere starke Nerven vom Stielansatz aus: Es ist handnervig.',
      fr: 'Si elles partent l’une après l’autre comme sur une plume, la feuille est penninerve. Chez l’érable, plusieurs fortes nervures partent du haut du pétiole : la feuille est palminerve.',
      it: 'Se partono una dopo l’altra come in una penna, la foglia è penninervia. Nell’acero più nervature forti partono dal picciolo: la foglia è palminervia.',
      en: 'If they branch off one after another as in a feather, the leaf is pinnately veined. In the maple several strong veins start at the top of the stalk: it is palmately veined.',
      es: 'Si salen uno tras otro como en una pluma, la hoja es penninervia. En el arce varios nervios fuertes salen del pecíolo: la hoja es palminervia.'
    },
    bl_netz: { de: 'Netz der feinen Adern', fr: 'Réseau des nervures fines', it: 'Rete di nervature sottili', en: 'Network of fine veins', es: 'Red de nervios finos' },
    bl_netz_s: {
      de: 'Zwischen den Seitennerven verzweigen sich die Adern immer feiner. Im Gegenlicht wird dieses Netz sichtbar.',
      fr: 'Entre les nervures secondaires, d’autres se ramifient de plus en plus finement. À contre-jour, ce réseau devient visible.',
      it: 'Tra le nervature secondarie le vene si ramificano sempre più sottili. In controluce questa rete diventa visibile.',
      en: 'Between the side veins ever finer veins branch off. Against the light this network becomes visible.',
      es: 'Entre los nervios secundarios, otros se ramifican cada vez más finos. A contraluz esta red se hace visible.'
    },
    bl_netz_m: {
      de: 'Die feinsten Adern machen den grössten Teil der gesamten Aderlänge aus, in einer Untersuchung an vielen Arten im Mittel rund 84 %. Sie bringen das Wasser zu den Zellen.',
      fr: 'Les nervures les plus fines représentent la plus grande part de la longueur totale : environ 84 % en moyenne dans une étude sur de nombreuses espèces. Elles amènent l’eau aux cellules.',
      it: 'Le nervature più sottili costituiscono la maggior parte della lunghezza totale: in media circa l’84 % in uno studio su molte specie. Portano l’acqua alle cellule.',
      en: 'The finest veins make up most of the total vein length: about 84% on average in a study of many species. They bring the water to the cells.',
      es: 'Los nervios más finos forman la mayor parte de la longitud total: de media, cerca del 84 % en un estudio con muchas especies. Llevan el agua a las células.'
    },
    bl_stiel: { de: 'Blattstiel', fr: 'Pétiole', it: 'Picciolo', en: 'Leaf stalk (petiole)', es: 'Pecíolo' },
    bl_stiel_s: {
      de: 'Er verbindet die Spreite mit dem Zweig und trägt sie. Durch ihn fliessen Wasser und Zucker.',
      fr: 'Il relie le limbe au rameau et le porte. L’eau et le sucre passent par lui.',
      it: 'Collega la lamina al ramo e la sostiene. L’acqua e lo zucchero passano da qui.',
      en: 'It joins the blade to the twig and carries it. Water and sugar flow through it.',
      es: 'Une el limbo a la ramita y lo sostiene. Por él pasan el agua y el azúcar.'
    },
    bl_stiel_m: {
      de: 'Seine Länge ist ein Merkmal: Beim Spitzahorn wird er 5 bis 15 cm lang, bei der Stieleiche rund 1 cm oder weniger. Fehlt er ganz, heisst das Blatt sitzend.',
      fr: 'Sa longueur est un critère : 5 à 15 cm chez l’érable plane, 1 cm environ ou moins chez le chêne pédonculé. S’il manque, la feuille est dite sessile.',
      it: 'La sua lunghezza è un carattere utile: da 5 a 15 cm nell’acero riccio, circa 1 cm o meno nella farnia. Se manca, la foglia si dice sessile.',
      en: 'Its length is a useful feature: 5 to 15 cm in the Norway maple, about 1 cm or less in the pedunculate oak. If there is none, the leaf is called sessile.',
      es: 'Su longitud es un rasgo útil: de 5 a 15 cm en el arce real, cerca de 1 cm o menos en el roble común. Si falta, la hoja se llama sentada (sésil).'
    },
    bl_knospe: { de: 'Achselknospe', fr: 'Bourgeon axillaire', it: 'Gemma ascellare', en: 'Axillary bud', es: 'Yema axilar' },
    bl_knospe_s: {
      de: 'Sie sitzt im Winkel zwischen Blattstiel und Zweig. Aus ihr kann ein neuer Seitentrieb wachsen.',
      fr: 'Il se trouve dans l’angle entre le pétiole et le rameau. Une nouvelle pousse latérale peut en sortir.',
      it: 'Si trova nell’angolo tra picciolo e ramo. Da essa può crescere un nuovo germoglio laterale.',
      en: 'It sits in the angle between leaf stalk and twig. A new side shoot can grow from it.',
      es: 'Está en el ángulo entre el pecíolo y la ramita. De ella puede crecer un nuevo brote lateral.'
    },
    bl_knospe_m: {
      de: 'Sie zeigt, was ein ganzes Blatt ist: Am Grund eines gefiederten Blatts sitzt eine Knospe, am Grund der einzelnen Blättchen keine. Bei der Esche ist sie schwarz.',
      fr: 'Il montre ce qu’est une feuille entière : à la base d’une feuille pennée, il y a un bourgeon, à la base de chaque foliole, non. Chez le frêne, il est noir.',
      it: 'Mostra che cosa è una foglia intera: alla base di una foglia pennata c’è una gemma, alla base delle singole foglioline no. Nel frassino è nera.',
      en: 'It shows what a whole leaf is: at the base of a pinnate leaf there is a bud, at the base of each leaflet there is none. In the ash it is black.',
      es: 'Muestra qué es una hoja entera: en la base de una hoja pinnada hay una yema, en la base de cada folíolo no. En el fresno es negra.'
    },
    bl_nebenblatt: { de: 'Nebenblätter', fr: 'Stipules', it: 'Stipole', en: 'Stipules', es: 'Estípulas' },
    bl_nebenblatt_s: {
      de: 'Ein Paar kleiner Blättchen am Grund des Blattstiels. Bei der Buche fallen sie früh ab.',
      fr: 'Une paire de petites lames à la base du pétiole. Chez le hêtre, elles tombent tôt.',
      it: 'Un paio di piccole lamine alla base del picciolo. Nel faggio cadono presto.',
      en: 'A pair of small blades at the base of the leaf stalk. In the beech they drop early.',
      es: 'Un par de pequeñas láminas en la base del pecíolo. En el haya caen pronto.'
    },
    bl_nebenblatt_m: {
      de: 'An ausgewachsenen Buchenblättern fehlen sie deshalb meist; hier sind sie zum Vergleich gezeichnet. Der Ahorn hat keine.',
      fr: 'C’est pourquoi elles manquent souvent aux feuilles adultes du hêtre ; elles sont dessinées ici pour comparer. L’érable n’en a pas.',
      it: 'Per questo mancano di solito alle foglie adulte del faggio; qui sono disegnate per confronto. L’acero non ne ha.',
      en: 'That is why they are usually missing on full-grown beech leaves; here they are drawn for comparison. The maple has none.',
      es: 'Por eso suelen faltar en las hojas adultas del haya; aquí están dibujadas para comparar. El arce no tiene.'
    },
    bl_unterseite: { de: 'Unterseite', fr: 'Face inférieure', it: 'Pagina inferiore', en: 'Underside', es: 'Envés' },
    bl_unterseite_s: {
      de: 'Sie ist bei der Rotbuche heller als die Oberseite. In der Regel liegen hier die Spaltöffnungen.',
      fr: 'Chez le hêtre, elle est plus claire que la face supérieure. En règle générale, les stomates se trouvent ici.',
      it: 'Nel faggio è più chiara della pagina superiore. Di regola gli stomi si trovano qui.',
      en: 'In the beech it is paler than the upper side. As a rule the stomata are found here.',
      es: 'En el haya es más clara que el haz. Por lo general, los estomas se encuentran aquí.'
    },
    bl_unterseite_m: {
      de: 'Haare auf der Unterseite sind ein gutes Merkmal: Die Winterlinde trägt bräunliche Haarbüschel in den Winkeln der Adern.',
      fr: 'Les poils de la face inférieure sont un bon critère : le tilleul à petites feuilles porte des touffes brunâtres à l’aisselle des nervures.',
      it: 'I peli della pagina inferiore sono un buon carattere: il tiglio selvatico porta ciuffi brunastri agli angoli delle nervature.',
      en: 'Hairs on the underside are a good feature: the small-leaved linden has brownish tufts in the angles of the veins.',
      es: 'Los pelos del envés son un buen rasgo: el tilo de hoja pequeña lleva mechones parduscos en los ángulos de los nervios.'
    },
    /* Fichte: eigene Teile */
    bl_nadel: { de: 'Nadel der Fichte', fr: 'Aiguille de l’épicéa', it: 'Ago dell’abete rosso', en: 'Spruce needle', es: 'Acícula de la pícea' },
    bl_nadel_s: {
      de: 'Eine Nadel ist ein schmales, festes Blatt. Bei der Fichte ist sie im Querschnitt vierkantig und stechend spitz.',
      fr: 'Une aiguille est une feuille étroite et ferme. Chez l’épicéa, elle est quadrangulaire en coupe et piquante.',
      it: 'Un ago è una foglia stretta e rigida. Nell’abete rosso ha sezione quadrangolare e una punta pungente.',
      en: 'A needle is a narrow, firm leaf. In the spruce it is four-sided in cross-section and prickly at the tip.',
      es: 'Una acícula es una hoja estrecha y firme. En la pícea tiene sección cuadrangular y punta punzante.'
    },
    bl_nadel_m: {
      de: 'Fichtennadeln sind meist 1 bis 2,5 cm lang, stehen einzeln rund um den Zweig und bleiben meist 5 bis 7 Jahre daran.',
      fr: 'Les aiguilles d’épicéa mesurent le plus souvent 1 à 2,5 cm, sont isolées tout autour du rameau et y restent en général 5 à 7 ans.',
      it: 'Gli aghi dell’abete rosso sono lunghi di solito da 1 a 2,5 cm, stanno singoli tutt’intorno al ramo e vi restano in genere da 5 a 7 anni.',
      en: 'Spruce needles are usually 1 to 2.5 cm long, stand singly all around the twig and usually stay on it for 5 to 7 years.',
      es: 'Las acículas de la pícea suelen medir de 1 a 2,5 cm, nacen solas alrededor de la ramita y suelen durar en ella de 5 a 7 años.'
    },
    bl_nadelkissen: { de: 'Nadelkissen', fr: 'Coussinet foliaire', it: 'Cuscinetto fogliare', en: 'Needle peg (pulvinus)', es: 'Cojinete foliar (pulvínulo)' },
    bl_nadelkissen_s: {
      de: 'Jede Fichtennadel sitzt auf einem kleinen braunen Höcker. Fällt sie ab, bleibt er stehen und macht den Zweig rau.',
      fr: 'Chaque aiguille d’épicéa est portée par une petite bosse brune. Quand elle tombe, la bosse reste et rend le rameau rugueux.',
      it: 'Ogni ago dell’abete rosso sta su una piccola sporgenza bruna. Quando cade, la sporgenza resta e rende ruvido il ramo.',
      en: 'Every spruce needle sits on a small brown peg. When the needle falls, the peg remains and makes the twig rough.',
      es: 'Cada acícula de la pícea se asienta en un pequeño resalte pardo. Cuando cae, el resalte queda y hace áspera la ramita.'
    },
    bl_nadelkissen_m: {
      de: 'Daran erkennt man die Fichte: Die Nadeln der Tanne haben einen flachen, runden Fuss, und ihr Zweig bleibt glatt.',
      fr: 'C’est ainsi qu’on reconnaît l’épicéa : les aiguilles du sapin ont un pied plat et rond, et leur rameau reste lisse.',
      it: 'Così si riconosce l’abete rosso: gli aghi dell’abete bianco hanno un piede piatto e rotondo e il loro ramo resta liscio.',
      en: 'This is how to tell a spruce: the needles of the fir have a flat, round foot, and its twig stays smooth.',
      es: 'Así se reconoce la pícea: las acículas del abeto tienen un pie plano y redondo, y su ramita queda lisa.'
    },
    bl_endknospe: { de: 'Endknospe der Fichte', fr: 'Bourgeon terminal (épicéa)', it: 'Gemma apicale (abete rosso)', en: 'Terminal bud (spruce)', es: 'Yema terminal (pícea)' },
    bl_endknospe_s: {
      de: 'Sie sitzt an der Spitze des Triebs. Aus ihr wächst das nächste Stück des Zweigs.',
      fr: 'Il se trouve à l’extrémité de la pousse. La portion suivante du rameau en sort.',
      it: 'Si trova sulla punta del germoglio. Da essa cresce il prossimo tratto del ramo.',
      en: 'It sits at the tip of the shoot. The next stretch of the twig grows from it.',
      es: 'Está en la punta del brote. De ella crece el siguiente tramo de la ramita.'
    },
    bl_endknospe_m: {
      de: 'Fichtenknospen sind rotbraun und zugespitzt. Die Endknospe des Leittriebs ist meist grösser als die seitlichen.',
      fr: 'Les bourgeons de l’épicéa sont brun-rouge et pointus. Le bourgeon terminal de la pousse principale est généralement plus gros que les latéraux.',
      it: 'Le gemme dell’abete rosso sono bruno-rossicce e appuntite. La gemma apicale del germoglio principale è di solito più grande di quelle laterali.',
      en: 'Spruce buds are reddish brown and pointed. The terminal bud of the leading shoot is usually larger than the side buds.',
      es: 'Las yemas de la pícea son pardo rojizas y puntiagudas. La yema terminal del brote principal suele ser mayor que las laterales.'
    },
    bl_spaltreihen: { de: 'Spaltöffnungen der Nadel', fr: 'Stomates de l’aiguille', it: 'Stomi dell’ago', en: 'Stomata of the needle', es: 'Estomas de la acícula' },
    bl_spaltreihen_s: {
      de: 'Sie liegen in feinen Reihen auf allen vier Seiten der Fichtennadel. Darum ist sie rundum etwa gleich grün.',
      fr: 'Ils forment de fines rangées sur les quatre faces de l’aiguille d’épicéa. C’est pourquoi elle est à peu près du même vert partout.',
      it: 'Formano file sottili su tutte e quattro le facce dell’ago dell’abete rosso. Per questo è più o meno dello stesso verde tutt’intorno.',
      en: 'They lie in fine rows on all four sides of the spruce needle. That is why it is about equally green all round.',
      es: 'Forman hileras finas en las cuatro caras de la acícula de la pícea. Por eso es casi igual de verde por todos los lados.'
    },
    bl_spaltreihen_m: {
      de: 'Im Modell sind die Reihen deutlicher als in Wirklichkeit. Bei der Tanne bilden sie auf der Unterseite der Nadel helle Streifen.',
      fr: 'Dans le modèle, les rangées sont plus nettes qu’en réalité. Chez le sapin, elles forment des bandes claires sur la face inférieure de l’aiguille.',
      it: 'Nel modello le file sono più evidenti che in realtà. Nell’abete bianco formano strisce chiare sulla pagina inferiore dell’ago.',
      en: 'In the model the rows are clearer than in reality. In the fir they form pale stripes on the underside of the needle.',
      es: 'En el modelo las hileras se ven más marcadas que en la realidad. En el abeto forman bandas claras en el envés de la acícula.'
    },
    bl_q1: {
      de: 'Lehrbuch: Grieb 2020, Der Werker. Grundlagen Gartenbau, Verlag Eugen Ulmer (Laubblatt, Blattrand)',
      fr: 'Manuel : Grieb 2020, Der Werker. Grundlagen Gartenbau, éditions Eugen Ulmer (feuille, bord)',
      it: 'Manuale: Grieb 2020, Der Werker. Grundlagen Gartenbau, editore Eugen Ulmer (foglia, margine)',
      en: 'Textbook: Grieb 2020, Der Werker. Grundlagen Gartenbau, Eugen Ulmer publishers (leaf, leaf margin)',
      es: 'Manual: Grieb 2020, Der Werker. Grundlagen Gartenbau, editorial Eugen Ulmer (hoja, borde)'
    },
    bl_q2: {
      de: 'Baumarten: Bayerische Landesanstalt für Wald und Forstwirtschaft, Reihe LWF Wissen',
      fr: 'Espèces d’arbres : Bayerische Landesanstalt für Wald und Forstwirtschaft, série LWF Wissen',
      it: 'Specie di alberi: Bayerische Landesanstalt für Wald und Forstwirtschaft, collana LWF Wissen',
      en: 'Tree species: Bayerische Landesanstalt für Wald und Forstwirtschaft, LWF Wissen series',
      es: 'Especies de árboles: Bayerische Landesanstalt für Wald und Forstwirtschaft, serie LWF Wissen'
    },
    bl_q3: {
      de: 'Feine Adern: Sack u. a. 2012, Nature Communications 3, 837',
      fr: 'Nervures fines : Sack et al. 2012, Nature Communications 3, 837',
      it: 'Nervature sottili: Sack et al. 2012, Nature Communications 3, 837',
      en: 'Fine veins: Sack et al. 2012, Nature Communications 3, 837',
      es: 'Nervios finos: Sack et al. 2012, Nature Communications 3, 837'
    }
  });
})();
