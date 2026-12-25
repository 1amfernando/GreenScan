/* GreenScan · Atelier · Szene „Im Stamm" (stamm)
 *
 * Ein Stueck Baumstamm, rund 40 cm breit. Oben ist ein Keil bis zum Mark herausgesaegt: So sieht man zugleich die Rinde aussen,
 * den Querschnitt oben und zwei Laengsschnitte. Vorn sind Borke und Bast stufenweise abgetragen, unten laeuft der Stamm ins Dunkle.
 *
 * Wie es gebaut ist:
 *   1. Der Stamm hat EINE Groesse, den Holzradius R(Alter). Jede Ecke kennt nur ihren Winkel, ihre Schicht und ihre Hoehe; den Ort
 *      rechnet der Eckenschatter aus R. Darum waechst alles gleitend, ohne dass je eine Geometrie neu entsteht.
 *   2. Die Schnittflaechen malt der Bildpunkt-Schatter: Aus dem Abstand zur Mitte wird ueber eine kleine Tabelle das Jahr — Holz, das
 *      einmal gebildet ist, bleibt an seinem Platz, neue Ringe kommen aussen dazu. Scharf in jeder Vergroesserung.
 *   3. Die Rinde ist ein gerechnetes Bild je Baumart (Farbe und Hoehe). Dieselbe Hoehe verschiebt die Ecken und kippt das Licht je
 *      Bildpunkt. Beim Wechsel der Art gleitet das alte Bild ins neue.
 *   4. Wasser, Zucker und Sauerstoff rechnen ihren Ort je Bild aus R: Sie wandern mit, wenn der Stamm waechst.
 *
 * Fachlich (Lehrbuch): Das Kambium bildet nach innen Holz, nach aussen Bast. Wasser steigt im aeusseren Splintholz, bei ringporigen
 * Arten wie der Eiche vor allem im juengsten Ring. Zucker wandert im Bast dorthin, wo er gebraucht wird. Sauerstoff kommt durch die
 * Korkporen (Lentizellen) zum lebenden Gewebe, nicht ueber die Leitungsbahnen vom Blatt.
 */
(function () {
  'use strict';
  var A = window.GSAtelier;
  if (!A) return;

  /* ================================================================ 1 · Rindenbilder aus Rechnung */
  function klemm(x, a, b) { return x < a ? a : x > b ? b : x; }
  function stufe(a, b, x) { var t = (x - a) / (b - a); t = t < 0 ? 0 : t > 1 ? 1 : t; return t * t * (3 - 2 * t); }
  function h2(x, y, s) { var n = Math.imul(x + 1009, 374761393) + Math.imul(y + 2503, 668265263) + Math.imul(s + 17, 1274126177) | 0; n = Math.imul(n ^ n >>> 13, 1274126177); n = Math.imul(n ^ n >>> 15, 1597334677); return ((n ^ n >>> 16) >>> 0) / 4294967296; }
  /** Weiches Rauschen als Feld B × B: px × py Gitterpunkte, nahtlos kachelbar, 0…1. */
  function feld(B, px, py, s) {
    var a = new Float32Array(B * B), xi = new Uint16Array(B), xf = new Float32Array(B), z = new Float32Array(px + 1), p = new Float32Array(px), q = new Float32Array(px), i, j, k, t, o = 0, y, yi, yf, alt = -1;
    for (i = 0; i < B; i++) { t = i / B * px; k = Math.floor(t); xi[i] = k; t -= k; xf[i] = t * t * (3 - 2 * t); }
    for (j = 0; j < B; j++) {
      y = j / B * py; yi = Math.floor(y); yf = y - yi; yf = yf * yf * (3 - 2 * yf);
      if (yi !== alt) { for (k = 0; k < px; k++) { p[k] = h2(k, yi, s); q[k] = h2(k, (yi + 1) % py, s); } alt = yi; }
      for (k = 0; k < px; k++) z[k] = p[k] + (q[k] - p[k]) * yf;
      z[px] = z[0];
      for (i = 0; i < B; i++) { k = xi[i]; a[o++] = z[k] + (z[k + 1] - z[k]) * xf[i]; }
    }
    return a;
  }
  /** Mehrere Lagen davon uebereinander, 0…1. */
  function wolke(B, px, py, s, okt) {
    var a = null, g = 0.5, sum = 0, n, i, f;
    for (n = 0; n < okt && px < B && py < B; n++) {
      f = feld(B, px, py, s + n * 7); sum += g;
      if (!a) { a = f; for (i = 0; i < a.length; i++) a[i] *= g; } else for (i = 0; i < a.length; i++) a[i] += f[i] * g;
      px *= 2; py *= 2; g *= 0.5;
    }
    g = 1 / sum; for (i = 0; i < a.length; i++) a[i] *= g;
    return a;
  }
  /** Platten mit Fugen (Zellen um gestreute Punkte), nahtlos: d = Abstand zur Fuge in Kachelbreiten, w = Wert der Platte 0…1. */
  function platten(B, nx, ny, s, streck, wx, wy, kx, ky, unruhe) {
    var N = B * B, d = new Float32Array(N), w = new Float32Array(N), i, j, o = 0, x, y, xi, yi, a, b, k, best, bi, cx, cy, hx, hy, dx, dy, e, m, ax, ay, rand;
    var px = new Float32Array(15), py = new Float32Array(15), pw = new Float32Array(15), sx = new Float32Array(nx * ny), sy = new Float32Array(nx * ny), sw = new Float32Array(nx * ny), mx = nx * nx, my = ny * ny * streck * streck;
    for (j = 0; j < ny; j++) for (i = 0; i < nx; i++) { k = j * nx + i; sx[k] = 0.5 + (h2(i, j, s) - 0.5) * unruhe; sy[k] = 0.5 + (h2(i, j, s + 1) - 0.5) * Math.min(1, unruhe * 1.25); sw[k] = h2(i, j, s + 2); }
    for (j = 0; j < B; j++) for (i = 0; i < B; i++, o++) {
      x = i / B * nx + (wx[o] - 0.5) * kx; y = j / B * ny + (wy[o] - 0.5) * ky; xi = Math.floor(x); yi = Math.floor(y); best = 1e9; bi = 0; k = 0;
      for (b = -1; b <= 1; b++) { cy = yi + b; hy = ((cy % ny) + ny) % ny; for (a = -2; a <= 2; a++, k++) {
        cx = xi + a; hx = ((cx % nx) + nx) % nx; m = hy * nx + hx; dx = cx + sx[m] - x; dy = (cy + sy[m] - y) * streck; px[k] = dx; py[k] = dy; pw[k] = sw[m]; e = dx * dx + dy * dy; if (e < best) { best = e; bi = k; }
      } }
      ax = px[bi]; ay = py[bi]; rand = 9;
      for (k = 0; k < 15; k++) { if (k === bi) continue; dx = px[k] - ax; dy = py[k] - ay; e = dx * dx * mx + dy * dy * my; if (e < 1e-6) continue; m = ((px[k] + ax) * dx + (py[k] + ay) * dy) * 0.5 / Math.sqrt(e); if (m < rand) rand = m; }
      d[o] = rand; w[o] = pw[bi];
    }
    return { d: d, w: w };
  }
  /** Verdoppelt ein Feld weich (was grob genuegt, wird in halber Groesse gerechnet). */
  function gross(a, b) {
    var B = b * 2, z = new Float32Array(B * B), i, j, i0, i1, j0, j1, fx, fy, p, q;
    for (j = 0; j < B; j++) { fy = (j - 0.5) / 2; j0 = Math.floor(fy); fy -= j0; j1 = (j0 + 1) % b; j0 = (j0 + b) % b;
      for (i = 0; i < B; i++) { fx = (i - 0.5) / 2; i0 = Math.floor(fx); fx -= i0; i1 = (i0 + 1) % b; i0 = (i0 + b) % b;
        p = a[j0 * b + i0] + (a[j0 * b + i1] - a[j0 * b + i0]) * fx; q = a[j1 * b + i0] + (a[j1 * b + i1] - a[j1 * b + i0]) * fx; z[j * B + i] = p + (q - p) * fy; } }
    return z;
  }
  /** Linsen (Korkporen, Querstriche): [x, y, halbe Laenge, halbe Hoehe] in Kachelmass, das Maximum bleibt stehen. */
  function linsen(B, liste, rau) {
    var a = new Float32Array(B * B), n, l, i, j, x, y, dx, dy, ix, iy, e, w, hx, hy;
    for (n = 0; n < liste.length; n++) {
      l = liste[n]; hx = Math.ceil(l[2] * B) + 1; hy = Math.ceil(l[3] * B * 1.4) + 1; x = l[0] * B; y = l[1] * B;
      for (j = -hy; j <= hy; j++) for (i = -hx; i <= hx; i++) {
        ix = Math.floor(x) + i; iy = Math.floor(y) + j; dx = (ix - x) / (l[2] * B); dy = (iy - y) / (l[3] * B); ix = ((ix % B) + B) % B; iy = ((iy % B) + B) % B;
        e = iy * B + ix; w = 1 - dx * dx; if (w <= 0) continue; w = 1 - Math.abs(dy) / (Math.sqrt(w) * (0.75 + 0.5 * (rau ? rau[e] : 0.5))); if (w > a[e]) a[e] = w;
      }
    }
    return a;
  }
  /** Legt an jede Korkpore eine senkrechte Rinne (d = Abstand zur Fuge): In rissiger Borke sitzen sie am Grund der Risse. */
  function rinneAn(d, B, poren, f) {
    var n, i, j, x, y, dx, dy, o, k, bx = Math.ceil(0.05 * B), by = Math.ceil(0.075 * B);
    for (n = 0; n < poren.length; n++) { x = poren[n][0] * B; y = poren[n][1] * B;
      for (j = -by; j <= by; j++) for (i = -bx; i <= bx; i++) { dy = j / by; o = (((Math.floor(y) + j) % B + B) % B) * B + ((Math.floor(x) + i) % B + B) % B; dx = Math.abs(i / B + (f[o] - 0.5) * 0.012 * Math.min(1, Math.abs(dy) * 4)); k = Math.max(0, dx - 0.004) + 0.03 * Math.pow(Math.abs(dy), 3); if (k < d[o]) d[o] = k; } }
  }
  function hex(s) { return [parseInt(s.slice(1, 3), 16), parseInt(s.slice(3, 5), 16), parseInt(s.slice(5, 7), 16)]; }
  var F = [0, 0, 0];                                                       // die Farbe, an der gerade gemischt wird
  function misch3(a, b, t) { F[0] = a[0] + (b[0] - a[0]) * t; F[1] = a[1] + (b[1] - a[1]) * t; F[2] = a[2] + (b[2] - a[2]) * t; }
  function zu(c, t) { F[0] += (c[0] - F[0]) * t; F[1] += (c[1] - F[1]) * t; F[2] += (c[2] - F[2]) * t; }
  function mal(k) { F[0] *= k; F[1] *= k; F[2] *= k; }

  /* Jede Art malt B × B Punkte: Farbe in F, dann aus(i, hoehe). `poren` sind die Korkporen, durch die in der Szene Sauerstoff geht.
     Zurueck kommt eine Liste kleiner Schritte: Beim Wechsel der Art macht jedes Bild einen davon, so bleibt nichts stehen. */
  var BILD = {}, TEILE = 8;
  function zeilen(S, B, fn) { var k, N = B * B; function stueck(a, b) { return function () { fn(a, b); }; } for (k = 0; k < TEILE; k++) S.push(stueck(Math.round(k * B / TEILE) * B, k === TEILE - 1 ? N : Math.round((k + 1) * B / TEILE) * B)); return S; }
  BILD.eiche = function (B, poren, aus) {
    var b = B / 2, w1, w2, d, pw, qd, breit, f, g, ge, lp, i, h, r, k, l, w, S = [
      function () { w1 = wolke(b, 6, 4, 3, 4); w2 = wolke(b, 9, 4, 13, 3); breit = gross(wolke(b, 8, 4, 61, 3), b); },
      function () { var P = platten(b, 17, 3, 5, 1.2, w1, w2, 1.9, 0.75, 0.86); d = gross(P.d, b); pw = gross(P.w, b); },
      function () { qd = gross(platten(b, 19, 15, 15, 0.8, w1, w2, 1.9, 1.6, 0.9).d, b); },
      function () { f = wolke(B, 70, 12, 21, 3); ge = wolke(B, 7, 5, 51, 3); },
      function () { g = wolke(B, 90, 90, 31, 3); lp = linsen(B, poren.map(function (p) { return [p[0], p[1], 0.012, 0.0075]; }), g); rinneAn(d, B, poren, f); }];
    var tief = hex('#1f130c'), rot = hex('#5d4030'), grau = hex('#7a6a59'), hell = hex('#a99a86'), moos = hex('#7f8456'), pore = hex('#b88a5e');
    return zeilen(S, B, function (von, bis) { for (i = von; i < bis; i++) {
      w = 0.021 * (0.35 + 1.35 * breit[i]) * (0.7 + 0.6 * f[i]);
      l = d[i] / w; l = l > 1 ? 1 : l; l = 1 - (1 - l) * (1 - l);                                   // Rinne: steile Flanke, runde Schulter
      k = 1 - qd[i] / (0.0045 * (0.3 + 1.3 * g[i])); k = k < 0 ? 0 : k * stufe(0.4, 0.6, breit[i]);    // Querrisse brechen die Rippe
      r = 1 - Math.abs(2 * f[i] - 1); r = r * r * r * r * r;
      h = l * (0.8 + 0.2 * pw[i]) * (1 - 0.2 * k) - 0.14 * r * l + (g[i] - 0.5) * 0.17 * (0.35 + l);
      k = stufe(0.0, 0.5, lp[i]); h = h + (0.15 - h) * k;
      h = klemm(h * 0.95 + 0.03, 0, 1);
      misch3(tief, rot, stufe(0.0, 0.4, h)); zu(grau, stufe(0.36, 0.72, h)); zu(hell, stufe(0.66, 0.96, h) * (0.3 + 0.7 * g[i]));
      zu(moos, stufe(0.58, 0.82, ge[i]) * 0.22 * stufe(0.2, 0.7, h)); mal(0.86 + 0.28 * g[i]); if (k > 0) zu(pore, k * 0.8);
      aus(i, h);
    } });
  };
  BILD.foehre = function (B, poren, aus) {
    var b = B / 2, d, pw, s1, s2, g, lp, i, h, t, st, fr, p, kante, k, S = [
      function () { var P = platten(b, 7, 4, 9, 1.2, wolke(b, 7, 6, 3, 4), wolke(b, 7, 6, 13, 4), 1.25, 0.9, 0.9); d = gross(P.d, b); pw = gross(P.w, b); },
      function () { s1 = wolke(B, 12, 8, 23, 4); }, function () { s2 = wolke(B, 28, 18, 27, 3); rinneAn(d, B, poren, s2); },
      function () { g = wolke(B, 80, 110, 31, 3); lp = linsen(B, poren.map(function (p) { return [p[0], p[1], 0.011, 0.007]; }), g); }];
    var tief = hex('#351d14'), dunkel = hex('#5f3828'), rot = hex('#a4613f'), orange = hex('#c98a5c'), grau = hex('#99877e'), pore = hex('#d0a57c');
    return zeilen(S, B, function (von, bis) { for (i = von; i < bis; i++) {
      p = klemm((d[i] + (g[i] - 0.5) * 0.004 + (s2[i] - 0.5) * 0.012 - 0.001) / 0.021, 0, 0.999) * 4; k = p - Math.floor(p); p = (Math.floor(p) + stufe(0.0, 0.4, k)) / 4;       // Flanken in Lagen
      t = (s1[i] * 0.7 + s2[i] * 0.3 - 0.28) * 1.9 + (pw[i] - 0.5) * 0.3 + stufe(0.006, 0.07, d[i]) * 0.35; t = klemm(t, 0, 0.999) * 5;
      st = Math.floor(t); fr = t - st; kante = stufe(0.0, 0.16, fr);                              // Schuppen: Stufen mit steiler Kante
      h = p * (0.42 + 0.115 * (st + kante)) + (g[i] - 0.5) * 0.07; k = stufe(0.0, 0.5, lp[i]); h = klemm(h + (0.12 - h) * k, 0, 1);
      misch3(dunkel, rot, stufe(0.4, 0.66, h)); zu(orange, (h2(st, Math.floor(pw[i] * 97), 5) * 0.6 + 0.12) * stufe(0.45, 0.7, h)); zu(grau, stufe(0.66, 0.96, h) * 0.75);
      mal((0.66 + 0.34 * kante) * (0.84 + 0.32 * g[i])); zu(tief, 1 - p); if (k > 0) zu(pore, k * 0.75);
      aus(i, h);
    } });
  };
  BILD.platane = function (B, poren, aus) {
    var a, c, e, g, ge, lp, kurz, i, t, h, l1, l2, l3, l4, p, k, z = 40, K = [];
    for (i = 0; i < 240; i++) K.push([h2(z += 3, i, 7), h2(z, i, 8), 0.0026 + 0.003 * h2(z, i, 9), 0.0018]);
    var S = [function () { a = wolke(B, 5, 4, 3, 4); }, function () { c = wolke(B, 7, 6, 19, 4); }, function () { e = wolke(B, 13, 11, 29, 3); }, function () { ge = wolke(B, 24, 20, 37, 3); },
      function () { g = wolke(B, 100, 100, 31, 2); lp = linsen(B, poren.map(function (p) { return [p[0], p[1], 0.013, 0.006]; }), g); kurz = linsen(B, K, null); }];
    var hell = hex('#e3cfa2'), creme = hex('#cbb88b'), oliv = hex('#a59a70'), grau = hex('#8e8070'), dunkel = hex('#6a5f52'), pore = hex('#8d5f3f');
    return zeilen(S, B, function (von, bis) { for (i = von; i < bis; i++) {
      t = a[i] * 0.75 + e[i] * 0.25; p = c[i] * 0.8 + e[i] * 0.2;
      l1 = stufe(0.415, 0.424, t); l2 = stufe(0.505, 0.512, p); l3 = stufe(0.545, 0.552, t); l4 = stufe(0.6, 0.606, p);
      h = 0.14 + 0.2 * l1 + 0.2 * l2 + 0.22 * l3 + 0.18 * l4;
      misch3(hell, creme, l1); zu(oliv, l2 * 0.8); zu(grau, l3 * 0.85); zu(dunkel, l4 * 0.75);
      /* Kante der Platte: feiner Schatten auf der tieferen Seite */
      k = Math.max(schatt(t, 0.415, 0.008), schatt(p, 0.505, 0.007), schatt(t, 0.545, 0.007), schatt(p, 0.6, 0.006));
      mal((0.86 + 0.16 * g[i] + 0.14 * ge[i]) * (1 - 0.42 * k)); h += (g[i] - 0.5) * 0.05;
      k = stufe(0.05, 0.5, kurz[i]) * 0.5; zu(dunkel, k * 0.8); k = stufe(0.0, 0.5, lp[i]); h += k * 0.12; if (k > 0) zu(pore, k * 0.85);
      aus(i, klemm(h, 0, 1));
    } });
    function schatt(x, kante, breit) { x = (kante - x) / breit; return x < 0 || x > 1 ? 0 : 1 - x; }
  };
  BILD.birke = function (B, poren, aus) {
    var z = 1, L = [], K = [], i, g, q, ge, f, ra, lang, kurz, h, l, k, r, o, x, y, dx, dy, m, raute, kr, rd;
    function rnd() { z++; return h2(z, z * 3 + 1, 77); }
    for (i = 0; i < 46; i++) L.push([rnd(), rnd(), 0.012 + 0.07 * Math.pow(rnd(), 2.2), 0.0017 + 0.0016 * rnd()]);
    for (i = 0; i < poren.length; i++) L.push([poren[i][0], poren[i][1], 0.042, 0.0042]);
    for (i = 0; i < 260; i++) K.push([rnd(), rnd(), 0.003 + 0.010 * rnd(), 0.0009 + 0.0008 * rnd()]);
    var S = [function () { g = wolke(B, 90, 60, 31, 3); lang = linsen(B, L, g); kurz = linsen(B, K, null); }, function () { q = wolke(B, 3, 60, 37, 3); }, function () { ge = wolke(B, 5, 7, 43, 3); }, function () { f = wolke(B, 44, 18, 47, 4); }, function () { ra = wolke(B, 24, 24, 53, 3); }];
    /* Rauten: Mitte x, y, halbe Breite, halbe Hoehe. Unten am Stamm mehr und groesser. */
    var R = [[0.17, 0.2, 0.075, 0.1], [0.9, 0.12, 0.075, 0.12], [0.4, 0.06, 0.08, 0.11], [0.62, 0.17, 0.05, 0.075], [0.7, 0.52, 0.034, 0.045], [0.56, 0.8, 0.026, 0.032]];
    var weiss = hex('#efeae0'), creme = hex('#e0d1b8'), rosa = hex('#dbbba0'), braun = hex('#4c4038'), schwarz = hex('#1b1714'), kork = hex('#665a50');
    return zeilen(S, B, function (von, bis) { for (o = von; o < bis; o++) {
      x = (o % B) / B; y = Math.floor(o / B) / B; raute = -1;
      for (k = 0; k < R.length; k++) { dx = x - R[k][0]; dx -= Math.round(dx); dy = y - R[k][1]; m = 1 - Math.abs(dx) / R[k][2] - Math.abs(dy) / R[k][3] + (ra[o] - 0.5) * 1.1; if (m > raute) raute = m; }
      r = stufe(0.0, 0.05, raute); l = stufe(0.1, 0.5, lang[o]); k = stufe(0.05, 0.5, kurz[o]);
      misch3(weiss, creme, stufe(0.42, 0.75, q[o])); zu(rosa, stufe(0.58, 0.8, ge[o]) * 0.45); mal(0.93 + 0.12 * g[o]);
      zu(braun, Math.max(l * 0.92, k * 0.7)); rd = stufe(-0.12, -0.02, raute) * (1 - r); zu(braun, rd * 0.22);
      if (r > 0) { kr = stufe(0.47, 0.56, f[o]); zu(kork, r * 0.96); zu(schwarz, r * (1 - kr) * 0.92); } else kr = 0;
      h = 0.42 + (q[o] - 0.5) * 0.07 + (g[o] - 0.5) * 0.03 - 0.07 * l - 0.03 * k + r * (kr * 0.34 - 0.2 + (f[o] - 0.5) * 0.5) + rd * 0.05;
      aus(o, klemm(h, 0, 1));
    } });
  };
  BILD.kirsche = function (B, poren, aus, alt) {
    var z = 500, L = [], K = [], i, j, g, q, ge, rr, lang, kurz, h, l, k, y, o, s, p, w1, w2, st, pl, ab, rs, rd;
    function rnd() { z++; return h2(z, z * 3 + 1, 91); }
    y = 0; while (y < 1) { k = 3 + Math.floor(rnd() * 4); for (j = 0; j < k; j++) if (rnd() < 0.8) L.push([(j + rnd() * 0.8) / k, y + (rnd() - 0.5) * 0.012, 0.022 + 0.065 * rnd(), 0.0045 + 0.0055 * rnd()]); y += 0.03 + 0.05 * rnd(); }
    for (i = 0; i < poren.length; i++) L.push([poren[i][0], poren[i][1], 0.05, 0.0105]);
    for (i = 0; i < 150; i++) K.push([rnd(), rnd(), 0.004 + 0.010 * rnd(), 0.0016 + 0.0014 * rnd()]);
    var S = [function () { g = wolke(B, 110, 90, 31, 3); }, function () { q = wolke(B, 3, 34, 37, 4); }, function () { ge = wolke(B, 3, 16, 43, 4); }, function () { rr = wolke(B, 60, 60, 47, 3); lang = linsen(B, L, rr); kurz = linsen(B, K, null); }];
    /* Alt: Querstreifen loesen sich und rollen am Rand auf, dazwischen reisst die Rinde in Schuppen */
    if (alt) S.push(function () { w1 = wolke(B, 5, 4, 71, 4); w2 = wolke(B, 7, 9, 73, 4); }, function () { st = wolke(B, 2, 9, 79, 4); }, function () { pl = platten(B, 7, 9, 83, 1.1, w1, w2, 1.7, 1.5, 0.9).d; });
    var rot = hex('#8a4d3b'), dunkel = hex('#5b332c'), silber = hex('#a98c7e'), rost = hex('#ab6f47'), rosthell = hex('#c4956a'), braun = hex('#6b3f2c'), grund = hex('#5a4238'), riss = hex('#23130f');
    return zeilen(S, B, function (von, bis) { for (o = von; o < bis; o++) {
      s = q[o]; misch3(dunkel, rot, stufe(0.3, 0.6, s)); zu(silber, stufe(0.48, 0.8, ge[o]) * 0.6); mal(0.92 + 0.14 * g[o]);
      p = 1 - Math.abs(2 * s - 1); p = Math.pow(p, 14); mal(1 - 0.32 * p);                          // feine Querfalten
      l = stufe(0.0, 0.42, lang[o]); k = stufe(0.05, 0.5, kurz[o]);
      if (l > 0) { zu(rost, l * 0.95); zu(rosthell, l * stufe(0.45, 0.75, rr[o])); zu(braun, l * stufe(0.72, 0.95, lang[o]) * 0.8); }
      zu(rost, k * 0.8);
      h = 0.34 + (s - 0.5) * 0.12 + 0.05 * p + (g[o] - 0.5) * 0.02 + l * (0.4 + 0.24 * (rr[o] - 0.5)) - l * stufe(0.74, 0.95, lang[o]) * 0.28 + k * 0.16;
      if (alt) {
        ab = stufe(0.5, 0.56, st[o] + (g[o] - 0.5) * 0.05); rd = 1 - Math.min(1, Math.abs(st[o] - 0.49) / 0.028);      // 0 … noch dran, 1 … abgeloest; rd = der aufgerollte Rand
        rs = 1 - Math.min(1, pl[o] / (0.011 * (0.5 + 1.1 * w1[o])));                                                    // Fuge zwischen den Schuppen
        if (ab > 0) { misch3(F, dunkel, ab * 0.75); zu(grund, ab * (0.35 + 0.5 * w2[o])); h += (0.2 + 0.3 * (w2[o] - 0.5) + 0.1 * g[o] - h) * ab; }
        if (rs > 0) { zu(riss, rs * (0.35 + 0.6 * ab)); h -= rs * (0.12 + 0.16 * ab); }
        if (rd > 0) { zu(silber, rd * 0.6 * (1 - rs)); h += rd * 0.26 * (1 - rs); }
      }
      aus(o, klemm(h, 0, 1));
    } });
  };
  BILD.kirsche_alt = function (B, poren, aus) { return BILD.kirsche(B, poren, aus, true); };
  BILD.buche = function (B, poren, aus) {
    var z = 900, K = [], i, g, q, ge, fl, w, kurz, h, k, o, x, y, n, dx, dy, bart, auge, m, e;
    function rnd() { z++; return h2(z, z * 3 + 1, 133); }
    for (i = 0; i < 190; i++) K.push([rnd(), rnd(), 0.003 + 0.007 * rnd(), 0.0014 + 0.0012 * rnd()]);
    for (i = 0; i < poren.length; i++) K.push([poren[i][0], poren[i][1], 0.017, 0.0058]);
    /* Narben alter Aeste mit den herabhaengenden Falten („Chinesenbart") */
    var S = [function () { g = wolke(B, 120, 120, 31, 2); kurz = linsen(B, K, g); }, function () { q = wolke(B, 5, 70, 37, 3); }, function () { ge = wolke(B, 4, 4, 43, 5); }, function () { fl = wolke(B, 9, 8, 61, 5); }, function () { w = wolke(B, 3, 3, 67, 2); }];
    var N = [[0.1, 0.17, 0.12, 0.075], [0.66, 0.62, 0.15, 0.09], [0.42, 0.34, 0.08, 0.05]];
    var grau = hex('#8f928a'), hell = hex('#b0b1a7'), dunkel = hex('#696c64'), flechte = hex('#c3c8b4'), gruen = hex('#8f9a7c'), narbe = hex('#4f4d47');
    return zeilen(S, B, function (von, bis) { for (o = von; o < bis; o++) {
      x = (o % B) / B; y = Math.floor(o / B) / B; bart = 0; auge = 0;
      for (n = 0; n < N.length; n++) {
        dx = x - N[n][0]; dx -= Math.round(dx); dy = y - N[n][1]; dy -= Math.round(dy); dx /= N[n][2]; dy /= N[n][3];
        if (Math.abs(dx) > 1.25 || Math.abs(dy) > 1.8) continue;
        m = 1 - Math.abs(dx); if (m > 0) { e = Math.abs(dy + Math.pow(Math.abs(dx), 1.25) - 0.25 - (w[o] - 0.5) * 0.3) / (0.09 + 0.12 * m); if (e < 1) bart = Math.max(bart, (1 - e) * stufe(0, 0.25, m)); }
        e = Math.sqrt(dx * dx * 26 + (dy + 0.32) * (dy + 0.32) * 7) + (g[o] - 0.5) * 0.3; if (e < 1.35) auge = Math.max(auge, (0.55 + 0.45 * Math.cos(e * 9.5) * stufe(1.35, 0.7, e)) * stufe(1.35, 0.9, e));
      }
      k = stufe(0.05, 0.5, kurz[o]);
      misch3(grau, hell, stufe(0.4, 0.68, ge[o])); zu(dunkel, stufe(0.58, 0.8, 1 - ge[o]) * 0.7); zu(flechte, stufe(0.56, 0.62, fl[o]) * 0.6); zu(gruen, stufe(0.52, 0.8, w[o]) * 0.28);
      mal((0.94 + 0.12 * g[o]) * (0.95 + 0.1 * q[o])); zu(narbe, Math.max(bart * 0.8, auge * 0.5)); zu(dunkel, k * 0.62);
      h = 0.5 + (w[o] - 0.5) * 0.42 + (q[o] - 0.5) * 0.12 + k * 0.1 - bart * 0.3 + auge * 0.18 + stufe(0.56, 0.62, fl[o]) * 0.03;
      aus(o, klemm(h, 0, 1));
    } });
  };

  /* Was eine Art ausser dem Bild ausmacht. Masse in Einheiten (1 = 10 cm). borke = Dicke am Grund der Risse, relief = Hoehe darueber.
     reif = [Alter, ab dem die Rinde ihr Bild bekommt, Alter mit voller Tiefe]. leit = so tief unter dem Kambium steigt Wasser.
     splintN = Zahl der Splintringe, kernK = wie deutlich sich der Kern abhebt. gef: 0 Nadelholz, 1 ringporig, 2 zerstreutporig. */
  var ART = {
    buche: { borke: 0.03, relief: 0.03, reif: [2, 40], jung: '#8f9489', rau: 0.62, splint: '#dbb389', kern: '#dbb389', kernlos: true, spaet: '#a87650', weich: 0.16, linie: 0.6, frueh: 0, fein: 0.25, porH: 0.62, gef: 2, strahl: 0.6, splintN: 40, kernK: 0, bast: '#b9764f', schnitt: '#8c6248', leit: 0.42, tempo: 1 },
    eiche: { borke: 0.06, relief: 0.17, reif: [8, 75], jung: '#7f8371', rau: 0.95, splint: '#e3bc8a', kern: '#a06c3e', spaet: '#7d5230', weich: 0.4, linie: 0.7, frueh: 0.85, fein: 1, porH: 0.15, gef: 1, strahl: 0.75, splintN: 17, kernK: 1, bast: '#a85f3c', schnitt: '#6a4433', leit: 0.07, tempo: 2 },
    birke: { borke: 0.04, relief: 0.075, reif: [5, 45], jung: '#8a5f49', rau: 0.6, splint: '#e2c698', kern: '#e2c698', kernlos: true, spaet: '#b98f5e', weich: 0.1, linie: 0.45, frueh: 0, fein: 0.35, porH: 0.4, gef: 2, strahl: 0.25, splintN: 45, kernK: 0, bast: '#c08a55', schnitt: '#9a6a47', leit: 0.42, tempo: 1 },
    platane: { borke: 0.03, relief: 0.045, reif: [4, 35], jung: '#8a876a', rau: 0.75, splint: '#dcb98d', kern: '#b17d57', spaet: '#8c5e40', weich: 0.2, linie: 0.6, frueh: 0, fein: 0.28, porH: 0.5, gef: 2, strahl: 1, splintN: 35, kernK: 0.75, bast: '#bf9360', schnitt: '#86664c', leit: 0.38, tempo: 1 },
    foehre: { borke: 0.07, relief: 0.17, reif: [8, 80], jung: '#b0784f', rau: 0.9, splint: '#e4c384', kern: '#c17d4a', spaet: '#9c5a2c', weich: 0.8, linie: 0.3, frueh: 0, fein: 0.7, porH: 0.12, gef: 0, strahl: 0.15, splintN: 38, kernK: 0.9, bast: '#c4865c', schnitt: '#8a4f35', leit: 0.36, tempo: 0.7 },
    kirsche: { borke: 0.03, relief: 0.045, reif: [3, 40], jung: '#7d4638', rau: 0.36, splint: '#e3c08d', kern: '#b77240', spaet: '#8f5630', weich: 0.22, linie: 0.65, frueh: 0.3, fein: 0.15, porH: 0.75, gef: 2, strahl: 0.4, splintN: 26, kernK: 1, bast: '#b8593c', schnitt: '#7a4232', leit: 0.2, tempo: 1 }
  };
  /* Der alte Kirschbaum: dieselbe Art, eine andere Rinde (ab KIRSCHE_ALT Jahren) */
  ART.kirsche_alt = {}; for (var kn in ART.kirsche) ART.kirsche_alt[kn] = ART.kirsche[kn];
  ART.kirsche_alt.relief = 0.1; ART.kirsche_alt.borke = 0.045; ART.kirsche_alt.rau = 0.7; ART.kirsche_alt.reif = [3, 60];
  var KIRSCHE_ALT = 80;
  /** Zahl der Splintringe. Bei der Waldfoehre waechst sie mit dem Alter (Kernregel nach Gjerdrum 2003: 6 × Wurzel aus dem Alter − 9), und der Kern beginnt mit 17 bis 18 Jahren. */
  function splintVon(art, alter) { return art === 'foehre' ? (alter < 17 ? alter : 6 * Math.sqrt(alter) - 9) : ART[art].splintN; }
  var ARTEN = ['eiche', 'buche', 'birke', 'platane', 'foehre', 'kirsche'];

  A.szene({
    id: 'stamm', reihe: 'pflanze', breite: 0.4, eltern: 'baum',
    titel: 'st_titel', satz: 'st_satz', mehr: 'st_mehr', quellen: ['st_q1', 'st_q2', 'st_q3'],

    baue: function (w) {
      var T = w.THREE, H = w.H, g = w.gruppe, q = w.q, st = q.stufe, i, j, k;
      function V(x, y, z) { return new T.Vector3(x, y, z); }
      function U(v) { return { value: v }; }
      function farbe(s) { return new T.Color(s).convertSRGBToLinear(); }       // Farben sind so gewaehlt, wie man sie sieht

      /* ---------- 2 · Masse (1 Einheit = 10 cm; Winkel 0 zeigt nach vorn, positiv nach rechts) ---------- */
      var NU = [150, 240, 360][st], NV = [60, 100, 148][st];                    // Spalten rundum, Zeilen
      var M = { unten: -2.35, oben: 1.85, k1: -0.6, k2: 1.1, boden: -0.55, bast: -0.8, borke: -1.02, kamb: 0.012, mark: 0.032 };
      var ZW = Math.PI * 2, HOCH = M.oben - M.unten;
      var cK = Math.round((M.k2 - M.k1) / ZW * NU); M.k2 = M.k1 + cK / NU * ZW;  // der Keil endet genau auf einer Spalte
      function zeile(y) { return Math.round((y - M.unten) / HOCH * NV); }
      function hoehe(r) { return M.unten + r / NV * HOCH; }
      var rB = zeile(M.borke), rP = zeile(M.bast), rF = zeile(M.boden); M.borke = hoehe(rB); M.bast = hoehe(rP); M.boden = hoehe(rF);
      var AST = { y: -0.42, winkel: 0.66, dick: 0.175 };                          // Ast in der rechten Schnittebene: beginnt am Mark, steigt um 38 Grad
      AST.c = Math.cos(AST.winkel); AST.s = Math.sin(AST.winkel);
      var LEHM = [M.unten, 0.95];                                                 // unten laeuft das Bild ins Dunkle aus

      /* ---------- 3 · Jahrringe: Breite je Jahr, Radius je Alter, Tabelle Radius → Jahr ---------- */
      var JMAX = 124, TROCKEN = [14, 47, 48, 91], breit = [0], rad = [0], rj = H.zufall(1903), n = 0;
      for (i = 1; i <= JMAX; i++) {
        n = 0.0076 + 0.0262 * Math.exp(-i / 24); n *= 0.72 + 0.56 * rj(); if (i % 11 < 3) n *= 1.14;
        if (TROCKEN.indexOf(i) >= 0) n *= 0.34; else if (TROCKEN.indexOf(i - 1) >= 0) n *= 0.8;
        breit.push(n); rad.push(rad[i - 1] + n);
      }
      function radius(a) { a = klemm(a, 0, JMAX); var u = Math.floor(a); return u >= JMAX ? rad[JMAX] : rad[u] + breit[u + 1] * (a - u); }
      function jahr(r) { var a = 0, b = JMAX, m; if (r >= rad[JMAX]) return JMAX; while (b - a > 1) { m = (a + b) >> 1; if (rad[m] <= r) a = m; else b = m; } return a + (r - rad[a]) / breit[a + 1]; }
      var RMAX = rad[JMAX], TN = 1024, tab = new Uint8Array(TN * 4);
      for (i = 0; i < TN; i++) for (j = 0; j < 2; j++) { k = Math.round(jahr(Math.min(i + j, TN - 1) / (TN - 1) * RMAX) / 128 * 65535); tab[i * 4 + j * 2] = k >> 8; tab[i * 4 + j * 2 + 1] = k & 255; }
      var jahrTex = new T.DataTexture(tab, TN, 1, T.RGBAFormat); jahrTex.minFilter = jahrTex.magFilter = T.NearestFilter; jahrTex.needsUpdate = true;
      /* Ringbild: je Abstand vom Mark R = weicher Uebergang ins Spaetholz, G = dunkle Jahrgrenze, B = Fruehholz, A = Helligkeit des Jahres.
         Als Bild mit Verkleinerungsstufen mittelt es sich in der Ferne von selbst: kein Flimmern, und auffaellige Jahre bleiben sichtbar. */
      var RN = 4096, ringe = new Uint8Array(RN * 4), rh = [], pj;
      for (i = 0; i <= JMAX + 1; i++) rh.push([rj(), rj(), 0.5 + 0.22 * Math.sin(i * 0.52 + 1) + 0.16 * Math.sin(i * 1.31) + 0.12 * (rj() - 0.5)]);
      for (i = 0; i < RN; i++) {
        pj = jahr(i / (RN - 1) * RMAX); k = Math.floor(pj); pj -= k; n = rh[Math.min(JMAX, k)];
        ringe[i * 4] = 255 * stufe(0.32, 0.96, pj) * (0.62 + 0.38 * n[0]) * stufe(1, 0.985, pj); ringe[i * 4 + 1] = 255 * stufe(0.7, 0.93, pj) * stufe(1, 0.975, pj) * (n[1] > 0.8 ? 1 : 0.42 + 0.3 * n[1]);
        ringe[i * 4 + 2] = 255 * stufe(0.0, 0.04, pj) * stufe(0.36, 0.2, pj); ringe[i * 4 + 3] = 255 * klemm(n[2], 0, 1);
      }
      var ringTex = new T.DataTexture(ringe, RN, 1, T.RGBAFormat); ringTex.magFilter = T.LinearFilter; ringTex.minFilter = T.LinearMipmapLinearFilter; ringTex.generateMipmaps = true; ringTex.needsUpdate = true;
      /* Rauschbild fuer die Schatter: vier Sorten in einem Bild */
      var RB = 256, rd = new Uint8Array(RB * RB * 4), r1 = wolke(RB, 6, 6, 201, 4), r2 = wolke(RB, 14, 14, 211, 4), r3 = feld(RB, 64, 64, 221), r4 = feld(RB, 128, 128, 231);
      for (i = 0; i < RB * RB; i++) { rd[i * 4] = r1[i] * 255; rd[i * 4 + 1] = r2[i] * 255; rd[i * 4 + 2] = r3[i] * 255; rd[i * 4 + 3] = r4[i] * 255; }
      var rauschTex = karte(rd, RB);
      function karte(d, b) { var t = new T.DataTexture(d, b, b, T.RGBAFormat); t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t; }

      /* ---------- 4 · Rinde: Bild und Hoehen je Art, einmal gerechnet und gemerkt ---------- */
      /* Korkporen, durch die Sauerstoff geht: Winkel, Hoehe. Die erste liegt genau in der rechten Schnittkante. */
      var POREN = [[M.k2 + 0.004, 1.42], [0.02, -1.42], [0.42, -1.75], [-0.42, -1.6], [-1.12, 0.62], [-1.3, -0.55], [0.8, -1.38]];
      var porenBild = POREN.map(function (p) { var u = p[0] / Math.PI; return [u - Math.floor(u), (p[1] - M.unten) / HOCH]; });
      var KB = st === 2 ? 1024 : 512, KS = NU / 2, vorrat = {}, reihe = [];
      /** Bild (RGBA, A = Hoehe) und die gemittelten Hoehen am Gitter mit ihren Steigungen, als Liste von Schritten. Zwei Kacheln laufen um den Stamm. */
      function rinde(art) {
        var d = new Uint8Array(KB * KB * 4), roh = new Float32Array(KB * KB), hs = new Float32Array(KS * (NV + 1)), e = new Float32Array(KS * (NV + 1) * 3);
        var S = BILD[art](KB, porenBild, function (n, h) { var o4 = n * 4; d[o4] = klemm(F[0], 0, 255); d[o4 + 1] = klemm(F[1], 0, 255); d[o4 + 2] = klemm(F[2], 0, 255); d[o4 + 3] = h * 255; roh[n] = h; });
        S.push(function () {
          var c, r, x, y, x0, x1, y0, y1, s, z, o, l, rr, u;
          for (r = 0; r <= NV; r++) for (c = 0; c < KS; c++) {
            u = (M.k1 / Math.PI + c / KS); u -= Math.floor(u); x0 = Math.round((u - 0.5 / KS) * KB); x1 = Math.max(x0 + 1, Math.round((u + 0.5 / KS) * KB)); y0 = Math.max(0, Math.round((r - 0.5) / NV * KB)); y1 = Math.min(KB, Math.max(y0 + 1, Math.round((r + 0.5) / NV * KB))); if (y0 >= KB) y0 = KB - 1;
            s = 0; z = 0; for (y = y0; y < y1; y++) for (x = x0; x < x1; x++) { s += roh[y * KB + ((x % KB) + KB) % KB]; z++; }
            hs[r * KS + c] = s / z;
          }
          for (r = 0; r <= NV; r++) for (c = 0; c < KS; c++) {
            o = (r * KS + c) * 3; l = r * KS + (c + KS - 1) % KS; rr = r * KS + (c + 1) % KS;
            e[o] = hs[r * KS + c]; e[o + 1] = (hs[rr] - hs[l]) / (2 * ZW / NU); e[o + 2] = (hs[Math.min(NV, r + 1) * KS + c] - hs[Math.max(0, r - 1) * KS + c]) / ((r > 0 && r < NV ? 2 : 1) * HOCH / NV);
          }
          vorrat[art] = { bild: d, eck: e }; reihe.push(art);
          while (reihe.length > (KB > 512 ? 3 : 6)) delete vorrat[reihe.shift()];                    // Speicher: die aelteste Art faellt weg und wird bei Bedarf neu gerechnet
        });
        return S;
      }

      /* ---------- 5 · Gemeinsame Groessen aller Schatter ---------- */
      var u = {
        uR: U(1), uBast: U(0.06), uKamb: U(M.kamb), uBorke: U(0.06), uRel: U(0.1), uKern: U(0.5), uMark: U(M.mark), uZeit: U(0), uMix: U(1), uReife: U(1),
        uRMax: U(RMAX), uJahr: U(jahrTex), uRinge: U(ringTex), uRing: U(new T.Vector4(0.4, 0.4, 0.8, 1)), uRausch: U(rauschTex), uKarteA: U(null), uKarteB: U(null), uJung: U(farbe('#7f8371')), uRau: U(0.9),
        uSplintF: U(new T.Color()), uKernF: U(new T.Color()), uSpaetF: U(new T.Color()), uBastF: U(new T.Color()), uSchnittF: U(new T.Color()), uKambF: U(farbe('#e6f08f')), uMarkF: U(farbe('#b98f62')),
        uHolz: U(new T.Vector4(0.5, 1, 0.5, 1)), uLeit: U(0.1), uAst: U(new T.Vector4(AST.y, AST.c, AST.s, AST.dick)), uAstL: U(0.4),
        uKeil: U(new T.Vector4(M.k1, M.k2, M.boden, M.oben)), uLehm: U(new T.Vector2(LEHM[0], LEHM[1])), uGrund: U(new T.Color('#0a1814')),
        uTeil: U(0), uAn: U(0), uPuls: U(0), uFluss: U(new T.Vector2(1, 1)), uWahl: U(new T.Vector2(40, 47)), uPoren: U(porenListe())
      };
      function porenListe() { var a = [], n; for (n = 0; n < POREN.length; n++) a.push(new T.Vector2(POREN[n][0], POREN[n][1])); return a; }

      /* Form des Stamms: nie ganz rund. Dieselbe Rechnung hier und im Schatter — sonst laege ein Punkt neben seinem Teil. */
      function form(a, y) { return 1 + 0.02 * Math.sin(2 * a + 0.6) + 0.013 * Math.sin(3 * a + 2.2 + 0.25 * y) + 0.006 * Math.sin(5 * a + 4 - 0.5 * y) + 0.005 * Math.sin(2.1 * y + a); }
      var KOPF = [
        'uniform float uR, uBast, uKamb, uBorke, uRel, uKern, uMark, uZeit, uMix, uReife, uRMax, uRau, uLeit, uAstL, uTeil, uAn, uPuls;',
        'uniform vec4 uAst, uKeil, uHolz, uRing; uniform vec2 uLehm, uFluss, uWahl;',
        'varying vec3 gsP; varying vec3 gsD;',
        'float gsForm(float a, float y){ return 1.0 + 0.02*sin(2.0*a+0.6) + 0.013*sin(3.0*a+2.2+0.25*y) + 0.006*sin(5.0*a+4.0-0.5*y) + 0.005*sin(2.1*y+a); }'
      ].join('\n');
      var ECK = [
        'attribute vec3 aA; attribute vec3 aB; attribute float aArt;',
        'vec3 gsOrt; vec3 gsNorm;',
        /* Beule um den Astansatz (Wulst): Zuschlag zum Radius und seine Ableitungen nach Winkel und Hoehe */
        'vec3 gsWulst(float a, float y){ float R = uR + uBast + uBorke, e = uAst.x + R * uAst.z / uAst.y, br = uAst.w * R, sa = max(br * 2.1 / R, 0.02), sy = max(br * 2.4, 0.02);',
        '  float da = (a - uKeil.y) / sa, dy = (y - e) / sy, b = 0.36 * br * exp(-da*da - dy*dy) * step(uKeil.y - 0.001, a); return vec3(b, -2.0*da/sa*b, -2.0*dy/sy*b); }',
        'float gsRadius(float s, float h){ return s <= 1.0 ? s*uR : (s <= 2.0 ? uR + (s-1.0)*uBast : uR + uBast + (s-2.0)*(uBorke + uRel*h)); }',
        'float gsAstAnfang(){ return (uR + uBast + uBorke) * gsForm(uKeil.y, 0.6); }',
        /* Punkt am Ast: l = Weg vom Stamm (0 … 1), quer = −1…1 in der Schnittebene, tief = in den Stamm hinein */
        'vec3 gsAstOrt(float l, float quer, float tief, float h, out float dick){ float x0 = gsAstAnfang(), x = x0 - 0.35*uAst.w*x0*2.0 + l*(uAstL + 0.7*uAst.w*x0); float aus = x - x0;',
        '  dick = uAst.w * (uR + uBast + uBorke + uRel*h) * (1.0 + 0.45*exp(-max(aus,0.0)/(0.35*uAst.w*x0+0.001)) );',
        '  vec3 er = vec3(sin(uKeil.y),0.0,cos(uKeil.y)), ew = vec3(cos(uKeil.y),0.0,-sin(uKeil.y)); vec3 m = er*x + vec3(0.0, uAst.x + x*uAst.z/uAst.y, 0.0);',
        '  return m + (er*(-uAst.z) + vec3(0.0,uAst.y,0.0))*quer*dick + ew*tief*dick; }'
      ].join('\n');

      /* ---------- 6 · Rinde: ein Gitter rund um den Stamm (vorn oben fehlt der Keil), dazu die Rinde des Aststummels ---------- */
      var rN = (NU + 1) * (NV + 1), aR = [10, 14, 20][st], aL = [6, 9, 14][st], aN = (aR + 1) * (aL + 1), gN = rN + aN;
      var rPos = new Float32Array(gN * 3), rNor = new Float32Array(gN * 3), rArt = new Float32Array(gN), rIdx = [];
      for (j = 0; j <= NV; j++) for (i = 0; i <= NU; i++) { k = (j * (NU + 1) + i) * 3; rPos[k] = M.k1 + i / NU * ZW; rPos[k + 1] = 3; rPos[k + 2] = hoehe(j); rNor[k + 1] = 1; }
      function viereck(l, a, b, c, d) { l.push(a, b, c, a, c, d); }                 // gegen den Uhrzeigersinn von aussen
      for (j = 0; j < NV; j++) for (i = (j < rB ? 0 : cK); i < NU; i++) { k = j * (NU + 1) + i; viereck(rIdx, k, k + 1, k + NU + 2, k + NU + 1); }
      for (j = 0; j <= aL; j++) for (i = 0; i <= aR; i++) { k = (rN + j * (aR + 1) + i) * 3; rPos[k] = i / aR * Math.PI; rPos[k + 1] = j / aL; rPos[k + 2] = 0; rNor[k + 1] = 1; rArt[rN + j * (aR + 1) + i] = 1; }
      for (j = 0; j < aL; j++) for (i = 0; i < aR; i++) { k = rN + j * (aR + 1) + i; viereck(rIdx, k, k + aR + 1, k + aR + 2, k + 1); }
      var rGeo = new T.BufferGeometry(), aA = new T.BufferAttribute(new Float32Array(gN * 3), 3), aB = new T.BufferAttribute(new Float32Array(gN * 3), 3);
      rGeo.setAttribute('position', new T.BufferAttribute(rPos, 3)); rGeo.setAttribute('normal', new T.BufferAttribute(rNor, 3)); rGeo.setAttribute('aArt', new T.BufferAttribute(rArt, 1)); rGeo.setAttribute('aA', aA); rGeo.setAttribute('aB', aB);
      rGeo.setIndex(gN > 65535 ? new T.Uint32BufferAttribute(rIdx, 1) : new T.Uint16BufferAttribute(rIdx, 1));

      /* ---------- 7 · Innen: Deckflaeche, zwei Laengsschnitte, Grund des Keils, Stufen vorn, Schnitt durch den Ast ---------- */
      var iPos = [], iNor = [], iArt = [], iQ = [], iIdx = [];                       // iQ = Ecke der Rinde, deren Hoehe hier gilt (−1: keine)
      function ecke(a, s, y, nx, ny, nz, art, quelle) { iPos.push(a, s, y); iNor.push(nx, ny, nz); iArt.push(art); iQ.push(quelle === undefined ? -1 : quelle); return iArt.length - 1; }
      function rq(spalte, z) { return z * (NU + 1) + spalte; }
      /** Eine waagrechte Flaeche zwischen zwei Spalten; schichten = Liste der Schicht-Grenzen (0 Mitte, 1 Kambium, 2 Bast aussen, 3 Rinde aussen). */
      function waagrecht(y, z, c0, c1, schichten, art) {
        var alt = null, c, n, reihe; for (c = c0; c <= c1; c++) { reihe = []; for (n = 0; n < schichten.length; n++) reihe.push(ecke(M.k1 + c / NU * ZW, schichten[n], y, 0, 1, 0, art, schichten[n] === 3 ? rq(c, z) : -1)); if (alt) for (n = 0; n < schichten.length - 1; n++) viereck(iIdx, alt[n], alt[n + 1], reihe[n + 1], reihe[n]); alt = reihe; }
      }
      waagrecht(M.oben, NV, cK, NU, [0, 0.33, 0.66, 1, 2, 3], 0);
      waagrecht(M.boden, rF, 0, cK, [0, 0.33, 0.66, 1], -1); waagrecht(M.bast, rP, 0, cK, [1, 2], -1); waagrecht(M.borke, rB, 0, cK, [2, 3], -1);
      /** Laengsschnitt vom Mark bis zur Rinde; die Schichten beginnen vorn auf verschiedenen Hoehen (Stufen). */
      function laengs(a, spalte, seite, art) {
        var nx = -Math.cos(a) * seite, nz = Math.sin(a) * seite, S = [0, 0.25, 0.5, 0.75, 1, 2, 3], ab = [rF, rF, rF, rF, rP, rB], n, z, l = [], r;
        for (z = rB; z <= NV; z++) { r = []; for (n = 0; n < S.length; n++) r.push(ecke(a, S[n], hoehe(z), nx, 0, nz, art, S[n] === 3 ? rq(spalte, z) : -1)); l.push(r); }
        for (n = 0; n < 6; n++) for (z = ab[n]; z < NV; z++) { r = z - rB; if (seite > 0) viereck(iIdx, l[r][n], l[r][n + 1], l[r + 1][n + 1], l[r + 1][n]); else viereck(iIdx, l[r][n + 1], l[r][n], l[r + 1][n], l[r + 1][n + 1]); }
      }
      laengs(M.k2, cK, 1, 1); laengs(M.k1, 0, -1, 2);
      /** Freigelegte Mantelflaeche vorn (Kambium auf dem Holz, darunter der Bast). */
      function mantel(s, z0, z1, art) { var c, z, a, alt, r; for (c = 0; c <= cK; c++) { r = []; a = M.k1 + c / NU * ZW; for (z = z0; z <= z1; z++) r.push(ecke(a, s, hoehe(z), Math.sin(a), 0, Math.cos(a), art)); if (alt) for (z = 0; z < z1 - z0; z++) viereck(iIdx, alt[z], r[z], r[z + 1], alt[z + 1]); alt = r; } }
      mantel(1, rP, rF, 3); mantel(2, rB, rP, 4);
      /* Der Aststummel in der Schnittebene (art 1: dieselbe Malerei wie der Laengsschnitt) und sein Ende (art 6) */
      var asN = 8, reihe0 = null, reihe1; for (j = 0; j <= aL; j++) { reihe1 = []; for (i = 0; i <= asN; i++) reihe1.push(ecke(i / asN * 2 - 1, j / aL, 0, -Math.cos(M.k2), 0, Math.sin(M.k2), 5, rN + j * (aR + 1) + (i < asN / 2 ? aR : 0))); if (reihe0) for (i = 0; i < asN; i++) viereck(iIdx, reihe0[i], reihe1[i], reihe1[i + 1], reihe0[i + 1]); reihe0 = reihe1; }
      var mitte = ecke(0, 0, 0, 0, 1, 0, 6), vor = -1; for (i = 0; i <= aR; i++) { k = ecke(i / aR * Math.PI, 1, 0, 0, 1, 0, 6, rN + aL * (aR + 1) + i); if (vor >= 0) iIdx.push(mitte, k, vor); vor = k; }
      var iN = iArt.length, iGeo = new T.BufferGeometry(), iA = new T.BufferAttribute(new Float32Array(iN * 3), 3), iB = new T.BufferAttribute(new Float32Array(iN * 3), 3);
      iGeo.setAttribute('position', new T.Float32BufferAttribute(iPos, 3)); iGeo.setAttribute('normal', new T.Float32BufferAttribute(iNor, 3)); iGeo.setAttribute('aArt', new T.Float32BufferAttribute(iArt, 1)); iGeo.setAttribute('aA', iA); iGeo.setAttribute('aB', iB);
      iGeo.setIndex(iIdx);

      /** Traegt die Hoehen einer Art in die Ecken ein (Rinde und Schnittkanten zugleich, darum passen sie immer zusammen). */
      function trageEin(attrR, attrI, e) {
        var a = attrR.array, b = attrI.array, z, c, o, p, n;
        for (z = 0; z <= NV; z++) for (c = 0; c <= NU; c++) { o = (z * (NU + 1) + c) * 3; p = (z * KS + c % KS) * 3; a[o] = e[p]; a[o + 1] = e[p + 1]; a[o + 2] = e[p + 2]; }
        for (z = 0; z <= aL; z++) for (c = 0; c <= aR; c++) { o = (rN + z * (aR + 1) + c) * 3; p = ((20 + z * 3) % NV * KS + (c * 2) % KS) * 3; a[o] = e[p] * 0.7; a[o + 1] = 0; a[o + 2] = 0; }
        for (n = 0; n < iN; n++) { o = iQ[n]; b[n * 3] = o < 0 ? 0 : a[o * 3]; }
        attrR.needsUpdate = true; attrI.needsUpdate = true;
      }

      /* ---------- 8 · Materialien: Licht vom Kern, Ort und Farbe von hier ---------- */
      function material(name, eckTeil, kopfTeil, farbTeil, buckel) {
        var m = st === 0 ? new T.MeshLambertMaterial({ color: 0xffffff }) : new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.8, metalness: 0 });
        if (m.isMeshStandardMaterial) m.envMapIntensity = 0.55;
        m.extensions = { derivatives: true };
        m.onBeforeCompile = function (sh) {
          for (var n in u) sh.uniforms[n] = u[n];
          sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\n' + KOPF + '\n' + ECK)
            .replace('#include <beginnormal_vertex>', eckTeil + '\nvec3 objectNormal = gsNorm;').replace('#include <begin_vertex>', 'vec3 transformed = gsOrt;');
          sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\n' + KOPF + '\nuniform vec3 uGrund;\n' + kopfTeil)
            .replace('#include <color_fragment>', 'float gsRau = 0.8; vec3 gsGlut = vec3(0.0); float gsOff = 1.0; bool gsWeg = false;\n' + farbTeil)
            .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = gsRau;')
            .replace('#include <normal_fragment_maps>', buckel || '')
            .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += gsGlut;')
            .replace('#include <aomap_fragment>', 'reflectedLight.indirectDiffuse *= gsOff; reflectedLight.directDiffuse *= 0.35 + 0.65 * gsOff;' + (st ? ' reflectedLight.indirectSpecular *= gsOff;' : ''))
            .replace('#include <dithering_fragment>', [
              '#include <dithering_fragment>',
              'if (gsWeg) discard;',                                      // erst hier: H.wirfWeg sagt, warum
              'float gsA = smoothstep(uLehm.x, uLehm.x + uLehm.y, gsP.y);',
              'if (gsA < 0.999) { float gsN = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))); if (gsA < 0.3 && gsA / 0.3 < gsN * 0.98 + 0.02) discard; gl_FragColor.rgb = mix(uGrund, gl_FragColor.rgb, smoothstep(0.1, 1.0, gsA)); }'
            ].join('\n'));
        };
        m.customProgramCacheKey = function () { return 'stamm-' + name + st; };
        return m;
      }
      var RINDE_ECK = [
        'float gsH = mix(aA.x, aB.x, uMix), gsHa = mix(aA.y, aB.y, uMix), gsHy = mix(aA.z, aB.z, uMix), gsAw = position.x, gsY = position.z;',
        'if (aArt < 0.5) {',
        '  vec3 b = gsWulst(gsAw, gsY); float f = gsForm(gsAw, gsY), q = uR + uBast + uBorke + uRel*gsH + b.x, r = q*f;',
        '  float ra = (uRel*gsHa + b.y)*f + q*(gsForm(gsAw+0.02,gsY)-gsForm(gsAw-0.02,gsY))*25.0, ry = (uRel*gsHy + b.z)*f;',
        '  vec3 er = vec3(sin(gsAw),0.0,cos(gsAw)), ew = vec3(cos(gsAw),0.0,-sin(gsAw));',
        '  gsNorm = normalize(er - ew*ra/max(r,0.001) - vec3(0.0,ry,0.0)); gsOrt = er*r + vec3(0.0,gsY,0.0); gsD = vec3(gsAw, gsH, 0.0);',
        '} else {',
        '  float d; gsOrt = gsAstOrt(position.y, cos(gsAw), sin(gsAw), gsH, d); vec3 er = vec3(sin(uKeil.y),0.0,cos(uKeil.y)), ew = vec3(cos(uKeil.y),0.0,-sin(uKeil.y));',
        '  gsNorm = normalize((er*(-uAst.z) + vec3(0.0,uAst.y,0.0))*cos(gsAw) + ew*sin(gsAw)); gsD = vec3(gsAw*0.16 + 0.35, gsH, 1.0);',
        '}',
        'gsP = gsOrt;'
      ].join('\n');
      var RINDE_KOPF = 'uniform sampler2D uKarteA, uKarteB, uRausch; uniform vec3 uJung; uniform vec2 uPoren[' + POREN.length + '];\nvec4 gsKarte(vec2 k){ vec4 b = texture2D(uKarteB, k); if (uMix < 0.999) b = mix(texture2D(uKarteA, k), b, uMix); return b; }';
      var RINDE_FARBE = [
        'vec2 gsK = vec2(gsD.x * 0.31830989, (gsP.y - uLehm.x) / ' + HOCH.toFixed(4) + '); if (gsD.z > 0.5) gsK = vec2(gsD.x, gsP.y * 0.31 + gsP.x * 0.2);',
        'vec4 gsC = gsKarte(gsK); vec3 gsF = gsC.rgb * gsC.rgb;',
        'float gsTief = length(gsP.xz); vec2 gsE = vec2(gsD.x * uR + gsTief * 0.75, gsP.y);      // echte Groesse; an steilen Flanken laeuft die Tiefe mit',
        'float gsRiss = 1.0 - abs(2.0 * texture2D(uRausch, vec2(gsD.x * uR * 1.9, gsP.y * 0.42)).g - 1.0); gsRiss = smoothstep(0.84, 0.98, gsRiss) * uRing.w;',
        'vec4 gsN1 = texture2D(uRausch, vec2(gsD.x * 0.477, gsP.y * 0.21)), gsN2 = texture2D(uRausch, vec2(gsD.x * 3.8, gsP.y * 2.3));',
        'gsF = mix(uJung * (0.8 + 0.4 * gsN2.g), gsF, uReife); gsF *= 0.84 + 0.32 * gsN1.r; float gsKorn = texture2D(uRausch, gsE * 1.9).a, gsKorn2 = texture2D(uRausch, gsE * vec2(5.2, 3.4)).b; gsF *= (0.8 + 0.24 * gsKorn + 0.18 * gsKorn2) * (1.0 - 0.55 * gsRiss); gsF *= vec3(1.05, 1.0, 0.93);',
        'gsOff = mix(1.0, 0.3 + 0.7 * smoothstep(0.02, 0.62, gsC.a), uReife);',
        'gsRau = clamp(uRau + (0.5 - gsC.a) * 0.2 + (gsN2.b - 0.5) * 0.1, 0.25, 1.0);',
        'if (uTeil > 0.5) { float m = uTeil < 1.5 ? 1.0 : 0.0;',
        '  if (uTeil > 1.5 && uTeil < 2.5) { for (int n = 0; n < ' + POREN.length + '; n++) { vec2 e = vec2((gsD.x - uPoren[n].x) * uR, gsP.y - uPoren[n].y); m = max(m, 1.0 - smoothstep(0.5, 1.0, length(e / vec2(0.2, 0.09)))); } }',
        '  if (uTeil > 11.5) m = max(gsD.z, exp(-pow(max(0.0, gsD.x - uKeil.y) * uR / (uAst.w * uR * 2.4), 2.0) - pow((gsP.y - uAst.x - uR * uAst.z / uAst.y) / (uAst.w * uR * 3.0), 2.0)) * step(uKeil.y - 0.01, gsD.x));',
        '  gsF = mix(gsF, mix(vec3(dot(gsF, vec3(0.3, 0.55, 0.15))), gsF, 0.5) * vec3(0.36, 0.4, 0.39), uAn * (1.0 - m)); gsGlut = gsF * m * uAn * (0.16 + 0.22 * uPuls); }',
        'diffuseColor.rgb = gsF;'
      ].join('\n');
      /* Buckel je Bildpunkt: nur was feiner ist als das Gitter (das Grobe steckt schon in den Ecken) */
      var RINDE_BUCKEL = [
        '{ vec2 kx = dFdx(gsK), ky = dFdy(gsK); float h0 = gsC.a, hx = gsKarte(gsK + kx).a - h0 - dFdx(gsD.y), hy = gsKarte(gsK + ky).a - h0 - dFdy(gsD.y);',
        '  vec2 fk = gsE * vec2(4.6, 1.9); vec4 f0 = texture2D(uRausch, fk), fx = texture2D(uRausch, fk + dFdx(fk)) - f0, fy = texture2D(uRausch, fk + dFdy(fk)) - f0;',
        '  vec2 fr = vec2(dFdx(gsRiss), dFdy(gsRiss)) * -0.010; vec2 ff = (vec2(fx.g, fy.g) * 0.017 + vec2(fx.a, fy.a) * 0.004) * (0.25 + 0.75 * uRing.w) + fr;',
        '  float s = uRel * uReife * (gsD.z > 0.5 ? 0.35 : 1.0); vec2 dH = vec2(hx, hy) * s + ff;',
        '  vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition), qx = cross(sy, normal), qy = cross(normal, sx); float de = dot(sx, qx) * faceDirection; vec3 gr = sign(de) * (dH.x * qx + dH.y * qy); normal = normalize(abs(de) * normal - gr); }'
      ].join('\n');
      var rindeMat = material('rinde', RINDE_ECK, RINDE_KOPF, RINDE_FARBE, RINDE_BUCKEL);
      rindeMat.polygonOffset = true; rindeMat.polygonOffsetFactor = 1; rindeMat.polygonOffsetUnits = 2;       // an der Schnittkante gewinnt die Schnittflaeche

      var INNEN_ECK = [
        'float gsH = mix(aA.x, aB.x, uMix); gsNorm = normal; gsD = vec3(aArt, position.x, position.y);',
        'if (aArt < 4.5) { float a = position.x, y = position.z, r = gsRadius(position.y, gsH); if (position.y > 2.5) r += gsWulst(a, y).x; r *= gsForm(a, y); gsOrt = vec3(sin(a)*r, y, cos(a)*r); }',
        'else if (aArt < 5.5) { float d; gsOrt = gsAstOrt(position.y, position.x, 0.0, gsH, d); }',
        'else { float d; gsOrt = gsAstOrt(1.0, cos(position.x)*position.y, sin(position.x)*position.y, gsH, d); gsNorm = normalize(vec3(sin(uKeil.y),0.0,cos(uKeil.y))*uAst.y + vec3(0.0,uAst.z,0.0)); }',
        'gsP = gsOrt;'
      ].join('\n');
      var INNEN_KOPF = [
        'uniform highp sampler2D uJahr; uniform sampler2D uRausch, uRinge; uniform vec3 uSplintF, uKernF, uSpaetF, uBastF, uSchnittF, uKambF, uMarkF; uniform vec2 uPoren[' + POREN.length + '];',
        /* Radius → Jahr, aus der Tabelle (zwei Nachbarn in einem Griff) */
        'float gsJahr(float r){ float x = clamp(r / uRMax, 0.0, 1.0) * 1023.0, i = floor(x); vec4 t = floor(texture2D(uJahr, vec2((i + 0.5) / 1024.0, 0.5)) * 255.0 + 0.5); return mix(t.r * 256.0 + t.g, t.b * 256.0 + t.a, x - i) / 65535.0 * 128.0; }',
        'float gsWeichMin(float a, float b, float k){ float h = max(k - abs(a - b), 0.0) / k; return min(a, b) - h * h * k * 0.25; }',
        'float gsHash(float n){ return fract(sin(n * 12.9898) * 43758.5453); }',
        /* Holzstrahlen im Querschnitt: Linien vom Mark nach aussen; einmal begonnen, laufen sie bis zur Rinde weiter */
        'float gsStrahl(float a, float q, float n, float r0, float b, float pa, float s){ float c = a * n + s, id = floor(c), z = gsHash(id * 1.37 + s), d = abs(fract(c) - 0.2 - 0.6 * z) * q / n, w = b * (0.5 + gsHash(id + 3.1 + s)) * smoothstep(0.0, 0.7, q), an = r0 * (0.5 + gsHash(id + 6.3 + s));',
        '  return (1.0 - smoothstep(w, w + pa, d)) * min(1.0, 2.2 * w / pa) * smoothstep(an, an + 0.06, q) * (0.35 + 0.65 * gsHash(id + 9.7 + s)); }'
      ].join('\n');
      var INNEN_FARBE = [
        /* Wo bin ich? q = Abstand vom Mark, um die Form des Stamms bereinigt */
        'float art = floor(gsD.x + 0.5), y = gsP.y, r = length(gsP.xz), a = 0.0, kn = 0.0, dA = 9.0;',
        'bool quer = art < 0.5, laengs = art > 0.5 && art < 2.5 || art > 4.5 && art < 5.5, rechts = laengs && art != 2.0;',
        'if (quer) { float m = 0.5 * (uKeil.x + uKeil.y) + (art < -0.5 ? 0.0 : 3.14159265); a = m + atan(gsP.x * cos(m) - gsP.z * sin(m), gsP.x * sin(m) + gsP.z * cos(m)); } else a = laengs ? (rechts ? uKeil.y : uKeil.x) : gsD.y;',
        'float q = r / gsForm(a, y), qS = q, inA = 0.0;',
        'if (rechts) { vec2 e = vec2(r, y - uAst.x); dA = uAst.y * e.y - uAst.z * e.x; float x0 = (uR + uBast + uBorke) * gsForm(uKeil.y, 0.6), xa = r + uAst.z * dA; inA = smoothstep(x0 * 0.98, x0 * 1.04, xa) * (1.0 - step(uAst.w * (uR + uBast + uBorke) * 1.3, abs(dA))); if (art < 1.5) { if (xa > x0 * (1.0 - 0.7 * uAst.w) + 0.002 && abs(dA) < uAst.w * (uR + uBast + uBorke) * 0.98) gsWeg = true; } dA = abs(dA); float qB = dA / uAst.w; kn = smoothstep(-0.02, 0.02, q - qB) * step(0.0, uAst.y * e.x + uAst.z * e.y); q = gsWeichMin(q, qB, 0.3 * min(1.0, uR)); }',
        'if (art > 5.5) { q = gsD.z * (uR + uBast + uBorke); dA = q * uAst.w; kn = 1.0; a = gsD.y; }',
        'if (art > 2.5 && art < 3.5) q = uR + 0.5 * uKamb; else if (art > 3.5 && art < 4.5) q = uR + uBast * 0.9;',
        'float px = max(fwidth(q), 1e-5), jahr = gsJahr(min(q, uR)), wj = max(fwidth(jahr), 1e-4);',
        'vec4 n1 = quer ? texture2D(uRausch, gsP.xz * 0.9) : texture2D(uRausch, vec2(q * 1.1 + a, y * 0.35)), n2 = quer ? texture2D(uRausch, gsP.xz * 5.1) : texture2D(uRausch, vec2(q * 11.0 + a * 3.0, y * 0.7));',

        /* Holz: Splint und Kern, dann Frueh- und Spaetholz aus dem Ringbild, Gefaesse, Strahlen */
        'float kernA = (1.0 - smoothstep(uKern - 0.012, uKern + 0.02, q + (n1.g - 0.5) * 0.05)) * uHolz.w * step(0.001, uKern);',
        'vec3 holz = mix(uSplintF, uKernF, kernA); holz *= 0.88 + 0.24 * n1.r;',
        'vec4 rg = texture2D(uRinge, vec2((kn > 0.5 ? dA * 3.4 + 0.03 : min(q, uR)) / uRMax, 0.5)); float ph = fract(jahr), nr = floor(jahr), spaet = clamp(rg.r * uRing.x + rg.g * uRing.y, 0.0, 1.0);',
        'holz = mix(holz, uSpaetF * mix(1.2, 0.8, kernA) * (0.85 + 0.3 * n1.g), spaet); holz *= (0.74 + 0.5 * rg.a) * (1.0 - 0.2 * rg.b * uRing.z);',
        'float pa = max(fwidth(a) * q, 1e-5);',
        'if (quer || art > 5.5) {',
        '  if (uRing.z > 0.1 && kn < 0.5) { float np = 235.0 * exp2(floor(log2(max(q, 0.03)) * 2.0) * 0.5), rh = ph / 0.25; vec2 c = vec2(a * np + gsHash(nr + floor(rh) * 7.0) * 9.0, rh); vec2 id = floor(c), f = fract(c) - 0.5; float zf = gsHash(id.x * 1.7 + id.y * 17.0 + nr * 3.1); f.x += (zf - 0.5) * 0.45;',
        '    float d = length(f * vec2(1.0, 0.95)), gz = id.y < 0.5 ? 0.36 : (id.y < 1.5 && zf > 0.45 ? 0.2 : 0.0), kl = max(wj / 0.25, pa * np); holz *= 1.0 - 0.62 * uRing.z * (1.0 - smoothstep(gz - 0.08, gz + 0.04 + kl * 0.5, d)) * step(0.01, gz) * (1.0 - smoothstep(0.3, 0.75, kl)); }',
        '  float as = a + (n1.g - 0.5) * 0.012, lin = max(max(gsStrahl(as, q, 7.0, 0.12, 0.0015, pa, 0.0), gsStrahl(as, q, 17.0, 0.24, 0.0013, pa, 5.0)), gsStrahl(as, q, 37.0, 0.5, 0.0009, pa, 11.0) * 0.7);',
        '  float lif = gsStrahl(as, q, 110.0, 0.05, 0.0004, pa, 31.0) * 0.4 * (1.0 - smoothstep(0.0008, 0.0022, pa)); lin = max(lin * uHolz.z, lif * (0.3 + 0.7 * uHolz.z)); holz = mix(holz, mix(holz, uSplintF, 0.5) * 1.22, lin * 0.75);',
        '} else if (laengs) {',                                                    // im Laengsschnitt sind die Strahlen waagrechte, glaenzende Spiegel
        '  float s = texture2D(uRausch, vec2(q * 0.9 + 0.3, y * 2.6)).b * texture2D(uRausch, vec2(q * 1.9, y * 0.8 + 0.4)).r; float sr = smoothstep(0.32, 0.4, s) * uHolz.z * (1.0 - kn); holz = mix(holz, holz * 1.28 + 0.012, sr * 0.55); gsRau -= 0.25 * sr;',
        '  float fa = texture2D(uRausch, vec2(q * 7.0, y * 0.42)).a, fb = texture2D(uRausch, vec2(q * 15.0 + 0.3, y * 0.9)).a; holz *= 0.9 + 0.12 * fa + 0.1 * fb; holz *= 1.0 - 0.3 * uRing.z * rg.b * smoothstep(0.45, 0.8, fb);',
        '} else {',                                                                // Holzflaeche unter dem Kambium: feine Laengsfasern, die Strahlen als senkrechte Spindeln
        '  float x = a * uR, fa = texture2D(uRausch, vec2(x * 3.4, y * 0.3)).a, fb = texture2D(uRausch, vec2(x * 1.3 + 0.02 * sin(y * 9.0), y * 0.2)).b; holz = mix(uSplintF, vec3(0.86, 0.6, 0.42), 0.55) * (0.62 + 0.34 * fa + 0.3 * fb);',
        '  vec2 c = vec2(x / 0.034, 0.0), id; id.x = floor(c.x); c.y = y / 0.13 + gsHash(id.x) * 5.0; id.y = floor(c.y); vec2 f = fract(c) - 0.5; f.x += (gsHash(id.x * 3.0 + id.y * 7.0) - 0.5) * 0.5; holz *= 1.0 - 0.42 * (0.25 + 0.75 * uHolz.z) * (1.0 - smoothstep(0.02, 0.09, abs(f.x) + 0.35 * f.y * f.y)) * step(0.25, gsHash(id.x + id.y * 13.0));',
        '}',
        'if (kn > 0.0) holz = mix(holz, holz * vec3(0.7, 0.55, 0.42), 0.6 * kn);',
        'if (quer) holz *= vec3(0.88, 0.83, 0.76);',                                     // die Schnittflaeche liegt voll im Licht
        'float markA = 1.0 - smoothstep(uMark - px, uMark + px, qS); if (art > 5.5 || kn > 0.5) markA = max(markA * (1.0 - step(5.5, art)), 1.0 - smoothstep(0.008, 0.012, dA)); holz = mix(holz, uMarkF * (0.75 + 0.5 * n2.b), markA);',

        /* Wasser steigt im aeusseren Splint, Zucker wandert im Bast: leise wandernde Lichter in der Schnittflaeche */
        'float leit = smoothstep(uR - uLeit, uR - uLeit * 0.55, q) * (1.0 - smoothstep(uR - px, uR + px, q));',
        'if (laengs) { float s = texture2D(uRausch, vec2(q * 5.0, y * 0.22 - uZeit * 0.09)).b; gsGlut += vec3(0.01, 0.09, 0.17) * leit * smoothstep(0.55, 0.85, s) * uFluss.x; holz *= 1.0 - 0.08 * leit; gsRau -= 0.2 * leit; }',
        'else if (quer) { holz *= 1.0 - 0.06 * leit; gsRau -= 0.15 * leit; }',

        /* Kambium, Bast, Rinde */
        'float iK = smoothstep(uR - px, uR + px, q), iB = smoothstep(uR + uKamb - px, uR + uKamb + px, q), iR = smoothstep(uR + uBast - px, uR + uBast + px, q);',
        'float lage = (q - uR - uKamb) / max(uBast - uKamb, 0.001); vec3 bast = uBastF * (0.72 + 0.4 * n2.g) * (0.86 + 0.28 * smoothstep(0.35, 0.65, texture2D(uRausch, vec2(q * 26.0, quer ? a * 1.9098593 : y * 0.6)).b));',
        'if (art > 3.5 && art < 4.5) { float ba = texture2D(uRausch, vec2(a * 2.2 + 0.03 * sin(y * 40.0), y * 0.55)).b, bb = texture2D(uRausch, vec2(a * 5.5, y * 1.1)).a; bast = uBastF * (0.62 + 0.75 * ba) * (0.85 + 0.3 * bb); gsRau = 0.55; }',
        'if (laengs || art > 3.5 && art < 4.5) { float s = texture2D(uRausch, vec2((laengs ? q * 9.0 : a * 1.7), y * 0.3 + uZeit * 0.05)).b; gsGlut += vec3(0.3, 0.13, 0.02) * iB * (1.0 - iR) * smoothstep(0.55, 0.85, s) * uFluss.y * 0.8; }',
        'float lr = (q - uR - uBast) / max(uBorke + uRel * 0.6, 0.001); vec4 b1 = texture2D(uRausch, vec2(lr * 0.35, quer ? a * 0.6366198 : y * 0.37)), b2 = texture2D(uRausch, vec2(lr * 2.6 + b1.r * 0.6, quer ? a * 1.9098593 : y * 1.1)); float bl = lr * (1.5 + 14.0 * uBorke) + (b1.r - 0.5) * 5.5, bf = fract(bl);',
        'vec3 borke = uSchnittF * (0.5 + 0.5 * gsHash(floor(bl) + 3.0)) * (0.72 + 0.56 * b2.b) * mix(1.15, 0.72, clamp(lr, 0.0, 1.0)); borke = mix(borke, uSchnittF * 1.9 + 0.02, (1.0 - smoothstep(0.03, 0.1, abs(bf - 0.5))) * 0.65);',
        /* angeschnittene Korkpore: lockeres, helleres Gewebe durch die ganze Rinde */
        'if (rechts && art < 1.5) { float hb = 0.022 + 0.05 * sqrt(clamp(lr, 0.0, 1.0)), e = abs(y - uPoren[0].y) / hb, lo = 1.0 - smoothstep(0.86, 1.0, e), z = texture2D(uRausch, vec2(q * 3.6, y * 3.6)).a; borke = mix(borke * (1.0 - 0.5 * exp(-pow((e - 1.0) * 3.0, 2.0))), vec3(0.5, 0.3, 0.15) * (0.55 + 0.6 * smoothstep(0.3, 0.6, z)), lo); }',
        'vec3 kamb = uKambF * (0.92 + 0.16 * n2.a);',
        'vec3 gsF = mix(holz, kamb, iK); gsF = mix(gsF, bast, iB); gsF = mix(gsF, borke, iR); if (art > 2.5 && art < 3.5) { gsF = holz; gsRau = 0.38; }',
        'if (laengs || quer) gsGlut += uKambF * 0.16 * iK * (1.0 - iB); gsRau = clamp(gsRau - 0.1 + (n2.a - 0.5) * 0.12, 0.3, 1.0);',

        /* Schatten im Keil: zur Mitte und zum Grund hin dunkler */
        'if (laengs) gsOff = (1.0 - 0.5 * exp(-max(y - uKeil.z, 0.0) / 0.2) * step(q, uR)) * (1.0 - 0.42 * exp(-r / 0.2));',
        'if (art < -0.5 && q < uR + 0.001) { float d1 = r * sin(uKeil.y - a), d2 = r * sin(a - uKeil.x); if (y > uKeil.z - 0.05) gsOff = (1.0 - 0.5 * exp(-d1 / 0.2)) * (1.0 - 0.6 * exp(-d2 / 0.32)); }',

        /* Hervorheben: das gewaehlte Teil bleibt hell, alles andere tritt zurueck */
        'if (uTeil > 0.5) { float m = 0.0;',
        '  if (uTeil < 1.5) m = iR; else if (uTeil < 2.5) m = rechts ? iR * exp(-pow((y - uPoren[0].y) / 0.07, 2.0)) : 0.0; else if (uTeil < 3.5) m = iB * (1.0 - iR); else if (uTeil < 4.5) m = art > 2.5 && art < 3.5 ? 1.0 : iK * (1.0 - iB);',
        '  else if (uTeil < 5.5) m = (1.0 - iK) * (1.0 - smoothstep(uKern - 0.02, uKern + 0.02, uKern + uKern - q)); else if (uTeil < 6.5) m = (1.0 - smoothstep(uKern - 0.02, uKern + 0.02, q)) * (1.0 - markA); else if (uTeil < 7.5) m = markA;',
        '  else if (uTeil < 8.5) m = (1.0 - iK) * step(uWahl.x - 1.0, jahr) * step(jahr, uWahl.x); else if (uTeil < 9.5) m = (1.0 - iK) * (1.0 - smoothstep(0.0, 1.0, abs(jahr - uWahl.x) - 4.0)) * (1.0 - 0.75 * spaet); else if (uTeil < 10.5) m = (1.0 - iK) * 0.55;',
        '  else if (uTeil < 11.5) m = (1.0 - iK) * step(uWahl.y - uHolz.x, jahr) * step(jahr, uWahl.y); else m = max(max(kn, step(5.5, art)), inA);',
        '  gsF = mix(gsF, mix(vec3(dot(gsF, vec3(0.3, 0.55, 0.15))), gsF, 0.5) * vec3(0.36, 0.4, 0.39), uAn * (1.0 - m)); gsGlut = gsGlut * mix(1.0 - 0.8 * uAn, 1.0, m) + gsF * m * uAn * (0.22 + 0.3 * uPuls); }',
        'diffuseColor.rgb = gsF;'
      ].join('\n');
      var innenMat = material('innen', INNEN_ECK, INNEN_KOPF, INNEN_FARBE, null);

      var rindeM = new T.Mesh(rGeo, rindeMat), innenM = new T.Mesh(iGeo, innenMat);
      rindeM.frustumCulled = innenM.frustumCulled = false; g.add(rindeM); g.add(innenM);

      /* ---------- 9 · Zustand: Alter und Art, weich nachgefuehrt ---------- */
      var artStart = ART[w.regler.rinde] ? w.regler.rinde : 'eiche', alterStart = klemm(Number(w.regler.alter) || 70, 5, 120);
      var Z = { alter: alterStart, alterZiel: alterStart, art: null, artWunsch: artStart, misch: 1, zahl: {}, uhr: 0, an: 0, anZiel: 0, arbeit: null, arbeitArt: null, schritt: 0 };
      var kartenA = karte(new Uint8Array(4 * 4 * 4), 4), kartenB = karte(new Uint8Array(4 * 4 * 4), 4);
      var ZAHLEN = ['borke', 'relief', 'rau', 'weich', 'linie', 'frueh', 'fein', 'porH', 'strahl', 'splintN', 'kernK', 'leit', 'tempo'], FARBEN = [['splint', 'uSplintF'], ['kern', 'uKernF'], ['spaet', 'uSpaetF'], ['bast', 'uBastF'], ['schnitt', 'uSchnittF'], ['jung', 'uJung']], ziel = {}, soll = {};
      ARTEN.concat('kirsche_alt').forEach(function (a) { ziel[a] = {}; FARBEN.forEach(function (f) { ziel[a][f[0]] = farbe(ART[a][f[0]]); }); });
      ZAHLEN.forEach(function (n) { Z.zahl[n] = ART[artStart][n]; });
      FARBEN.forEach(function (f) { u[f[1]].value.copy(ziel[artStart][f[0]]); });
      function setzeArt(art, sofort) {
        var r, t; if (!vorrat[art]) rinde(art).forEach(function (f) { f(); }); r = vorrat[art];
        if (Z.art) { t = aA; aA = aB; aB = t; rGeo.setAttribute('aA', aA); rGeo.setAttribute('aB', aB); t = iA; iA = iB; iB = t; iGeo.setAttribute('aA', iA); iGeo.setAttribute('aB', iB); t = kartenA; kartenA = kartenB; kartenB = t; }
        kartenB.image = { data: r.bild, width: KB, height: KB }; kartenB.needsUpdate = true; trageEin(aB, iB, r.eck);
        if (!Z.art) { kartenA.image = kartenB.image; kartenA.needsUpdate = true; aA.array.set(aB.array); aA.needsUpdate = true; iA.array.set(iB.array); iA.needsUpdate = true; }
        u.uKarteA.value = kartenA; u.uKarteB.value = kartenB; Z.misch = sofort || !Z.art ? 1 : 0; Z.art = art;
      }
      /** Alle Groessen, die aus Alter und Art folgen. */
      function rechne() {
        var z = Z.zahl, al = Z.alter, R = radius(al), art = ART[Z.art] || ART.eiche, jung = 1 - Math.exp(-al / 16);
        u.uR.value = R; u.uBast.value = 0.016 + 0.05 * jung; u.uKamb.value = Math.min(M.kamb, R * 0.05); u.uBorke.value = 0.008 + z.borke * jung;
        u.uReife.value = stufe(art.reif[0], art.reif[0] + 14, al); u.uRel.value = z.relief * stufe(art.reif[0] - 2, art.reif[1], al) + 0.004 * jung;
        u.uKern.value = Math.max(0, radius(Math.max(0, al - z.splintN))); u.uMark.value = Math.min(M.mark, 0.012 + R * 0.1);
        u.uHolz.value.set(trocken(al) === 48 ? 2 : 1, art.gef, z.strahl, z.kernK); u.uRing.value.set(z.weich, z.linie, z.frueh, z.fein); u.uLeit.value = Math.min(z.leit, R * 0.6); u.uRau.value = z.rau; u.uAstL.value = 0.1 + 0.32 * klemm(R / 1.1, 0, 1) - 0.3 * klemm((R - 1.1) / 0.5, 0, 1);
        u.uWahl.value.set(Math.min(Math.floor(al), 36), trocken(al));
      }
      function trocken(al) { var n, t = TROCKEN[0]; for (n = 0; n < TROCKEN.length; n++) if (TROCKEN[n] <= al - 1) t = TROCKEN[n]; return Math.min(t, Math.max(1, Math.floor(al))); }

      /* ---------- 10 · Orte: dieselbe Rechnung wie im Schatter ---------- */
      function gesamt() { return u.uR.value + u.uBast.value + u.uBorke.value; }
      function punkt(a, qq, y, v) { var r = qq * form(a, y); return v.set(Math.sin(a) * r, y, Math.cos(a) * r); }
      function rechts(qq, y, v, vor) { punkt(M.k2, qq, y, v); v.x -= Math.cos(M.k2) * (vor || 0); v.z += Math.sin(M.k2) * (vor || 0); return v; }
      function astY(x) { return AST.y + x * AST.s / AST.c; }

      /* ---------- 11 · Stroeme, die mit dem Stamm wachsen ---------- */
      /** zug(stoff, n, groesse, bahn): bahn(i, u, p) schreibt den Ort nach p und gibt 0…1 zurueck (wie gross das Teilchen dort ist). */
      function flicke(m, name, fn) {
        var alt = m.onBeforeCompile, vor = m.userData.gsFlick || ''; m.userData.gsFlick = vor + '|' + name;
        m.onBeforeCompile = function (sh, r) { if (vor) alt.call(m, sh, r); fn(sh); }; m.customProgramCacheKey = function () { return m.userData.gsFlick; };
      }
      /** Beim Naeherkommen werden Teilchen kleiner: Sie bleiben Zeichen fuer einen Stoff und verdecken das Gewebe nicht. */
      function inDerNaeheKlein(sh) { sh.vertexShader = sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n#ifdef USE_INSTANCING\ntransformed *= clamp(pow(length((modelViewMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz) / 14.0, 0.8), 0.13, 1.1);\n#endif'); }
      function zug(stoff, anzahl, groesse, tempo, bahn) {
        anzahl = Math.max(4, Math.round(anzahl * q.teilchen)); var m = H.teilchen(stoff, anzahl, { groesse: groesse }); flicke(m.material, 'nah', inDerNaeheKlein); var  uu = new Float32Array(anzahl), ph = new Float32Array(anzahl), si = new Float32Array(anzahl), gr = new Float32Array(anzahl), rn = H.zufall(anzahl * 7 + stoff.length), n, zeit = 0, p = V(0, 0, 0);
        for (n = 0; n < anzahl; n++) { uu[n] = (n * 0.61803398875 + rn() * 0.05) % 1; ph[n] = rn() * 6.28; gr[n] = 0.85 + rn() * 0.3; }
        var S = { objekt: m, stoff: stoff, staerke: 1, tempo: tempo, daempfe: function (k) { m.daempfe(k); }, betone: function (an) { m.betone(an); }, takt: function (dt) {
          var f = H.tempoFaktor, anteil = S.staerke * H.dichte, nach = 1 - Math.exp(-dt * 3), n, g; zeit += dt * f;
          for (n = 0; n < anzahl; n++) { uu[n] += dt * f * S.tempo * (0.9 + 0.2 * gr[n]); if (uu[n] >= 1) uu[n] -= 1; si[n] += ((n / anzahl < anteil ? 1 : 0) - si[n]) * nach; g = bahn(n, uu[n], p, zeit + ph[n]) * si[n] * gr[n]; m.setze(n, p.x, p.y, p.z, g, zeit * 0.8 + ph[n]); }
          m.fertig();
        } };
        return S;
      }
      function blende(x, a, b) { return x < a ? x / a : x > 1 - b ? (1 - x) / b : 1; }
      var zr = H.zufall(77), bahnW = [], bahnZ = [], bahnO = []; for (i = 0; i < 160; i++) { bahnW.push(zr()); bahnZ.push(zr()); bahnO.push(zr()); }
      /* Wasser: steigt im aeusseren Splintholz; unterhalb des Astes biegt ein Teil in den Ast ab */
      var sWasser = zug('wasser', 110, 0.036, 0.16, function (n, s, p) {
        var R = u.uR.value, d = 0.014 + bahnW[n % 160] * u.uLeit.value * 0.86, qq = Math.max(R * 0.3, R - d), links = n % 10 < 3, x, y, yk, L1, L2, l, X1;
        if (links) { y = M.boden + 0.02 + s * (M.oben - M.boden); punkt(M.k1, qq, y, p); p.x += Math.cos(M.k1) * 0.03; p.z -= Math.sin(M.k1) * 0.03; return blende(s, 0.06, 0.05); }
        x = qq * form(M.k2, 0.4); yk = astY(x) - AST.dick * qq / AST.c;                       // hier trifft die Bahn den Ast
        if (n % 10 < 7) { X1 = gesamt() * form(M.k2, 0.6) + u.uAstL.value; L1 = Math.max(0.01, yk - M.boden); L2 = (X1 - x) / AST.c; l = s * (L1 + L2); if (l < L1) y = M.boden + l; else { l -= L1; x += l * AST.c; y = yk + l * AST.s; } }
        else { yk = astY(x) + AST.dick * qq / AST.c; y = yk + s * (M.oben - yk); }
        p.set(Math.sin(M.k2) * x - Math.cos(M.k2) * 0.03, y, Math.cos(M.k2) * x + Math.sin(M.k2) * 0.03); return blende(s, 0.06, 0.05);
      });
      /* Zucker: im Bast, meist abwaerts, ein kleiner Teil aufwaerts; vorn sieht man ihn auf dem freigelegten Bast */
      var sZucker = zug('zucker', 84, 0.05, 0.075, function (n, s, p, t) {
        var R = u.uR.value, dB = u.uBast.value, qq = R + u.uKamb.value + (dB - u.uKamb.value) * (0.3 + 0.45 * bahnZ[n % 160]), art = n % 12, auf = art === 5 || art === 11, z = auf ? s : 1 - s, x, y, yk, X1, L1, L2, l, a;
        if (art < 5) { a = M.k1 + 0.05 + (M.k2 - M.k1 - 0.1) * bahnZ[(n * 3) % 160]; y = M.borke + z * (M.bast - M.borke); punkt(a, R + dB + 0.022, y, p); return blende(s, 0.16, 0.16) * 0.9; }
        if (art < 7) { y = M.bast + z * (M.oben - M.bast); punkt(M.k1, qq, y, p); p.x += Math.cos(M.k1) * 0.034; p.z -= Math.sin(M.k1) * 0.034; return blende(s, 0.06, 0.06); }
        x = qq * form(M.k2, 0.4); yk = astY(x) - AST.dick * qq / AST.c;
        if (art < 10) { X1 = gesamt() * form(M.k2, 0.6) + u.uAstL.value; L1 = Math.max(0.01, yk - M.bast); L2 = (X1 - x) / AST.c; l = z * (L1 + L2); if (l < L1) y = M.bast + l; else { l -= L1; x += l * AST.c; y = yk + l * AST.s; } }
        else { yk = astY(x) + AST.dick * qq / AST.c; y = yk + z * (M.oben - yk); }
        p.set(Math.sin(M.k2) * x - Math.cos(M.k2) * 0.036, y, Math.cos(M.k2) * x + Math.sin(M.k2) * 0.036); return blende(s, 0.06, 0.06);
      });
      /* Sauerstoff: aus der Luft durch die Korkporen; an der angeschnittenen Pore sieht man ihn bis zum Bast wandern */
      var sO2 = zug('o2', 44, 0.042, 0.11, function (n, s, p, t) {
        var m = n % 11 < 5 ? 0 : 1 + n % (POREN.length - 1), a = POREN[m][0], y = POREN[m][1], R = u.uR.value, aussen = gesamt() + u.uRel.value * Z.zahl.porH, innen = m ? aussen - 0.02 : R + u.uBast.value * 0.55, weg = 0.62, e = 1 - s, qq, st2 = e * e * 0.34, w1 = Math.sin(t * 1.3) * 0.5 + Math.sin(t * 2.9) * 0.25, w2 = Math.cos(t * 1.1) * 0.5 + Math.sin(t * 2.3) * 0.25;
        qq = innen + (aussen + weg - innen) * e; var hier = qq > aussen ? Math.min(1, (qq - aussen) / 0.3) : 0;
        punkt(a + ((bahnO[n % 160] - 0.5) * 1.2 * hier * 0.5 + w1 * 0.05 * hier) / Math.max(0.5, R), qq, y + (bahnO[(n * 7) % 160] - 0.5) * 0.9 * st2 + w2 * (0.03 + 0.07 * hier), p);
        if (!m) { p.x -= Math.cos(M.k2) * (0.035 + 0.12 * hier); p.z += Math.sin(M.k2) * (0.035 + 0.12 * hier); }
        return blende(s, 0.2, m ? 0.12 : 0.1);
      });
      var stroeme = [sWasser, sZucker, sO2];
      for (i = 0; i < stroeme.length; i++) g.add(stroeme[i].objekt);

      /* ---------- 12 · Rueckgabe an den Kern ---------- */
      setzeArt(artStart, true); rechne();
      var NR = { borke: 1, poren: 2, bast: 3, kambium: 4, splint: 5, kern: 6, mark: 7, ring: 8, frueh: 9, strahl: 10, trocken: 11, ast: 12 }, WEG = { wasser: 5, zucker: 3, o2: 2 };
      /** Hell wird das gewaehlte Teil, sonst das Gewebe, in dem der gewaehlte Stoff unterwegs ist. */
      function zeige() { var n = NR[Z.teil] || WEG[Z.stoff]; if (n) u.uTeil.value = n; Z.anZiel = NR[Z.teil] ? 1 : n ? 0.55 : 0; }
      var v = V(0, 0, 0);
      /** Blick auf eine Stelle der rechten Schnittflaeche; wird bei jedem Antippen neu gerechnet, weil der Stamm waechst. */
      function schau(fn, abstand, winkel, hoch, mit) { var b = { auf: [0, 0, 0], abstand: abstand, winkel: winkel, hoehe: hoch }; return function () { var jetzt = Z.alter; Z.alter = Z.alterZiel; rechne(); fn(v); b.auf[0] = v.x; b.auf[1] = v.y; b.auf[2] = v.z; b.abstand = abstand * (1 - (mit || 0) * (1 - klemm(u.uR.value, 0.12, 1.4))); Z.alter = jetzt; rechne(); return b; }; }
      function teil(o, blick) { Object.defineProperty(o, 'blick', { get: blick, enumerable: true }); return o; }
      /* Kernholz gibt es erst, wenn der Stamm aelter ist als sein Splintholz; das erste trockene Jahr ist das vierzehnte. */
      function kernAb(art) { return ART[art].kernlos ? 1000 : art === 'foehre' ? 20 : ART[art].splintN + 8; }
      /** Welche Rinde der Stamm gerade traegt: die gewaehlte Art, beim Kirschbaum ab KIRSCHE_ALT Jahren die alte. */
      function rindeSoll() { return Z.artWunsch === 'kirsche' && Z.alterZiel >= KIRSCHE_ALT ? 'kirsche_alt' : Z.artWunsch; }
      function nur(o, ab, arten) { Object.defineProperty(o, 'nur', { get: function () { return arten ? { rinde: arten, alter: { von: ab(), bis: 120 } } : { alter: { von: ab(), bis: 120 } }; }, enumerable: true }); return o; }
      function mitteSplint() { return (u.uKern.value + u.uR.value) / 2; }

      /* Mitfahren: Mit dem Alter rueckt das gewaehlte Teil nach aussen oder innen. Den Blick rechnet der Kern allein beim Antippen, darum faehrt die Kamera von hier aus nach, gleich rasch wie der Stamm waechst. */
      var Fa = { an: false, lief: false, ist: [0, 0, 0, 1, 0, 0], soll: [0, 0, 0, 1, 0, 0], kam: { auf: [0, 0, 0], abstand: 1, winkel: 0, hoehe: 0 } }, rueck;
      function fahre() {
        var p, k, b = null, i, d; Fa.an = false; if (!Z.teil || !A._tu || !A._pruef) return;
        p = A._pruef(); k = p.kamera; if (!k || p.modus || p.flug || p.teil !== Z.teil) return;                                  // auf einer Reise fuehrt die Reise
        for (i = 0; i < rueck.teile.length; i++) if (rueck.teile[i].id === Z.teil) b = rueck.teile[i].blick;
        if (!b) return; for (i = 0; i < 3; i++) { Fa.ist[i] = k.auf[i]; Fa.soll[i] = b.auf[i]; }
        d = (b.winkel - k.winkel) % 360; if (d > 180) d -= 360; if (d < -180) d += 360;                                            // auf dem kurzen Weg herum
        Fa.ist[3] = k.abstand; Fa.ist[4] = k.winkel; Fa.ist[5] = k.hoehe; Fa.soll[3] = Math.max(b.abstand, rueck.kamera.min * 0.5); Fa.soll[4] = k.winkel + d; Fa.soll[5] = b.hoehe; Fa.kam.abstand = Fa.kam.winkel = Fa.kam.hoehe = 0; Fa.lief = false; Fa.an = true;
      }
      function hand() {                                                                // Dreht oder zoomt die Person waehrend der Fahrt, gehoert ihr dieser Teil der Kamera; der Rest faehrt weiter
        var k = A._pruef().kamera, a = Fa.kam, i; if (!k) { Fa.an = false; return; }
        if (Math.abs(k.winkel - a.winkel) > 0.04 || Math.abs(k.hoehe - a.hoehe) > 0.04) a.winkel = a.hoehe = undefined;
        if (Math.abs(k.abstand / a.abstand - 1) > 0.004) a.abstand = undefined;
        for (i = 0; i < 3; i++) if (Math.abs(k.auf[i] - a.auf[i]) > 0.004) Fa.an = false;                                       // verschoben: Die Fahrt ist zu Ende
      }
      function stelleKamera(x, y, z, abstand, winkel, hoehe) {
        var k = Fa.kam; k.auf[0] = x; k.auf[1] = y; k.auf[2] = z; if (k.abstand !== undefined) k.abstand = abstand; if (k.winkel !== undefined) { k.winkel = winkel; k.hoehe = hoehe; }
        A._tu('kamera', k); Fa.lief = true;
      }
      function fahrt(dt) {
        var i, d = 0, a = Fa.ist, z = Fa.soll; if (Fa.lief) hand(); if (!Fa.an) return;
        for (i = 0; i < 6; i++) { a[i] = w.ruhig ? z[i] : H.geh(a[i], z[i], 2.4, dt); d = Math.max(d, Math.abs(a[i] - z[i]) * (i > 3 ? 0.05 : 1)); }
        stelleKamera(a[0], a[1], a[2], a[3], a[4], a[5]); if (d < 0.003) Fa.an = false;
      }

      rueck = {
        kamera: { auf: [0.0, -0.08, 0], abstand: 6.35, winkel: -10, hoehe: 26, min: 0.9, max: 9.5, hoeheMin: 3, hoeheMax: 78, schwenk: 2.2, nebel: [1.2, 3.2] },
        stoffe: ['wasser', 'zucker', 'o2'],
        teile: [
          teil({ id: 'borke', titel: 'st_borke', satz: 'st_borke_s', mehr: 'st_borke_m', ort: function (z) { return punkt(-0.3, gesamt() + 0.05, -1.36, z); }, rang: 1 }, schau(function (z) { punkt(-0.18, gesamt(), -1.45, z); }, 2.1, -10, 12, 0.5)),
          teil({ id: 'poren', titel: 'st_poren', satz: 'st_poren_s', mehr: 'st_poren_m', ort: function (z) { return rechts(gesamt() + u.uRel.value * Z.zahl.porH * 0.5, POREN[0][1], z, 0.02); }, rang: 2 }, schau(function (z) { rechts(gesamt(), POREN[0][1], z); }, 0.95, 22, 14, 0.2)),
          teil({ id: 'bast', titel: 'st_bast', satz: 'st_bast_s', mehr: 'st_bast_m', ort: function (z) { return punkt(0.16, u.uR.value + u.uBast.value + 0.01, (M.bast + M.borke) / 2, z); }, rang: 1, tiefer: 'leitung' }, schau(function (z) { punkt(0.2, u.uR.value + u.uBast.value, M.bast - 0.06, z); }, 1.5, 10, 20, 0.4)),
          teil({ id: 'kambium', titel: 'st_kambium', satz: 'st_kambium_s', mehr: 'st_kambium_m', ort: function (z) { return rechts(u.uR.value + 0.005, 0.05, z, 0.01); }, rang: 2 }, schau(function (z) { rechts(u.uR.value, 0.02, z); }, 0.6, 16, 10)),
          teil({ id: 'splint', titel: 'st_splint', satz: 'st_splint_s', mehr: 'st_splint_m', ort: function (z) { return rechts(mitteSplint(), -0.22, z, 0.01); }, rang: 1, tiefer: 'leitung' }, schau(function (z) { rechts(mitteSplint(), -0.22 + 0.32 * klemm(u.uR.value * 0.8 + 0.2, 0.3, 1), z); }, 1.9, 18, 12, 0.8)),
          nur(teil({ id: 'kern', titel: 'st_kern', satz: 'st_kern_s', mehr: 'st_kern_m', ort: function (z) { return rechts(Math.max(0.05, u.uKern.value * 0.55), 1.25, z, 0.01); }, rang: 1 }, schau(function (z) { rechts(Math.max(0.05, u.uKern.value * 0.6), 0.9, z); }, 2.4, 14, 26, 0.8)), function () { return kernAb(ART[Z.artWunsch].kernlos ? 'eiche' : Z.artWunsch); }, ARTEN.filter(function (a) { return !ART[a].kernlos; })),
          teil({ id: 'mark', titel: 'st_mark', satz: 'st_mark_s', mehr: 'st_mark_m', ort: function (z) { return z.set(0, M.oben, 0.0); }, rang: 2 }, schau(function (z) { z.set(0.02, M.oben - 0.05, 0.02); }, 0.8, 16, 48, 0.5)),
          teil({ id: 'ring', titel: 'st_ring', satz: 'st_ring_s', mehr: 'st_ring_m', ort: function (z) { return punkt(-1.5, (radius(u.uWahl.value.x) + radius(u.uWahl.value.x - 1)) / 2, M.oben, z); }, rang: 2 }, schau(function (z) { punkt(-1.5, radius(u.uWahl.value.x), M.oben, z); }, 1.7, -30, 52, 0.9)),
          teil({ id: 'frueh', titel: 'st_frueh', satz: 'st_frueh_s', mehr: 'st_frueh_m', ort: function (z) { return punkt(M.k1 - 0.32, radius(Math.min(Z.alter * 0.5, 17)), M.oben, z); }, rang: 3 }, schau(function (z) { punkt(M.k1 - 0.32, radius(Math.min(Z.alter * 0.5, 17)), M.oben, z); }, 0.5, -20, 60, 0.3)),
          teil({ id: 'strahl', titel: 'st_strahl', satz: 'st_strahl_s', mehr: 'st_strahl_m', ort: function (z) { return punkt(-2.3, u.uR.value * 0.62, M.oben, z); }, rang: 3 }, schau(function (z) { punkt(-2.3, u.uR.value * 0.6, M.oben, z); }, 0.9, -30, 62, 0.7)),
          nur(teil({ id: 'trocken', titel: 'st_trocken', satz: 'st_trocken_s', mehr: 'st_trocken_m', ort: function (z) { return punkt(-0.98, radius(u.uWahl.value.y), M.oben, z); }, rang: 2 }, schau(function (z) { punkt(-0.98, radius(u.uWahl.value.y), M.oben, z); }, 0.75, -24, 56, 0.5)), function () { return TROCKEN[0] + 1; }),
          teil({ id: 'ast', titel: 'st_ast', satz: 'st_ast_s', mehr: 'st_ast_m', ort: function (z) { var x = gesamt() * form(M.k2, 0.6) * 0.72; return z.set(Math.sin(M.k2) * x - Math.cos(M.k2) * 0.01, astY(x), Math.cos(M.k2) * x + Math.sin(M.k2) * 0.01); }, rang: 2 }, schau(function (z) { var x = gesamt() * 0.85; z.set(Math.sin(M.k2) * x, astY(x), Math.cos(M.k2) * x); }, 2.3, 20, 14, 0.8))
        ],
        regler: [
          { id: 'alter', titel: 'st_r_alter', wert: 'st_r_jahre', art: 'schieber', min: 5, max: 120, schritt: 1, start: 70, wechsel: function (x) { var ab = kernAb(Z.artWunsch); if (Z.alterZiel >= ab && x < ab) w.sag('st_sag_jung'); if (Z.artWunsch === 'kirsche' && Z.alterZiel < KIRSCHE_ALT && x >= KIRSCHE_ALT) w.sag('st_sag_kirsche'); Z.alterZiel = x; fahre(); } },
          { id: 'rinde', titel: 'st_r_rinde', art: 'wahl', werte: ARTEN.map(function (a) { return { id: a, titel: 'st_a_' + a }; }), start: 'eiche', wechsel: function (x) { if (x !== Z.artWunsch) w.sag('st_sag_' + x); Z.artWunsch = x; } }
        ],

        bild: function (dt, t) {
          var z = Z.zahl, soll = rindeSoll(), a, n, f;
          Z.uhr += dt * H.tempoFaktor; u.uZeit.value = Z.uhr;
          Z.alter = H.geh(Z.alter, Z.alterZiel, 2.4, dt); if (w.ruhig || Math.abs(Z.alter - Z.alterZiel) < 0.02) Z.alter = Z.alterZiel;      // weniger Bewegung: das neue Alter steht sofort
          if (soll !== Z.art && Z.misch >= 1) {                                         // ein Wechsel nach dem anderen, je Bild ein kleiner Schritt
            if (vorrat[soll]) { Z.arbeit = null; setzeArt(soll, false); }
            else { if (!Z.arbeit || Z.arbeitArt !== soll) { Z.arbeit = rinde(soll); Z.arbeitArt = soll; Z.schritt = 0; } Z.arbeit[Z.schritt++](); }
          }
          if (Z.misch < 1) Z.misch = Math.min(1, Z.misch + dt / 1.1); u.uMix.value = H.gleiten(Z.misch);
          a = ART[Z.art];
          for (n = 0; n < ZAHLEN.length; n++) z[ZAHLEN[n]] = H.geh(z[ZAHLEN[n]], ZAHLEN[n] === 'splintN' ? splintVon(Z.art, Z.alter) : a[ZAHLEN[n]], 3.2, dt);
          for (n = 0; n < FARBEN.length; n++) u[FARBEN[n][1]].value.lerp(ziel[Z.art][FARBEN[n][0]], 1 - Math.exp(-3.2 * dt));
          rechne(); if (Fa.an) fahrt(dt);
          Z.an = H.geh(Z.an, Z.anZiel, 4, dt); u.uAn.value = Z.an; u.uPuls.value = 0.5 + 0.5 * Math.sin(t * 2.6);
          if (Z.an < 0.02 && !Z.anZiel) u.uTeil.value = 0;
          sWasser.tempo = 0.1 * z.tempo;
          f = klemm(0.25 + 0.8 * u.uR.value, 0.3, 1); for (n = 0; n < stroeme.length; n++) { stroeme[n].staerke = f; stroeme[n].takt(dt); }
        },
        /* Kommt man aus einer anderen Ansicht zurueck, ruft der Kern `folge(null)`, aber nicht `zeigen(null)`: Dann ist kein Teil mehr gewaehlt */
        folge: function (stoff) { if (!stoff && Z.teil && A._pruef && !A._pruef().teil) { Z.teil = null; Fa.an = false; } Z.stoff = stoff; zeige(); H.folge(stroeme, stoff); u.uFluss.value.set(!stoff || stoff === 'wasser' ? 1 : 0.1, !stoff || stoff === 'zucker' ? 1 : 0.1); },
        zeigen: function (id) { Z.teil = id; Fa.an = false; zeige(); },
        weg: function () { jahrTex.dispose(); ringTex.dispose(); rauschTex.dispose(); kartenA.dispose(); kartenB.dispose(); vorrat = {}; }
      };
      return rueck;
    }
  });

  /* ================================================================ Texte (de · fr · it · en · es) */
  A.texte({
    st_titel: { de: 'Im Stamm', fr: 'Dans le tronc', it: 'Dentro il tronco', en: 'Inside the trunk', es: 'Dentro del tronco' },
    st_satz: {
      de: 'Unter der Rinde kommt jedes Jahr ein neuer Holzring dazu, so wird der Stamm dicker. Aussen leitet er Wasser und Zucker, das ganze Holz trägt den Baum.',
      fr: 'Chaque année, un nouvel anneau de bois se forme sous l’écorce et le tronc grossit. L’extérieur conduit l’eau et le sucre, tout le bois soutient l’arbre.',
      it: 'Ogni anno sotto la corteccia si aggiunge un nuovo anello di legno e il tronco ingrossa. All’esterno conduce acqua e zucchero, tutto il legno sostiene l’albero.',
      en: 'Every year a new ring of wood is added beneath the bark, and the trunk grows thicker. Its outer part carries water and sugar, and all of its wood gives support.',
      es: 'Cada año se añade un nuevo anillo de madera bajo la corteza y el tronco engrosa. Por fuera conduce agua y azúcar, toda la madera sostiene el árbol.'
    },
    st_mehr: {
      de: 'Ein Keil ist bis zum Mark herausgesägt, vorn sind Borke und Bast stufenweise abgetragen. Das Kambium ist dicker gezeichnet, als es ist, und Wasser, Zucker und Sauerstoff sind stark vergrössert. Mit der Baumart wechselt auch das Holz; wie rasch ein Stamm dick wird, hängt von Art, Boden und Klima ab und ist hier für alle gleich.',
      fr: 'Un quartier a été scié jusqu’à la moelle ; à l’avant, l’écorce et le liber sont retirés par paliers. Le cambium est dessiné plus épais qu’il ne l’est, et l’eau, le sucre et l’oxygène sont fortement agrandis. Le bois change avec l’espèce ; la vitesse à laquelle un tronc grossit dépend de l’espèce, du sol et du climat, mais elle est ici la même pour toutes.',
      it: 'Uno spicchio è stato segato fino al midollo; davanti la corteccia e il libro sono tolti a gradini. Il cambio è disegnato più spesso di quanto sia, e acqua, zucchero e ossigeno sono molto ingranditi. Con la specie cambia anche il legno; la velocità con cui un tronco ingrossa dipende da specie, suolo e clima, ma qui è uguale per tutte.',
      en: 'A wedge has been sawn out down to the pith; at the front, the outer and inner bark are peeled away in steps. The cambium is drawn thicker than it is, and water, sugar and oxygen are greatly enlarged. The wood changes with the species; how fast a trunk thickens depends on species, soil and climate, but here it is the same for all.',
      es: 'Se ha serrado una cuña hasta la médula; delante, la corteza y el líber están retirados en escalones. El cámbium está dibujado más grueso de lo que es, y el agua, el azúcar y el oxígeno están muy ampliados. Con la especie cambia también la madera; la rapidez con que engrosa un tronco depende de la especie, el suelo y el clima, pero aquí es igual para todas.'
    },

    st_borke: { de: 'Borke', fr: 'Écorce morte (rhytidome)', it: 'Corteccia esterna (ritidoma)', en: 'Outer bark (rhytidome)', es: 'Corteza externa (ritidoma)' },
    st_borke_s: {
      de: 'Die äusserste Schicht ist abgestorben. Sie schützt den Stamm vor Hitze, Frost, Austrocknen und Verletzungen.',
      fr: 'La couche la plus externe est morte. Elle protège le tronc de la chaleur, du gel, du dessèchement et des blessures.',
      it: 'Lo strato più esterno è morto. Protegge il tronco da calore, gelo, disseccamento e ferite.',
      en: 'The outermost layer is dead. It protects the trunk from heat, frost, drying out and injury.',
      es: 'La capa más externa está muerta. Protege el tronco del calor, las heladas, la desecación y las heridas.'
    },
    st_borke_m: {
      de: 'Bei den meisten Bäumen entsteht unter der Borke immer wieder neues Korkgewebe. Wird der Stamm dicker, reissen die alten Lagen auf oder blättern ab, bei jeder Art auf typische Weise. Die Rotbuche behält ihr erstes Korkgewebe, darum bleibt ihre Rinde dünn und glatt.',
      fr: 'Chez la plupart des arbres, de nouvelles couches de liège se forment sans cesse sous l’écorce morte. Quand le tronc grossit, les anciennes se fendent ou se détachent, de façon typique pour chaque espèce. Le hêtre garde son premier tissu de liège : son écorce reste donc mince et lisse.',
      it: 'Nella maggior parte degli alberi, sotto la corteccia esterna si formano di continuo nuovi strati di sughero. Quando il tronco ingrossa, quelli vecchi si fendono o si sfaldano, in modo tipico per ogni specie. Il faggio conserva il suo primo tessuto di sughero: perciò la sua corteccia resta sottile e liscia.',
      en: 'In most trees, new layers of cork keep forming beneath the outer bark. As the trunk grows thicker, the old layers crack or flake off, in a way typical of each species. Beech keeps its first cork tissue, so its bark stays thin and smooth.',
      es: 'En la mayoría de los árboles se forman una y otra vez nuevas capas de corcho bajo la corteza externa. Cuando el tronco engrosa, las viejas se agrietan o se desprenden, de forma típica en cada especie. El haya conserva su primer tejido de corcho; por eso su corteza sigue fina y lisa.'
    },
    st_poren: { de: 'Korkporen (Lentizellen)', fr: 'Lenticelles', it: 'Lenticelle', en: 'Lenticels', es: 'Lenticelas' },
    st_poren_s: {
      de: 'Kork lässt kaum Luft durch. Durch lockere Stellen, die Korkporen, gelangt Sauerstoff zu den lebenden Zellen darunter.',
      fr: 'Le liège ne laisse guère passer l’air. Par des zones plus lâches, les lenticelles, l’oxygène atteint les cellules vivantes situées dessous.',
      it: 'Il sughero lascia passare pochissima aria. Attraverso punti più porosi, le lenticelle, l’ossigeno arriva alle cellule vive sottostanti.',
      en: 'Cork lets hardly any air through. Loose spots called lenticels allow oxygen to reach the living cells beneath the cork.',
      es: 'El corcho apenas deja pasar el aire. Por zonas más sueltas, las lenticelas, el oxígeno llega a las células vivas que hay debajo.'
    },
    st_poren_m: {
      de: 'Auch im Stamm atmen Zellen: in Bast, Kambium und Holzstrahlen. Der Sauerstoff dafür kommt aus der Luft um den Stamm und zum Teil gelöst im aufsteigenden Wasser, nicht aus den Blättern. In rissiger Borke liegen die Korkporen am Grund der Risse.',
      fr: 'Dans le tronc aussi, des cellules respirent : dans le liber, le cambium et les rayons du bois. Leur oxygène vient de l’air autour du tronc et, pour une part, de l’eau qui monte, où il est dissous ; il ne vient pas des feuilles. Dans une écorce crevassée, les lenticelles se trouvent au fond des fissures.',
      it: 'Anche nel tronco ci sono cellule che respirano: nel libro, nel cambio e nei raggi del legno. L’ossigeno viene dall’aria intorno al tronco e in parte, disciolto, dall’acqua che sale, non dalle foglie. Nella corteccia fessurata le lenticelle si trovano in fondo alle fessure.',
      en: 'Cells in the trunk breathe too: in the inner bark, the cambium and the wood rays. Their oxygen comes from the air around the trunk and, in part, dissolved in the rising water, not from the leaves. In furrowed bark, the lenticels lie at the bottom of the cracks.',
      es: 'También en el tronco respiran células: en el líber, el cámbium y los radios de la madera. Ese oxígeno viene del aire que rodea el tronco y, en parte, disuelto en el agua que sube, no de las hojas. En una corteza agrietada, las lenticelas están en el fondo de las grietas.'
    },
    st_bast: { de: 'Bast (Phloem)', fr: 'Liber (phloème)', it: 'Libro (floema)', en: 'Inner bark (phloem)', es: 'Líber (floema)' },
    st_bast_s: {
      de: 'Hier wandert Zucker aus den Blättern: meist abwärts zu den Wurzeln, aber auch zu Knospen, Früchten und jungen Trieben.',
      fr: 'Ici circule le sucre venu des feuilles : le plus souvent vers le bas, jusqu’aux racines, mais aussi vers les bourgeons, les fruits et les jeunes pousses.',
      it: 'Qui viaggia lo zucchero delle foglie: per lo più verso il basso, fino alle radici, ma anche verso gemme, frutti e giovani germogli.',
      en: 'Sugar from the leaves travels here: mostly down to the roots, but also to buds, fruits and young shoots.',
      es: 'Por aquí viaja el azúcar de las hojas: casi siempre hacia abajo, a las raíces, pero también a yemas, frutos y brotes jóvenes.'
    },
    st_bast_m: {
      de: 'Vor allem die innerste, jüngste Schicht leitet. Das Kambium bildet nach aussen neuen Bast; der alte wird zusammengedrückt und geht mit der Zeit in der Borke auf.',
      fr: 'C’est surtout la couche la plus jeune, à l’intérieur, qui conduit. Le cambium forme du liber neuf vers l’extérieur ; l’ancien est comprimé et finit par faire partie de l’écorce morte.',
      it: 'A condurre è soprattutto lo strato più giovane, quello interno. Il cambio forma nuovo libro verso l’esterno; quello vecchio viene schiacciato e col tempo entra a far parte della corteccia esterna.',
      en: 'It is mainly the youngest, innermost layer that conducts. The cambium adds new inner bark towards the outside; the old is squeezed together and in time becomes part of the outer bark.',
      es: 'Conduce sobre todo la capa más joven, la interior. El cámbium forma líber nuevo hacia fuera; el viejo queda comprimido y con el tiempo pasa a formar parte de la corteza externa.'
    },
    st_kambium: { de: 'Kambium', fr: 'Cambium', it: 'Cambio', en: 'Cambium', es: 'Cámbium' },
    st_kambium_s: {
      de: 'Eine hauchdünne Schicht aus Zellen, die sich teilen. Nach innen entsteht Holz, nach aussen Bast: So wird der Stamm dicker.',
      fr: 'Une couche très mince de cellules qui se divisent. Vers l’intérieur se forme le bois, vers l’extérieur le liber : ainsi le tronc grossit.',
      it: 'Uno strato sottilissimo di cellule che si dividono. Verso l’interno nasce il legno, verso l’esterno il libro: così il tronco ingrossa.',
      en: 'A wafer-thin layer of dividing cells. Towards the inside it makes wood, towards the outside inner bark: this is how the trunk thickens.',
      es: 'Una capa finísima de células que se dividen. Hacia dentro se forma madera, hacia fuera líber: así engrosa el tronco.'
    },
    st_kambium_m: {
      de: 'Das Kambium besteht aus wenigen Zelllagen und ist hier dicker gezeichnet. Nach innen bildet es viel mehr Zellen als nach aussen, darum besteht ein Stamm zum grössten Teil aus Holz.',
      fr: 'Le cambium ne compte que quelques couches de cellules ; il est dessiné ici plus épais. Il forme bien plus de cellules vers l’intérieur que vers l’extérieur : c’est pourquoi un tronc est surtout fait de bois.',
      it: 'Il cambio è formato da pochi strati di cellule e qui è disegnato più spesso. Verso l’interno forma molte più cellule che verso l’esterno: per questo un tronco è fatto soprattutto di legno.',
      en: 'The cambium consists of a few layers of cells and is drawn thicker here. It makes far more cells towards the inside than towards the outside, which is why a trunk is mostly wood.',
      es: 'El cámbium consta de unas pocas capas de células y aquí está dibujado más grueso. Forma muchas más células hacia dentro que hacia fuera; por eso un tronco es sobre todo madera.'
    },
    st_splint: { de: 'Splintholz', fr: 'Aubier', it: 'Alburno', en: 'Sapwood', es: 'Albura' },
    st_splint_s: {
      de: 'Im jüngeren, äusseren Holz steigt Wasser mit Mineralstoffen von den Wurzeln zur Krone.',
      fr: 'Dans le bois jeune, à l’extérieur, l’eau et les sels minéraux montent des racines vers la cime.',
      it: 'Nel legno più giovane, quello esterno, l’acqua con i sali minerali sale dalle radici alla chioma.',
      en: 'In the younger, outer wood, water carrying minerals rises from the roots to the crown.',
      es: 'Por la madera más joven, la exterior, el agua con minerales sube de las raíces a la copa.'
    },
    st_splint_m: {
      de: 'Bei der Eiche fliesst das meiste Wasser im jüngsten Ring, bei Buche und Birke in vielen äusseren Ringen. Im Splintholz leben auch Zellen, die Vorräte speichern.',
      fr: 'Chez le chêne, l’essentiel de l’eau passe par le cerne le plus jeune ; chez le hêtre et le bouleau, par de nombreux cernes externes. L’aubier contient aussi des cellules vivantes qui stockent des réserves.',
      it: 'Nella quercia gran parte dell’acqua scorre nell’anello più giovane; nel faggio e nella betulla in molti anelli esterni. Nell’alburno vivono anche cellule che conservano riserve.',
      en: 'In oak, most of the water flows through the youngest ring; in beech and birch, through many outer rings. Sapwood also contains living cells that store reserves.',
      es: 'En el roble, la mayor parte del agua fluye por el anillo más joven; en el haya y el abedul, por muchos anillos externos. En la albura viven también células que almacenan reservas.'
    },
    st_kern: { de: 'Kernholz', fr: 'Bois de cœur (duramen)', it: 'Durame', en: 'Heartwood', es: 'Duramen' },
    st_kern_s: {
      de: 'Das innere Holz leitet kein Wasser mehr. Es hilft den Baum zu tragen und ist bei vielen Arten dunkler als das Splintholz.',
      fr: 'Le bois intérieur ne conduit plus d’eau. Il aide à porter l’arbre et, chez beaucoup d’espèces, il est plus foncé que l’aubier.',
      it: 'Il legno interno non conduce più acqua. Aiuta a sostenere l’albero e in molte specie è più scuro dell’alburno.',
      en: 'The inner wood no longer carries water. It helps to hold up the tree and is darker than the sapwood in many species.',
      es: 'La madera interior ya no conduce agua. Ayuda a sostener el árbol y en muchas especies es más oscura que la albura.'
    },
    st_kern_m: {
      de: 'Seine Zellen sind abgestorben; eingelagerte Stoffe machen es oft haltbarer. Buche und Birke bilden kein eigentliches Kernholz: Ihr Holz sieht innen meist gleich aus wie aussen.',
      fr: 'Ses cellules sont mortes ; les substances qui s’y déposent le rendent souvent plus durable. Le hêtre et le bouleau ne forment pas de véritable bois de cœur : leur bois a le plus souvent le même aspect à l’intérieur et à l’extérieur.',
      it: 'Le sue cellule sono morte; le sostanze che vi si depositano lo rendono spesso più durevole. Faggio e betulla non formano un vero durame: il loro legno di solito ha lo stesso aspetto all’interno e all’esterno.',
      en: 'Its cells are dead, and substances deposited in them often make it more durable. Beech and birch form no true heartwood: their wood usually looks the same inside and out.',
      es: 'Sus células están muertas; las sustancias depositadas en ella suelen hacerla más duradera. El haya y el abedul no forman un duramen propiamente dicho: su madera suele verse igual por dentro que por fuera.'
    },
    st_mark: { de: 'Mark', fr: 'Moelle', it: 'Midollo', en: 'Pith', es: 'Médula' },
    st_mark_s: {
      de: 'Der dünne Strang in der Mitte stammt vom jungen Trieb, aus dem der Stamm geworden ist.',
      fr: 'Le fin cordon au centre date de la jeune pousse qui est devenue le tronc.',
      it: 'Il sottile cordone al centro risale al giovane germoglio da cui è nato il tronco.',
      en: 'The thin strand in the middle dates from the young shoot that became the trunk.',
      es: 'El fino cordón del centro procede del brote joven que se convirtió en tronco.'
    },
    st_mark_m: {
      de: 'Das Mark besteht aus weichem Grundgewebe. Von hier nach aussen zählt man die Jahrringe.',
      fr: 'La moelle est faite d’un tissu tendre. C’est à partir d’elle que l’on compte les cernes, vers l’extérieur.',
      it: 'Il midollo è fatto di tessuto tenero. Da qui verso l’esterno si contano gli anelli annuali.',
      en: 'The pith is made of soft tissue. From here outwards, you count the annual rings.',
      es: 'La médula está hecha de tejido blando. Desde aquí hacia fuera se cuentan los anillos anuales.'
    },
    st_ring: { de: 'Jahrring', fr: 'Cerne annuel', it: 'Anello annuale', en: 'Annual ring', es: 'Anillo anual' },
    st_ring_s: {
      de: 'Jedes Jahr kommt aussen ein Ring dazu. Innen liegen die ältesten Ringe, dicht unter dem Bast die jüngsten.',
      fr: 'Chaque année, un cerne s’ajoute à l’extérieur. Au centre se trouvent les plus anciens, juste sous le liber les plus jeunes.',
      it: 'Ogni anno si aggiunge un anello all’esterno. All’interno ci sono gli anelli più vecchi, appena sotto il libro i più giovani.',
      en: 'Every year a ring is added on the outside. The oldest rings lie at the centre, the youngest just beneath the inner bark.',
      es: 'Cada año se añade un anillo por fuera. En el centro están los más viejos, justo bajo el líber los más jóvenes.'
    },
    st_ring_m: {
      de: 'Fertiges Holz bleibt an seinem Platz, neues legt sich darüber. Wie breit ein Ring wird, hängt vom Wetter, vom Licht, vom Boden und von den Nachbarbäumen ab.',
      fr: 'Le bois formé reste à sa place, le nouveau vient le recouvrir. La largeur d’un cerne dépend du temps qu’il fait, de la lumière, du sol et des arbres voisins.',
      it: 'Il legno già formato resta al suo posto, quello nuovo lo ricopre. La larghezza di un anello dipende dal meteo, dalla luce, dal suolo e dagli alberi vicini.',
      en: 'Finished wood stays where it is, and new wood is laid on top. How wide a ring becomes depends on weather, light, soil and neighbouring trees.',
      es: 'La madera ya formada se queda en su sitio y la nueva la recubre. La anchura de un anillo depende del tiempo atmosférico, la luz, el suelo y los árboles vecinos.'
    },
    st_frueh: { de: 'Früh- und Spätholz', fr: 'Bois initial et bois final', it: 'Legno primaticcio e tardivo', en: 'Earlywood and latewood', es: 'Madera temprana y tardía' },
    st_frueh_s: {
      de: 'Im Frühling entsteht helles Holz mit weiten Leitungsbahnen, im Sommer dichteres, dunkleres. So wird der Ring sichtbar.',
      fr: 'Au printemps se forme un bois clair aux larges conduits, en été un bois plus dense et plus foncé. C’est ce qui rend le cerne visible.',
      it: 'In primavera si forma legno chiaro con condotti larghi, in estate legno più denso e scuro. Così l’anello diventa visibile.',
      en: 'In spring the tree makes pale wood with wide conduits, in summer denser, darker wood. This is what makes the ring visible.',
      es: 'En primavera se forma madera clara con conductos anchos; en verano, más densa y oscura. Así se hace visible el anillo.'
    },
    st_frueh_m: {
      de: 'Die scharfe Grenze liegt dort, wo auf das Spätholz des einen Jahres das Frühholz des nächsten folgt. Bei der Eiche sieht man die weiten Gefässe des Frühholzes als feine Löcher.',
      fr: 'La limite nette se trouve là où le bois initial d’une année succède au bois final de la précédente. Chez le chêne, les larges vaisseaux du bois initial se voient comme de petits trous.',
      it: 'Il confine netto si trova dove al legno tardivo di un anno segue quello primaticcio dell’anno dopo. Nella quercia i vasi larghi del legno primaticcio si vedono come piccoli fori.',
      en: 'The sharp boundary lies where the latewood of one year meets the earlywood of the next. In oak, the wide vessels of the earlywood show up as tiny holes.',
      es: 'El límite nítido está donde a la madera tardía de un año le sigue la temprana del siguiente. En el roble, los vasos anchos de la madera temprana se ven como pequeños agujeros.'
    },
    st_strahl: { de: 'Holzstrahl', fr: 'Rayon ligneux', it: 'Raggio del legno', en: 'Wood ray', es: 'Radio leñoso' },
    st_strahl_s: {
      de: 'Feine Bänder ziehen von innen zur Rinde. Ihre lebenden Zellen leiten Wasser und Nährstoffe quer durch das Holz und speichern Vorräte.',
      fr: 'De fines bandes vont de l’intérieur vers l’écorce. Leurs cellules vivantes conduisent eau et nutriments à travers le bois et stockent des réserves.',
      it: 'Bande sottili vanno dall’interno alla corteccia. Le loro cellule vive conducono acqua e nutrienti attraverso il legno e conservano riserve.',
      en: 'Fine bands run from the inside to the bark. Their living cells carry water and nutrients across the wood and store reserves.',
      es: 'Finas bandas van del interior a la corteza. Sus células vivas llevan agua y nutrientes a través de la madera y guardan reservas.'
    },
    st_strahl_m: {
      de: 'In einem Längsschnitt durch die Stammmitte erscheinen sie als glänzende Flecken, die man Spiegel nennt. Bei der Eiche sind einige so breit, dass man sie von blossem Auge sieht.',
      fr: 'Dans une coupe longitudinale passant par le centre du tronc, ils apparaissent comme des taches brillantes que l’on appelle mailles. Chez le chêne, certains sont si larges qu’on les voit à l’œil nu.',
      it: 'In una sezione longitudinale che passa per il centro del tronco appaiono come macchie lucenti, dette specchiature. Nella quercia alcuni sono così larghi che si vedono a occhio nudo.',
      en: 'In a lengthwise cut through the centre of the trunk, they appear as shiny patches known as ray fleck. In oak, some are so wide that you can see them with the naked eye.',
      es: 'En un corte longitudinal por el centro del tronco aparecen como manchas brillantes, llamadas espejuelos. En el roble, algunos son tan anchos que se ven a simple vista.'
    },
    st_trocken: { de: 'Trockenes Jahr', fr: 'Année sèche', it: 'Anno secco', en: 'Dry year', es: 'Año seco' },
    st_trocken_s: {
      de: 'Fehlt im Sommer Wasser, wächst der Baum weniger, und der Ring wird schmal.',
      fr: 'Si l’eau manque en été, l’arbre pousse moins et le cerne reste étroit.',
      it: 'Se in estate manca l’acqua, l’albero cresce meno e l’anello resta stretto.',
      en: 'When water is scarce in summer, the tree grows less and the ring stays narrow.',
      es: 'Si en verano falta agua, el árbol crece menos y el anillo queda estrecho.'
    },
    st_trocken_m: {
      de: 'Bäume derselben Art und Gegend zeigen oft die gleiche Folge schmaler und breiter Ringe. Damit lässt sich altes Holz auf das Jahr genau datieren (Dendrochronologie). Auch Kälte oder Insektenfrass können einen Ring schmal machen.',
      fr: 'Les arbres d’une même espèce et d’une même région montrent souvent la même suite de cernes étroits et larges. On peut ainsi dater du bois ancien à l’année près (dendrochronologie). Le froid ou des insectes peuvent aussi rendre un cerne étroit.',
      it: 'Gli alberi della stessa specie e della stessa zona mostrano spesso la stessa sequenza di anelli stretti e larghi. Così si può datare il legno antico con la precisione di un anno (dendrocronologia). Anche il freddo o gli insetti possono rendere stretto un anello.',
      en: 'Trees of the same species in the same region often show the same sequence of narrow and wide rings. This makes it possible to date old wood to the exact year (dendrochronology). Cold or insect damage can also make a ring narrow.',
      es: 'Los árboles de la misma especie y zona suelen mostrar la misma sucesión de anillos estrechos y anchos. Así se puede datar madera antigua con precisión de un año (dendrocronología). También el frío o los insectos pueden estrechar un anillo.'
    },
    st_ast: { de: 'Astansatz', fr: 'Départ d’une branche', it: 'Attacco di un ramo', en: 'Base of a branch', es: 'Arranque de una rama' },
    st_ast_s: {
      de: 'Viele Äste beginnen tief im Stamm, am Mark. Solange der Ast lebt, legt sich jedes Jahr neues Holz um Stamm und Ast: So wächst er fest ein.',
      fr: 'Beaucoup de branches naissent au cœur du tronc, contre la moelle. Tant que la branche vit, du bois neuf entoure chaque année tronc et branche : elle s’ancre solidement.',
      it: 'Molti rami nascono nel cuore del tronco, accanto al midollo. Finché il ramo vive, ogni anno nuovo legno avvolge tronco e ramo, che così resta ben ancorato.',
      en: 'Many branches begin deep inside the trunk, at the pith. As long as a branch lives, new wood is laid around trunk and branch every year, anchoring the branch firmly.',
      es: 'Muchas ramas nacen en el corazón del tronco, junto a la médula. Mientras la rama vive, cada año madera nueva envuelve tronco y rama, que así queda bien anclada.'
    },
    st_ast_m: {
      de: 'Darum biegen sich die Jahrringe des Stamms um den Ast herum. Im gesägten Brett bleibt die Stelle als Ast sichtbar.',
      fr: 'C’est pourquoi les cernes du tronc s’incurvent autour de la branche. Dans une planche sciée, cet endroit reste visible : c’est un nœud.',
      it: 'Per questo gli anelli del tronco si piegano intorno al ramo. Nell’asse segata il punto resta visibile come nodo.',
      en: 'That is why the rings of the trunk bend around the branch. In a sawn board, the spot remains visible as a knot.',
      es: 'Por eso los anillos del tronco se curvan alrededor de la rama. En una tabla serrada, ese lugar queda visible como un nudo.'
    },

    st_r_alter: { de: 'Alter', fr: 'Âge', it: 'Età', en: 'Age', es: 'Edad' },
    st_r_jahre: { de: '{1} Jahre', fr: '{1} ans', it: '{1} anni', en: '{1} years', es: '{1} años' },
    st_r_rinde: { de: 'Rinde', fr: 'Écorce', it: 'Corteccia', en: 'Bark', es: 'Corteza' },
    st_a_eiche: { de: 'Eiche', fr: 'Chêne', it: 'Quercia', en: 'Oak', es: 'Roble' },
    st_a_buche: { de: 'Rotbuche', fr: 'Hêtre', it: 'Faggio', en: 'Beech', es: 'Haya' },
    st_a_birke: { de: 'Hängebirke', fr: 'Bouleau verruqueux', it: 'Betulla pendula', en: 'Silver birch', es: 'Abedul péndulo' },
    st_a_platane: { de: 'Platane', fr: 'Platane', it: 'Platano', en: 'Plane tree', es: 'Plátano' },
    st_a_foehre: { de: 'Waldföhre', fr: 'Pin sylvestre', it: 'Pino silvestre', en: 'Scots pine', es: 'Pino silvestre' },
    st_a_kirsche: { de: 'Kirschbaum', fr: 'Cerisier', it: 'Ciliegio', en: 'Cherry', es: 'Cerezo' },
    st_sag_jung: {
      de: 'Junge Stämme haben noch kein Kernholz. Bei vielen Arten entsteht es erst mit den Jahren.',
      fr: 'Un jeune tronc n’a pas encore de bois de cœur. Chez beaucoup d’espèces, il se forme avec les années.',
      it: 'Un tronco giovane non ha ancora durame. In molte specie si forma con gli anni.',
      en: 'Young trunks have no heartwood yet. In many species it forms over the years.',
      es: 'Un tronco joven aún no tiene duramen. En muchas especies se forma con los años.'
    },
    st_sag_eiche: {
      de: 'Eiche: dicke, graubraune Borke mit tiefen Längsrissen.', fr: 'Chêne : écorce épaisse, gris-brun, à profondes crevasses verticales.',
      it: 'Quercia: corteccia spessa, grigio-bruna, con profonde fessure verticali.', en: 'Oak: thick, grey-brown bark with deep vertical furrows.', es: 'Roble: corteza gruesa, pardo grisácea, con profundas grietas verticales.'
    },
    st_sag_buche: {
      de: 'Rotbuche: dünne, silbergraue Rinde, die bis ins hohe Alter glatt bleibt.', fr: 'Hêtre : écorce mince, gris argenté, qui reste lisse jusqu’à un âge avancé.',
      it: 'Faggio: corteccia sottile, grigio argento, che resta liscia fino a tarda età.', en: 'Beech: thin, silver-grey bark that stays smooth into old age.', es: 'Haya: corteza fina, gris plateada, que sigue lisa hasta una edad avanzada.'
    },
    st_sag_birke: {
      de: 'Hängebirke: weiss durch den Stoff Betulin, mit dunklen Querbändern. An dicken Stämmen reisst die Rinde dunkel auf.', fr: 'Bouleau verruqueux : blanc grâce à la bétuline, avec des bandes sombres horizontales. Sur les gros troncs, l’écorce se fend et noircit.',
      it: 'Betulla pendula: bianca grazie alla betulina, con strisce scure orizzontali. Sui tronchi grossi la corteccia si fende e diventa scura.', en: 'Silver birch: white because of the substance betulin, with dark horizontal bands. On thick trunks the bark cracks and darkens.',
      es: 'Abedul péndulo: blanco por la betulina, con bandas oscuras horizontales. En los troncos gruesos la corteza se agrieta y oscurece.'
    },
    st_sag_platane: {
      de: 'Platane: Die Borke blättert in Platten ab, darunter kommt hellere Rinde zum Vorschein.', fr: 'Platane : l’écorce se détache en plaques et laisse voir une écorce plus claire.',
      it: 'Platano: la corteccia si stacca a placche e sotto appare corteccia più chiara.', en: 'Plane tree: the bark flakes off in plates, revealing paler bark beneath.', es: 'Plátano: la corteza se desprende en placas y deja ver una corteza más clara.'
    },
    st_sag_foehre: {
      de: 'Waldföhre: unten dicke, rötlich graubraune Platten. Weiter oben am Stamm ist die Rinde dünn und fuchsrot.', fr: 'Pin sylvestre : en bas, d’épaisses plaques gris-brun rougeâtre. Plus haut, l’écorce est mince et rousse.',
      it: 'Pino silvestre: in basso spesse placche grigio-brune rossastre. Più in alto la corteccia è sottile e fulva.', en: 'Scots pine: thick, reddish grey-brown plates below. Higher up the trunk, the bark is thin and fox-red.', es: 'Pino silvestre: abajo, placas gruesas de color pardo grisáceo rojizo. Más arriba, la corteza es fina y rojiza.'
    },
    st_sag_kirsche: {
      de: 'Kirschbaum: lange glatt und glänzend rotbraun, mit waagrechten Bändern aus Korkporen. Im Alter löst sich die Rinde in Querstreifen und wird rissig.', fr: 'Cerisier : écorce longtemps lisse, brun-rouge et brillante, à bandes horizontales de lenticelles. Avec l’âge, elle se détache en lanières horizontales et se fend.',
      it: 'Ciliegio: corteccia a lungo liscia, lucida e bruno-rossa, con fasce orizzontali di lenticelle. Con l’età si stacca in strisce orizzontali e si fessura.', en: 'Cherry: the bark stays smooth and glossy red-brown for a long time, with horizontal bands of lenticels. With age it cracks and peels off in horizontal strips.', es: 'Cerezo: corteza lisa y brillante durante mucho tiempo, pardo rojiza, con bandas horizontales de lenticelas. Con la edad se desprende en tiras horizontales y se agrieta.'
    },

    st_q1: { de: 'Lehrbuch: Strasburger, Lehrbuch der Pflanzenwissenschaften', fr: 'Manuel : Strasburger, Lehrbuch der Pflanzenwissenschaften', it: 'Manuale: Strasburger, Lehrbuch der Pflanzenwissenschaften', en: 'Textbook: Strasburger, Lehrbuch der Pflanzenwissenschaften', es: 'Manual: Strasburger, Lehrbuch der Pflanzenwissenschaften' },
    st_q2: { de: 'Lehrbuch: Raven, Evert, Eichhorn, Biology of Plants', fr: 'Manuel : Raven, Evert, Eichhorn, Biology of Plants', it: 'Manuale: Raven, Evert, Eichhorn, Biology of Plants', en: 'Textbook: Raven, Evert, Eichhorn, Biology of Plants', es: 'Manual: Raven, Evert, Eichhorn, Biology of Plants' },
    st_q3: { de: 'Baumarten: WSL (wsl.ch/gehoelze) und LWF Bayern (lwf.bayern.de)', fr: 'Espèces : WSL (wsl.ch/gehoelze) et LWF Bavière (lwf.bayern.de)', it: 'Specie: WSL (wsl.ch/gehoelze) e LWF Baviera (lwf.bayern.de)', en: 'Tree species: WSL (wsl.ch/gehoelze) and LWF Bavaria (lwf.bayern.de)', es: 'Especies: WSL (wsl.ch/gehoelze) y LWF Baviera (lwf.bayern.de)' }
  });
})();
