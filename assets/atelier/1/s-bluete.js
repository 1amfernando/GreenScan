/* GreenScan · Atelier · Szene „Die Blüte" (bluete)
 *
 * Eine Kirschbluete, von der Knospe bis zur Befruchtung. Hier lernt man die Teile einer zwittrigen Bluete und was nach dem Besuch einer Biene geschieht.
 *
 *   1. Kron- und Kelchblaetter sind flache Netze, die gebogen werden: laengs entlang einer Kurve (`aKron`), quer zu einer Schale (`kKron`).
 *      In der Knospe liegen alle auf derselben Kugel, darum passen sie ineinander. Der Regler „Aufbluehen“ biegt sie auf (`biege`).
 *   2. Der Laengsschnitt geht durch ein Kronblatt und zwischen den Kelchblaettern hindurch: eine Ebene, die von vorn bis in die Mitte wandert (`S.ebene`).
 *      Die Schnittflaechen liegen immer schon in der Mitte und werden sichtbar, sobald die vordere Haelfte weg ist.
 *   3. „Bestaeubung“ ist ein Weg von 0 bis 1: Korn landet, Schlauch waechst durch den Griffel, erreicht die Samenanlage, Befruchtung (`WEG`).
 *   4. `lage` ist die EINE Stelle, an der die Regler wirken; `bild` fuehrt weich nach. Mit Schnitt und Bestaeubung faehrt die Kamera mit (`fahre`).
 *
 * Fachlich: ein Fruchtblatt mit zwei Samenanlagen, frei im Bluetenbecher. Der Nektar kommt von der Innenwand des Bechers zwischen Staubfaeden und
 * Fruchtknoten. Der Pollenschlauch tritt oben durch die Mikropyle ein; eine Spermazelle verschmilzt mit der Eizelle, die andere mit den Polkernen.
 */
(function () {
  'use strict';
  var A = window.GSAtelier;
  if (!A) return;

  /* ================================================================ Reine Rechnung, ohne THREE */
  function weich(a, b, x) { x = (x - a) / (b - a); x = x < 0 ? 0 : x > 1 ? 1 : x; return x * x * (3 - 2 * x); }
  function misch(a, b, k) { return a + (b - a) * k; }

  /** Kronblatt in der Ebene: u −1…1 laeuft am Rand entlang (links unten, Spitze, rechts unten), v 0…1 vom Nagel zum Rand. Linien mit festem u sind die Wege der Adern. */
  function kronUmriss(u, v, o) {
    var f = u * 2.36, c = Math.cos(f), mx = 0.475 * Math.sin(f) * (1 + 0.05 * c), my = 0.56 + (c > 0 ? 0.44 : 0.4) * c - 0.026 * Math.exp(-f * f / 0.055), w = 1 - v;
    o[0] = w * w * u * 0.045 + 2 * v * w * u * 0.13 + v * v * mx; o[1] = 2 * v * w * (0.3 - 0.16 * u * u) + v * v * my;
    return o;
  }
  /** Kelchblatt: dreieckig-eifoermig, ganzrandig */
  function kelchUmriss(u, v, o) { var w = 0.27 * Math.pow(1 - Math.pow(v, 1.9), 0.58) * (0.92 + 0.2 * v); o[0] = u * w; o[1] = v; return o; }

  /** Adern eines Kronblatts als Graubild: sieben Staemme im Nagel gabeln sich zweimal. Hell = Gewebe, dunkel = Ader. */
  function adernBild(gr, zufall) {
    var c = document.createElement('canvas'), x, i, j, k, st = 7; c.width = c.height = gr; x = c.getContext('2d');
    x.fillStyle = '#e8e8e8'; x.fillRect(0, 0, gr, gr);
    for (i = 0; i < 1400; i++) { x.fillStyle = 'rgba(' + (zufall() < 0.5 ? '255,255,255' : '200,200,200') + ',0.09)'; x.fillRect(zufall() * gr, zufall() * gr, gr * (0.002 + zufall() * 0.006), gr * (0.006 + zufall() * 0.02)); }
    function breite(v) { return gr * 0.0072 / (0.09 + 1.1 * v + 1.1 * v * v); }
    var ZUEGE = [[3.6, 224], [2.5, 214], [1.6, 200], [0.9, 182]];               // von breit und hell nach schmal und dunkel: ein weicher Querschnitt
    x.lineCap = 'round'; x.globalCompositeOperation = 'darken';                 // uebereinander wird es nie dunkler als der dunkelste Zug
    function zug(u0, v0, u1, v1, kraft, ph) {                                  // Bogen von (u0,v0) nach (u1,v1)
      var n = 16, t, q, z, uu, vv, a, ton;
      for (z = 0; z < 4; z++) {
        a = null; ton = Math.round(232 - (232 - ZUEGE[z][1]) * kraft);
        for (q = 0; q <= n; q++) {
          t = q / n; vv = v0 + (v1 - v0) * t; uu = u0 + (u1 - u0) * weich(0, 0.6, t) + 0.006 * Math.sin(ph + vv * 17) * vv;
          if (a) { x.beginPath(); x.moveTo(a[0], a[1]); x.lineTo(uu * gr, (1 - vv) * gr); x.lineWidth = Math.max(0.8, breite(vv) * kraft * ZUEGE[z][0]); x.strokeStyle = 'rgb(' + ton + ',' + ton + ',' + ton + ')'; x.stroke(); }
          a = [uu * gr, (1 - vv) * gr];
        }
      }
    }
    for (i = 0; i < st; i++) {
      var u0 = (i + 0.5) / st, v1 = 0.2 + 0.13 * zufall(); zug(u0, 0, u0, v1, 1, i);
      for (j = 0; j < 2; j++) {
        var u1 = (i * 2 + j + 0.5) / (st * 2), v2 = 0.5 + 0.18 * zufall(); zug(u0, v1, u1, v2, 0.86, i + j * 2);
        for (k = 0; k < 2; k++) { var u2 = ((i * 2 + j) * 2 + k + 0.5) / (st * 4); zug(u1, v2, u2 + 0.006 * (zufall() - 0.5), 0.9 + 0.07 * zufall(), 0.7, i + j + k * 3); if (zufall() < 0.45) zug(misch(u1, u2, 0.6), v2 + 0.12, u2 + (k ? 0.018 : -0.018), v2 + 0.2 + 0.1 * zufall(), 0.45, k); }
      }
    }
    return c;
  }

  /* Umrisse im Laengsschnitt, [Abstand von der Achse, Hoehe]. Becherrand bei 0. */
  var BECHER_A = [[0.052, -0.56], [0.1, -0.505], [0.18, -0.415], [0.234, -0.29], [0.234, -0.17], [0.21, -0.06], [0.216, 0.0]];
  var BECHER_I = [[0.0001, -0.452], [0.06, -0.447], [0.135, -0.402], [0.196, -0.29], [0.198, -0.17], [0.176, -0.06], [0.188, 0.0]];
  var FRUCHT_A = [[0.0001, -0.465], [0.07, -0.452], [0.114, -0.385], [0.124, -0.3], [0.108, -0.21], [0.07, -0.135], [0.047, -0.06]];
  var FRUCHT_I = [[0.0001, -0.41], [0.046, -0.4], [0.076, -0.34], [0.08, -0.275], [0.064, -0.205], [0.03, -0.168], [0.0001, -0.16]];
  var GRIFFEL_R = 0.042, GRIFFEL_Y = 0.87;                                   // halbe Dicke, Hoehe des oberen Endes
  function griffelR(y) { return GRIFFEL_R * (1 - 0.2 * weich(-0.06, 0.6, y) + 0.22 * weich(0.7, 0.9, y)); }
  /** Der Griffel ist nicht ganz gerade: Versatz zur Seite in der Schnittebene */
  function griffelX(y) { return y < -0.06 ? 0 : 0.02 * Math.sin((y + 0.06) * 3.3) * weich(-0.06, 0.3, y); }

  A.szene({
    id: 'bluete', reihe: 'pflanze', breite: 0.04, eltern: 'baum', flaechen: ['faser', 'glatt', 'zellen'],
    titel: 'bu_titel', satz: 'bu_satz', mehr: 'bu_mehr', quellen: ['bu_q1', 'bu_q2', 'bu_q3'],

    baue: function (w) {
      var T = w.THREE, H = w.H, g = w.gruppe, q = w.q, st = q.stufe, i, j, k;
      function V(x, y, z) { return new T.Vector3(x, y, z); }
      function lin(f) { return new T.Color(f).convertSRGBToLinear(); }
      function fl(f) { return '#' + lin(f).getHexString(); }                       // dieselbe Umrechnung als Text, fuer die Helfer (sie nehmen Farben als linear)

      /* ---------- 1 · Aufbau: 1 Einheit ≈ 12 mm. Achse der Bluete = Y, Becherrand bei y = 0 ---------- */
      var bl = new T.Group(); g.add(bl);                                         // neigt sich um den Ansatz des Stiels
      var kern1 = new T.Group(); bl.add(kern1); kern1.position.y = 0.56; bl.position.set(0, -0.62, 0);      // dreht sich um die eigene Achse

      /* Zustand, den mehrere Materialien teilen */
      var S = { ebene: { value: 3 }, griffel: { value: 1 }, offen: { value: 1 }, rosa: { value: 0 }, zeit: { value: 0 } };
      /** Haengt die Schnittebene an ein Material. art: 'ganz' = Schnitt nach der Lage der Ecke · 'stempel' = dazu die Streckung des Griffels ·
          'blatt' = Netz aus fuenf Blaettern, die vorderen gehen ganz weg · 'stueck' = ganzes Stueck auf einmal (Staubblaetter: Lage des Ansatzes) ·
          'flaeche' = Schnittflaeche am Griffel, wird mit ihm gestreckt, aber nicht geschnitten */
      function schnitt(m, art, zusatz) {
        m.onBeforeCompile = function (sh) {
          sh.uniforms.gsSchnitt = S.ebene; sh.uniforms.gsGriffel = S.griffel; sh.uniforms.gsOffen = S.offen;
          sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 gsL;\nuniform float gsGriffel;\nuniform float gsOffen;\n' + (art === 'blatt' || art === 'stueck' ? 'attribute float aVorn;\n' : ''))
            .replace('#include <begin_vertex>', '#include <begin_vertex>\n' + (art === 'stempel' || art === 'flaeche' ? 'if ( transformed.y > -0.06 ) transformed.y = transformed.y < 0.84 ? ( transformed.y + 0.06 ) * gsGriffel - 0.06 : transformed.y - 0.84 + 0.9 * gsGriffel - 0.06;\n' : '') +
              'gsL = vec2( ' + (art === 'blatt' ? 'gsOffen > 0.5 ? max( position.z, aVorn ) : position.z' : art === 'stueck' ? 'aVorn' : art === 'flaeche' ? '- 9.0' : 'position.z') + ', position.y );');
          sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 gsL;\nuniform float gsSchnitt;')
            .replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\nif ( gsL.x > gsSchnitt && gsL.y > -0.56 ) discard;');
          if (zusatz) zusatz(sh);
        };
        m.customProgramCacheKey = function () { return 'gs-bluete-' + art + (zusatz ? '-' + zusatz.schl : ''); };
        return m;
      }
      /** Schatten eines geschnittenen Teils: dieselbe Ebene, sonst wirft die weggenommene Haelfte weiter Schatten */
      function schatten(mesh, art) { if (st === 2) { mesh.castShadow = true; mesh.customDepthMaterial = schnitt(new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking, side: T.DoubleSide }), art); } return mesh; }

      /* ---------- 2 · Kron- und Kelchblaetter: flach gespeichert, dann gebogen. Der Kelch steht auf Luecke zur Krone,
         ein wenig gedreht: so liegt im Laengsschnitt keines seiner Blaetter genau in der Schnittebene ---------- */
      var FUENFTEL = Math.PI * 0.4, D_KRONE = Math.PI / 2 + 0.09, D_KELCH = Math.PI * 0.7 + 0.24, RK = 0.196, LK = 1.06, NU = [18, 28, 44][st], NV = [14, 22, 32][st], KU = [4, 6, 8][st], KV = [6, 9, 14][st], o2 = [0, 0];
      /** Fuenf gleiche Netze hintereinander. Je Ecke gemerkt: flache Lage, kleine Falten. dreh = Richtung des ersten Blatts (0 = nach hinten) */
      function netz(nu, nv, umriss, laenge, dreh, falte) {
        var n = (nu + 1) * (nv + 1), ges = n * 5, N = { nu: nu, nv: nv, n: n, fx: new Float32Array(ges), fy: new Float32Array(ges), fz: new Float32Array(ges), p: new Float32Array(ges * 3), nor: new Float32Array(ges * 3), cs: [], sn: [], L: [] }, uv = new Float32Array(ges * 2), vo = new Float32Array(ges), idx = [], i, j, k, e, u, v, wi, L, br;
        for (i = 0; i < 5; i++) {
          wi = Math.PI + dreh + i * FUENFTEL + 0.045 * Math.sin(i * 7.3); N.cs.push(Math.cos(wi)); N.sn.push(Math.sin(wi)); L = laenge * (1 + 0.03 * Math.sin(i * 4.1 + 1)); br = 1 + 0.035 * Math.sin(i * 2.7); N.L.push(L);
          for (k = 0; k <= nv; k++) for (j = 0; j <= nu; j++) {
            e = i * n + k * (nu + 1) + j; u = j / nu * 2 - 1; v = k / nv; umriss(u, v, o2); vo[e] = N.cs[i] > 0.2 ? 0.03 : -9;
            N.fx[e] = o2[0] * L * br; N.fy[e] = o2[1] * L; uv[e * 2] = j / nu; uv[e * 2 + 1] = v;
            N.fz[e] = falte ? 0.05 * H.rausch(o2[0] * 3.1 + i * 9.1, o2[1] * 2.5, i * 3.7) * weich(0.1, 0.7, v) + 0.032 * H.rausch(u * 4.2 + i * 5.3, 1.7, i) * v * v * v : 0;
          }
          for (k = 0; k < nv; k++) for (j = 0; j < nu; j++) { e = i * n + k * (nu + 1) + j; idx.push(e, e + 1, e + nu + 2, e, e + nu + 2, e + nu + 1); }
        }
        var ge = new T.BufferGeometry(); N.pa = new T.BufferAttribute(N.p, 3); N.na = new T.BufferAttribute(N.nor, 3); N.pa.setUsage(T.DynamicDrawUsage); N.na.setUsage(T.DynamicDrawUsage);
        ge.setAttribute('position', N.pa); ge.setAttribute('normal', N.na); ge.setAttribute('uv', new T.BufferAttribute(uv, 2)); ge.setAttribute('aVorn', new T.BufferAttribute(vo, 1)); ge.setIndex(new T.BufferAttribute(new Uint16Array(idx), 1)); N.geo = ge; return N;
      }
      var KT = 44, tr = new Float32Array(KT + 2), th = new Float32Array(KT + 2), tc = new Float32Array(KT + 2), ts = new Float32Array(KT + 2), tk = new Float32Array(KT + 2);
      /** Biegt Blatt i: alpha(y) = Winkel gegen die Achse, kappa(y) = Querkruemmung, lagen = Abstand nach aussen, dreh = Schraegstellung (ein Rand oben, einer unten) */
      function biege(N, i, r0, h0, alpha, kappa, lagen, dreh, falten, mass) {
        var L = N.L[i] * 1.03 * mass, ds = L / KT, r = r0, h = h0, m, a, e, e0 = i * N.n, x, y, f, z, C, Sn, K, R1, H1, kx, tx, nn, cs = N.cs[i], sn = N.sn[i], p = N.p, rad, W = N.nu + 1;
        for (m = 0; m <= KT + 1; m++) { a = alpha(m / KT); tr[m] = r; th[m] = h; ts[m] = Math.sin(a); tc[m] = Math.cos(a); tk[m] = kappa(m / KT); r += ts[m] * ds; h += tc[m] * ds; }
        for (e = e0; e < e0 + N.n; e++) {
          x = N.fx[e] * mass; y = N.fy[e] * mass; f = y / ds; m = f | 0; if (m > KT) m = KT; f -= m;
          C = tc[m] + (tc[m + 1] - tc[m]) * f; Sn = ts[m] + (ts[m + 1] - ts[m]) * f; K = tk[m] + (tk[m + 1] - tk[m]) * f; R1 = tr[m] + (tr[m + 1] - tr[m]) * f; H1 = th[m] + (th[m + 1] - th[m]) * f;
          kx = K * x; if (kx > -1e-3 && kx < 1e-3) { tx = x; nn = 0.5 * kx * x; } else { tx = Math.sin(kx) / K; nn = (1 - Math.cos(kx)) / K; }
          nn += N.fz[e] * falten - lagen * (y < 0.3 ? y / 0.3 : 1) + dreh * x;                               // nn = zur Innenseite (oben)
          rad = R1 - C * nn; z = H1 + Sn * nn;                                      // Abstand von der Achse, Hoehe
          p[e * 3] = sn * rad + cs * tx; p[e * 3 + 1] = z; p[e * 3 + 2] = cs * rad - sn * tx;
        }
        /* Normalen aus den Nachbarn, zur Innenseite */
        var Q = N.nor, jj, kk, l, o, u, d, ax, ay, az, bx, by, bz, nx, ny, nz, le;
        for (kk = 0; kk <= N.nv; kk++) for (jj = 0; jj < W; jj++) {
          e = e0 + kk * W + jj; l = (jj ? e - 1 : e) * 3; o = (jj < N.nu ? e + 1 : e) * 3; u = (kk ? e - W : e) * 3; d = (kk < N.nv ? e + W : e) * 3;
          ax = p[o] - p[l]; ay = p[o + 1] - p[l + 1]; az = p[o + 2] - p[l + 2]; bx = p[d] - p[u]; by = p[d + 1] - p[u + 1]; bz = p[d + 2] - p[u + 2];
          nx = ay * bz - az * by; ny = az * bx - ax * bz; nz = ax * by - ay * bx; le = Math.sqrt(nx * nx + ny * ny + nz * nz); e *= 3;
          if (le < 1e-9) { Q[e] = Q[u]; Q[e + 1] = Q[u + 1]; Q[e + 2] = Q[u + 2]; continue; }      // Spitze: die Reihe ist ein Punkt, Normale der Reihe davor
          Q[e] = nx / le; Q[e + 1] = ny / le; Q[e + 2] = nz / le;
        }
      }
      var kron = netz(NU, NV, kronUmriss, LK, D_KRONE, true), kelch = netz(KU, KV, kelchUmriss, 0.44, D_KELCH, false), LAGE = [0, 3, 1, 4, 2];
      /* Hilfswerte fuer Biegung und Querkruemmung, damit je Bild keine neuen Funktionen entstehen */
      var B = { R: 0.37, a0: 0, e: 0, v: 0, m: 1 };
      function aKron(t) { var e = weich(0, 1, B.e * 1.45 - 0.45 * t), zu = B.a0 - t * LK * B.m / B.R, offen = 0.5 + 0.93 * weich(0, 0.27, t) - 0.26 * weich(0.6, 1.05, t) + B.v; return zu + (offen - zu) * e; }
      function kKron(t) { var e = weich(0, 1, B.e * 1.3 - 0.3 * t); return (1 - e) / B.R + e * (0.86 - 0.3 * t); }
      function aKelch(t) { var zu = B.a0 - t * 0.47 / (B.R + 0.03), offen = 1.75 + 1.0 * weich(0, 0.6, t); return zu + (offen - zu) * B.e; }
      function kKelch() { return (1 - B.e) / (B.R + 0.03) + B.e * 1.5; }
      function blaetterBiegen(auf, N1, N2) {
        var i, gr = weich(0, 0.35, auf);
        B.m = 0.8 + 0.2 * gr; B.R = 0.3 + 0.07 * gr;
        for (i = 0; i < 5; i++) {
          B.a0 = Math.PI / 2 - Math.asin(RK / B.R); B.e = weich(0.07 + 0.035 * LAGE[i], 0.8 + 0.045 * LAGE[i], auf); B.v = 0.05 * Math.sin(i * 5.1 + 0.6);
          biege(N1, i, RK, 0.0, aKron, kKron, -0.013 * LAGE[i] * (1 - B.e), 0.05 * B.e, 0.25 + 0.75 * B.e, B.m);
          B.a0 = Math.PI / 2 - Math.asin(0.212 / (B.R + 0.03)); B.e = weich(0.05 + 0.03 * i, 0.62 + 0.03 * i, auf);
          biege(N2, i, 0.212, -0.012, aKelch, kKelch, 0.004, 0, 0, 1);
        }
        N1.pa.needsUpdate = N1.na.needsUpdate = N2.pa.needsUpdate = N2.na.needsUpdate = true;
      }

      /* Material der Kronblaetter: weiss, duenn, im Gegenlicht leuchtend; Adern als feine, dichtere Linien */
      var adernTex = new T.CanvasTexture(adernBild([256, 512, 1024][st], H.zufall(19))); adernTex.anisotropy = 4;
      function kronZusatz(sh) {
        sh.uniforms.gsRosa = S.rosa; sh.uniforms.gsZeit = S.zeit;
        sh.vertexShader = sh.vertexShader.replace('uniform float gsGriffel;', 'uniform float gsGriffel;\nuniform float gsZeit;')
          .replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed += objectNormal * 0.011 * uv.y * uv.y * sin( gsZeit * 1.25 + position.x * 2.6 + position.z * 1.9 );');      // leises Zittern im Wind
        sh.fragmentShader = sh.fragmentShader.replace('uniform float gsSchnitt;', 'uniform float gsSchnitt;\nuniform float gsRosa;\nvec3 gsDurch;')
          .replace('#include <map_fragment>',
            'float gsA = clamp( ( 0.91 - texture2D( map, vUv ).r ) * 4.6, 0.0, 1.0 );\n' +
            'float gsRd = smoothstep( 0.55, 1.0, vUv.y ), gsNagel = 1.0 - smoothstep( 0.0, 0.36, vUv.y );\n' +
            'vec3 gsC = mix( vec3( 0.80, 0.775, 0.77 ), vec3( 0.62, 0.64, 0.34 ), gsNagel * 0.6 );\n' +
            'gsC = mix( gsC, vec3( 0.82, 0.42, 0.50 ), gsRosa * ( 0.12 + 0.5 * gsRd ) * ( gl_FrontFacing ? 0.5 : 1.0 ) );\n' +
            'gsC *= ( 1.0 - 0.2 * gsA * ( 0.55 + 0.45 * gsRd ) ) * mix( 0.74, 1.0, smoothstep( 0.02, 0.4, vUv.y ) );\n' +
            'gsC = mix( gsC, vec3( 0.95, 0.90, 0.72 ), step( gsSchnitt - 0.014, gsL.x ) * step( gsSchnitt, 1.0 ) * 0.8 );\n' +
            'gsDurch = gsC * vec3( 1.0, 0.93, 0.86 ) * ( 0.74 - 0.34 * gsA ) * ( 1.0 - 0.45 * gsNagel );\n' +
            'diffuseColor.rgb = gsC;');
        if (st === 0) sh.fragmentShader = sh.fragmentShader.replace('#include <aomap_fragment>', 'reflectedLight.directDiffuse += ( gl_FrontFacing ? vLightBack : vLightFront ) * gsDurch * RECIPROCAL_PI;\n#include <aomap_fragment>');
        else sh.fragmentShader = sh.fragmentShader
          .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n{\n' +
            'vec3 gsPx = dFdx( - vViewPosition ), gsPy = dFdy( - vViewPosition ), gsR1 = cross( gsPy, normal ), gsR2 = cross( normal, gsPx ); float gsD = dot( gsPx, gsR1 );\n' +
            'vec2 gsH = vec2( texture2D( map, vUv + dFdx( vUv ) ).r, texture2D( map, vUv + dFdy( vUv ) ).r ) - texture2D( map, vUv ).r; gsH *= 0.012 * ( gl_FrontFacing ? 1.0 : - 1.0 );\n' +
            'normal = normalize( abs( gsD ) * normal - sign( gsD ) * ( gsH.x * gsR1 + gsH.y * gsR2 ) );\n}')
          .replace('#include <lights_fragment_end>',
            '#include <lights_fragment_end>\n#if NUM_DIR_LIGHTS > 0\n#pragma unroll_loop_start\nfor ( int i = 0; i < NUM_DIR_LIGHTS; i ++ ) {\n' +
            'reflectedLight.directDiffuse += saturate( dot( - normal, directionalLights[ i ].direction ) ) * directionalLights[ i ].color * gsDurch;\n}\n#pragma unroll_loop_end\n#endif\nreflectedLight.indirectDiffuse += gsDurch * vec3( 0.25, 0.245, 0.275 );');
      }
      kronZusatz.schl = 'kron';
      /* Die Farbe rechnet der Zusatz; `ton` ist nur die Farbe, in der das Blatt aufleuchtet, wenn jemand es waehlt */
      function blattStoff(tex, rau, ton) { var m = st === 0 ? new T.MeshLambertMaterial({ color: ton, side: T.DoubleSide, map: tex }) : new T.MeshStandardMaterial({ color: ton, side: T.DoubleSide, map: tex, roughness: rau, metalness: 0 }); if (st) m.envMapIntensity = 0.75; return m; }
      function kelchZusatz(sh) {
        sh.fragmentShader = sh.fragmentShader.replace('#include <map_fragment>',
          'float gsF = texture2D( map, vec2( ( vUv.x - 0.5 ) * 0.35 * ( 1.0 - 0.7 * vUv.y ), vUv.y * 0.25 ) ).g, gsM = 1.0 - smoothstep( 0.0, 0.05, abs( vUv.x - 0.5 ) );\n' +
          'vec3 gsC = mix( vec3( 0.13, 0.25, 0.035 ), vec3( 0.24, 0.075, 0.03 ), smoothstep( 0.3, 1.0, vUv.y ) * 0.85 + ( gl_FrontFacing ? 0.0 : 0.16 ) );\n' +
          'gsC *= ( 0.7 + 0.4 * gsF ) * ( 1.0 + 0.2 * gsM );\n' +
          'diffuseColor.rgb = mix( gsC, vec3( 0.50, 0.60, 0.24 ), step( gsSchnitt - 0.014, gsL.x ) * step( gsSchnitt, 1.0 ) * 0.8 );');
      }
      kelchZusatz.schl = 'kelch';
      var kronM = schatten(new T.Mesh(kron.geo, schnitt(blattStoff(adernTex, 0.55, 0x7d6f70), 'blatt', kronZusatz)), 'blatt'); kronM.receiveShadow = st === 2; kronM.frustumCulled = false; kern1.add(kronM);
      var kelchM = schatten(new T.Mesh(kelch.geo, schnitt(blattStoff(H.textur('faser'), 0.88, 0x3c5a14), 'blatt', kelchZusatz)), 'blatt'); kelchM.frustumCulled = false; kern1.add(kelchM);

      /* ---------- 3 · Becher, Stiel, Stempel ---------- */
      function spline(P, n) { return new T.SplineCurve(P.map(function (p) { return new T.Vector2(p[0], p[1]); })).getPoints(n).map(function (p) { return [Math.max(0, p.x), p.y]; }); }
      var nP = [18, 28, 40][st], bA = spline(BECHER_A, nP), bI = spline(BECHER_I, nP), fA = spline(FRUCHT_A, nP), fI = spline(FRUCHT_I, nP), rund = [24, 36, 56][st];
      function drehe(P, seg) { return H.drehform(P, { seg: seg, glatt: 0 }); }
      /** Alles, was dem Griffel folgt: seitlicher Versatz in der Schnittebene */
      function neigeGriffel(geo) { var p = geo.attributes.position, i; for (i = 0; i < p.count; i++) p.setX(i, p.getX(i) + griffelX(p.getY(i))); p.needsUpdate = true; return geo; }
      var cc = new T.Color(), cd = new T.Color();
      /** Gibt dem Material seine Grundfarbe (in ihr leuchtet es auf, wenn jemand das Teil waehlt); die Eckenfarben tragen nur noch den Unterschied dazu */
      function grundton(mesh, f) { var a = mesh.geometry.attributes.color, i; cd.copy(lin(f)); for (i = 0; i < a.count; i++) a.setXYZ(i, a.getX(i) / cd.r, a.getY(i) / cd.g, a.getZ(i) / cd.b); mesh.material.color.copy(cd); return mesh; }
      function mischF(c, a, b, k) { return c.copy(a).lerp(b, H.klemm(k, 0, 1)); }
      var F = { gruen: lin('#7f9b3c'), gruenH: lin('#a9bf62'), rot: lin('#8a4a32'), nektar: lin('#cf9a38'), nektarH: lin('#e6c266'), frucht: lin('#9dbd5c'), griffel: lin('#c3d28a'), narbe: lin('#d9cf74') };

      /* Becher: aussen gruen mit roetlichem Anflug, ueber den Rand nach innen, dort die gelbe Schicht, die den Nektar abgibt */
      var becherProfil = bA.concat([[0.212, 0.012], [0.198, 0.013]]).concat(bI.slice().reverse());
      var becherGeo = H.faerbe(drehe(becherProfil, rund), function (x, y, z, c) {
        var n = H.wolke(x * 9, y * 9, z * 9, 2);
        if (y > -0.46 && Math.sqrt(x * x + z * z) < innenR(y) + 0.012) mischF(c, F.nektar, F.nektarH, n * 1.3 - 0.1); else { mischF(c, F.gruen, F.gruenH, n); c.lerp(F.rot, 0.5 * weich(0.25, 0.95, H.wolke(x * 4 + 3, y * 3, z * 4, 2) + 0.4 * weich(-0.35, 0, y))); }
      });
      function rVon(P, y) { var i; for (i = 1; i < P.length; i++) if (P[i][1] >= y) return misch(P[i - 1][0], P[i][0], H.klemm((y - P[i - 1][1]) / Math.max(1e-6, P[i][1] - P[i - 1][1]), 0, 1)); return P[P.length - 1][0]; }
      function innenR(y) { var i; for (i = 1; i < bI.length; i++) if (bI[i][1] >= y) return bI[i][0]; return 0.19; }
      var gruenMat = schnitt(H.haut({ art: 'glatt', ecken: true, doppelt: true, rau: 0.52, relief: 0.002, mass: [3, 2] }), 'ganz');
      var becherM = schatten(new T.Mesh(becherGeo, gruenMat), 'ganz'); becherM.receiveShadow = st === 2; kern1.add(becherM);
      /* Stiel: lang und duenn. Kirschblueten stehen in einer Dolde, darum kommen alle Stiele aus demselben Punkt (`WURZEL`, unterhalb des Bildes).
         Neigt sich die Bluete, biegt er sich mit: Bogen von WURZEL bis zum Becher, dessen oberes Ende immer in der Achse der Bluete liegt */
      var WURZEL = V(-0.42, -5.4, -1.05), sL = [20, 34, 54][st], sR = [7, 10, 14][st], sPos = new Float32Array((sL + 1) * (sR + 1) * 3), sNor = new Float32Array(sPos.length), sUv = [], sIx = [], sFar = [];
      for (i = 0; i <= sL; i++) for (j = 0; j <= sR; j++) {
        sUv.push(j / sR, i / sL); mischF(cc, F.gruen, F.gruenH, H.wolke(Math.cos(j / sR * 6.2832), i / sL * 14, Math.sin(j / sR * 6.2832), 2)); cc.lerp(F.rot, 0.32 * weich(-0.8, 0.6, H.rausch(j / sR * 2, i / sL * 5, 4))); sFar.push(cc.r, cc.g, cc.b);
        if (i < sL && j < sR) { k = i * (sR + 1) + j; sIx.push(k, k + 1, k + sR + 1, k + sR + 1, k + 1, k + sR + 2); }
      }
      var stielGeo = new T.BufferGeometry(), sPA = new T.BufferAttribute(sPos, 3), sNA = new T.BufferAttribute(sNor, 3); sPA.setUsage(T.DynamicDrawUsage); sNA.setUsage(T.DynamicDrawUsage);
      stielGeo.setAttribute('position', sPA); stielGeo.setAttribute('normal', sNA); stielGeo.setAttribute('uv', new T.Float32BufferAttribute(sUv, 2)); stielGeo.setAttribute('color', new T.Float32BufferAttribute(sFar, 3)); stielGeo.setIndex(sIx);
      var stielM = new T.Mesh(stielGeo, H.haut({ art: 'faser', ecken: true, rau: 0.72, relief: 0.004, mass: [1, 8] })); stielM.frustumCulled = false; if (st === 2) stielM.castShadow = true; g.add(stielM);
      function stielBiegen(neig) {
        var q0 = WURZEL, q3 = bl.position, ay = Math.cos(neig), az = Math.sin(neig), x1 = q0.x * 0.75, y1 = misch(q0.y, q3.y, 0.45), z1 = q0.z * 0.92, x2 = 0, y2 = q3.y - 0.95 * ay, z2 = q3.z - 0.95 * az, i, j, n = 0, u, a, b, c, d, x, y, z, tx, ty, tz, le, nx, ny, nz, bx, by, bz, r, co, si, ox, oy, oz;
        for (i = 0; i <= sL; i++) {
          u = i / sL; a = (1 - u) * (1 - u) * (1 - u); b = 3 * u * (1 - u) * (1 - u); c = 3 * u * u * (1 - u); d = u * u * u;
          x = a * q0.x + b * x1 + c * x2 + d * q3.x; y = a * q0.y + b * y1 + c * y2 + d * q3.y; z = a * q0.z + b * z1 + c * z2 + d * q3.z;
          a = 3 * (1 - u) * (1 - u); b = 6 * u * (1 - u); c = 3 * u * u; tx = a * (x1 - q0.x) + b * (x2 - x1) + c * (q3.x - x2); ty = a * (y1 - q0.y) + b * (y2 - y1) + c * (q3.y - y2); tz = a * (z1 - q0.z) + b * (z2 - z1) + c * (q3.z - z2); le = Math.sqrt(tx * tx + ty * ty + tz * tz); tx /= le; ty /= le; tz /= le;
          nx = 0; ny = -tz; nz = ty; le = Math.sqrt(ny * ny + nz * nz) || 1; ny /= le; nz /= le;       // quer zu x: der Stiel laeuft nie entlang x
          bx = ty * nz - tz * ny; by = tz * nx - tx * nz; bz = tx * ny - ty * nx; r = 0.041 + 0.012 * weich(0.84, 1, u);
          for (j = 0; j <= sR; j++) { co = Math.cos(j / sR * 6.2831853); si = Math.sin(j / sR * 6.2831853); ox = nx * co + bx * si; oy = ny * co + by * si; oz = nz * co + bz * si; sPos[n] = x + ox * r; sPos[n + 1] = y + oy * r; sPos[n + 2] = z + oz * r; sNor[n] = ox; sNor[n + 1] = oy; sNor[n + 2] = oz; n += 3; }
        }
        sPA.needsUpdate = sNA.needsUpdate = true;
      }

      /* Stempel: Fruchtknoten, Griffel und Narbe sind drei Stuecke mit eigenem Material (jedes laesst sich hervorheben) */
      function stoffEcken(rau, relief) { return schnitt(H.haut({ art: 'glatt', ecken: true, doppelt: true, rau: rau, relief: relief, mass: 2 }), 'stempel'); }
      var fruchtM = schatten(new T.Mesh(H.faerbe(drehe(fA, rund), function (x, y, z, c) { mischF(c, F.frucht, F.griffel, weich(-0.25, -0.02, y) * 0.8 + 0.25 * H.wolke(x * 14, y * 14, z * 14, 2)); }), stoffEcken(0.42, 0.004)), 'stempel');
      var griffelP = []; for (i = 0; i <= 22; i++) griffelP.push([griffelR(-0.06 + (GRIFFEL_Y + 0.06) * i / 22), -0.06 + (GRIFFEL_Y + 0.06) * i / 22]); griffelP[0][0] = 0.047;
      var griffelM = schatten(new T.Mesh(H.faerbe(neigeGriffel(drehe(griffelP, [10, 16, 24][st])), function (x, y, z, c) { mischF(c, F.griffel, F.narbe, 0.35 * weich(0.5, 0.9, y) + 0.2 * H.wolke(x * 20, y * 9, z * 20, 2)); }), stoffEcken(0.45, 0.003)), 'stempel');
      /* Narbe: flacher, zweilappiger Kopf mit Papillen, an denen der Pollen haftet */
      function narbeR(ph) { return 0.082 * (1 + 0.16 * Math.cos(2 * ph)); }                 // laenglich in der Schnittebene
      function narbeH(r, ph) { var k = r / narbeR(ph); return 0.9 + 0.042 * Math.sqrt(Math.max(0, 1 - k * k)) - 0.02 * Math.exp(-Math.pow(Math.cos(ph) * r / 0.018, 2)) * (1 - k * k); }   // Furche zwischen den Lappen
      var nK = new T.SphereGeometry(1, [14, 22, 34][st], [10, 16, 24][st]), np = nK.attributes.position;
      for (i = 0; i < np.count; i++) { var nx = np.getX(i), ny = np.getY(i), nz = np.getZ(i), nr = Math.sqrt(nx * nx + nz * nz), nph = Math.atan2(nz, nx), nR = narbeR(nph) * nr; np.setXYZ(i, Math.cos(nph) * nR, ny > 0 ? narbeH(nR, nph) : 0.9 + ny * 0.05, Math.sin(nph) * nR); }
      nK.computeVertexNormals();
      var narbeTeile = [H.faerbe(nK, function (x, y, z, c) { mischF(c, F.narbe, F.griffel, weich(0.9, 0.86, y)); })], nz1 = H.zufall(41), nPap = [70, 140, 210][st], pap;
      for (i = 0; i < nPap; i++) {
        var pr = Math.sqrt((i + 0.5) / nPap) * 0.97, pa = i * 2.39996 + nz1() * 0.4, pR = narbeR(pa) * pr, ps = 0.0036 + nz1() * 0.0026;
        pap = H.lege(new T.SphereGeometry(1, [4, 5, 7][st], [3, 4, 5][st]), 0, 0, 0, ps, ps * (1.6 + 1.2 * nz1()), ps, nz1() * 0.5, 0, nz1() * 0.5); H.lege(pap, Math.cos(pa) * pR, narbeH(pR, pa) + ps * 0.4, Math.sin(pa) * pR); mischF(cc, lin('#e6dd8e'), lin('#c9c25f'), nz1()); narbeTeile.push(H.faerbe(pap, function (x, y, z, c) { c.copy(cc); }));
      }
      var narbeM = schatten(new T.Mesh(neigeGriffel(H.zusammen(narbeTeile)), stoffEcken(0.3, 0)), 'stempel');
      grundton(fruchtM, '#8fae55'); grundton(griffelM, '#a9bb6a'); grundton(narbeM, '#c2b95c'); kern1.add(fruchtM, griffelM, narbeM);

      /* ---------- 4 · Staubblaetter: rund dreissig, in der Knospe eingekruemmt ---------- */
      var NS = 30, SL = [7, 10, 14][st], SR = [5, 6, 8][st], fz1 = H.zufall(23), STAUB = [], WAND = (SR + 1) * (SL + 1);
      var fPos = new Float32Array(NS * WAND * 3), fNor = new Float32Array(NS * WAND * 3), fVorn = new Float32Array(NS * WAND), fUv = new Float32Array(NS * WAND * 2), fIdx = [];
      for (i = 0; i < NS; i++) {
        var wirtel = i % 3, phi = (i + 0.5) / NS * Math.PI * 2 + (fz1() - 0.5) * 0.12, nei = [0.66, 0.4, 0.17][wirtel] + (fz1() - 0.5) * 0.17, lg = [0.58, 0.7, 0.8][wirtel] + (fz1() - 0.5) * 0.13, s1 = Math.sin(phi), c1 = Math.cos(phi), y0 = -0.012, r0 = 0.2045 - wirtel * 0.0015;      // der Ansatz steckt im Becherrand
        var B0 = { s: s1, c: c1, seite: (fz1() - 0.5) * 0.09, warte: fz1(), roll: fz1() * 6.28, kipp: (fz1() - 0.5) * 0.9, gr: 0.92 + fz1() * 0.16, bz: c1 * r0 > 0.012 ? c1 * r0 : -1,
          auf: [r0, y0, r0 - 0.008 + lg * Math.sin(nei) * 0.3, y0 + 0.016 + lg * 0.62, r0 - 0.008 + lg * Math.sin(nei), y0 + 0.016 + lg * Math.cos(nei)],
          zu: [r0, y0, 0.215, 0.11 + 0.05 * wirtel, 0.165 - 0.035 * wirtel, 0.14 + 0.085 * wirtel + fz1() * 0.03], spitze: V(0, 0, 0), tang: V(0, 1, 0) };
        STAUB.push(B0);
        for (k = 0; k <= SL; k++) for (j = 0; j <= SR; j++) { var fe = i * WAND + k * (SR + 1) + j; fVorn[fe] = B0.bz; fUv[fe * 2] = j / SR; fUv[fe * 2 + 1] = k / SL; }
        for (k = 0; k < SL; k++) for (j = 0; j < SR; j++) { var f0 = i * WAND + k * (SR + 1) + j; fIdx.push(f0, f0 + 1, f0 + SR + 1, f0 + SR + 1, f0 + 1, f0 + SR + 2); }
      }
      var fadenGeo = new T.BufferGeometry(), fPA = new T.BufferAttribute(fPos, 3), fNA = new T.BufferAttribute(fNor, 3); fPA.setUsage(T.DynamicDrawUsage); fNA.setUsage(T.DynamicDrawUsage);
      fadenGeo.setAttribute('position', fPA); fadenGeo.setAttribute('normal', fNA); fadenGeo.setAttribute('aVorn', new T.BufferAttribute(fVorn, 1)); fadenGeo.setAttribute('uv', new T.BufferAttribute(fUv, 2)); fadenGeo.setIndex(fIdx);
      function fadenZusatz(sh) { sh.fragmentShader = sh.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\ndiffuseColor.rgb *= mix( vec3( 0.80, 0.84, 0.52 ), vec3( 1.0, 0.98, 0.95 ), smoothstep( 0.0, 0.3, vUv.y ) );'); }
      fadenZusatz.schl = 'faden';
      var fadenM = schatten(new T.Mesh(fadenGeo, schnitt(H.haut({ art: 'glatt', farbe: fl('#f6f3ea'), rau: 0.5, relief: 0, leuchten: fl('#b9b49c'), leuchtkraft: 0.14 }), 'stueck', fadenZusatz)), 'stueck'); fadenM.frustumCulled = false; kern1.add(fadenM);

      /* Staubbeutel: zwei Theken mit je zwei Pollensaecken, Querschnitt wie ein vierblaettriges Kleeblatt. Seitlich die Naht, an der er aufgeht */
      var bRinge = [7, 10, 16][st], bRund = [12, 20, 28][st], bPos = [], bIdx = [], bFar = [];
      for (k = 0; k <= bRinge; k++) for (j = 0; j <= bRund; j++) {
        var bt = k / bRinge * 2 - 1, bs = Math.pow(Math.max(0, 1 - Math.pow(Math.abs(bt), 3.2)), 0.5), bth = j / bRund * Math.PI * 2, bl2 = Math.pow(Math.abs(Math.sin(2 * bth)), 0.6), br = 0.036 * (0.6 + 0.4 * bl2) * bs, bn = Math.abs(Math.cos(bth)) > 0.92 ? 1 : 0;
        bPos.push(Math.cos(bth) * br * 1.3, bt * 0.064 + 0.006 * (1 - bl2) * (bt > 0 ? -1 : 1), Math.sin(bth) * br * 0.95);
        mischF(cc, lin('#e2a92e'), lin('#f3cf5e'), bl2); if (bn) cc.lerp(lin('#a8701f'), 0.55); bFar.push(cc.r, cc.g, cc.b);
        if (k < bRinge && j < bRund) { var b0 = k * (bRund + 1) + j; bIdx.push(b0, b0 + bRund + 1, b0 + 1, b0 + bRund + 1, b0 + bRund + 2, b0 + 1); }
      }
      var beutelGeo = new T.BufferGeometry(); beutelGeo.setAttribute('position', new T.Float32BufferAttribute(bPos, 3)); beutelGeo.setAttribute('color', new T.Float32BufferAttribute(bFar, 3)); beutelGeo.setIndex(bIdx); beutelGeo.computeVertexNormals();
      var bVorn = new Float32Array(NS); for (i = 0; i < NS; i++) bVorn[i] = STAUB[i].bz; beutelGeo.setAttribute('aVorn', new T.InstancedBufferAttribute(bVorn, 1));
      var beutelM = schatten(new T.InstancedMesh(beutelGeo, schnitt(H.haut({ art: null, ecken: true, rau: 0.55 }), 'stueck'), NS), 'stueck'); beutelM.frustumCulled = false; grundton(beutelM, '#c9962c'); kern1.add(beutelM);

      /* Pollen auf den Staubbeuteln: stark vergroessert, laenglich mit drei Furchen */
      function kornGeo(seg, r) { var ge = new T.SphereGeometry(1, seg, Math.max(5, seg * 0.7 | 0)), p = ge.attributes.position, i; for (i = 0; i < p.count; i++) { var x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(z, x), fu = 1 - 0.2 * Math.pow(0.5 + 0.5 * Math.cos(3 * a), 7) * (1 - y * y); p.setXYZ(i, x * fu * r, y * 1.16 * r, z * fu * r); } ge.computeVertexNormals(); return ge; }
      var NPJ = [7, 13, 21][st], pollenGeo = kornGeo([4, 5, 6][st], 0.0058), pVorn = new Float32Array(NS * NPJ), pLage = [];
      /** Platz eines Korns an der offenen Naht: se = linke oder rechte Theke */
      function platz(zf) { var se = zf() < 0.5 ? 1 : -1, t = (zf() * 2 - 1) * 0.82, wi = (zf() + zf() - 1) * 0.62; return [se * (0.036 * 0.7 * 1.3 * Math.sqrt(1 - Math.pow(Math.abs(t), 3.2)) + 0.0045 * zf()) * Math.cos(wi), t * 0.062, Math.sin(wi) * 0.03, zf() * 6, 0.8 + zf() * 0.4]; }
      for (i = 0; i < NS * NPJ; i++) { pLage.push(platz(fz1)); pVorn[i] = STAUB[i / NPJ | 0].bz; }
      pollenGeo.setAttribute('aVorn', new T.InstancedBufferAttribute(pVorn, 1));
      function pollenStoff() { return H.haut({ art: null, farbe: fl('#f7bd1c'), rau: 0.62, leuchten: fl('#c77a00'), leuchtkraft: 0.28 }); }
      var pollenM = new T.InstancedMesh(pollenGeo, schnitt(pollenStoff(), 'stueck'), NS * NPJ); pollenM.frustumCulled = false; kern1.add(pollenM);
      /* Ein Staubbeutel traegt feiner gebaute Koerner: ihn sieht man von nahem (Teil „Pollen“) */
      function staubBei(winkel, wirtel) { var i, b = 0, d0 = 9, d; for (i = 0; i < NS; i++) if (i % 3 === wirtel) { d = Math.atan2(STAUB[i].s, STAUB[i].c) - winkel; d = Math.abs(Math.atan2(Math.sin(d), Math.cos(d))); if (d < d0) { d0 = d; b = i; } } return b; }
      var NAH = staubBei(2.0, 0); STAUB[NAH].roll = -1.5; STAUB[NAH].kipp = 0.12;       // seine offene Naht zeigt nach vorn
      var BEU = 24; STAUB[BEU].roll -= 0.67;                                       // vorn, quer zum Blick: Naht und Furche zwischen den Haelften sind zu sehen (Teil „Staubbeutel“)
      var NF = [16, 32, 54][st], feinLage = [], feinM = new T.InstancedMesh(kornGeo([7, 10, 14][st], 0.0062), pollenStoff(), NF); for (i = 0; i < NF; i++) feinLage.push(platz(fz1)); feinM.frustumCulled = false; kern1.add(feinM);

      var mM = new T.Matrix4(), mN = new T.Matrix4(), qA = new T.Quaternion(), qB = new T.Quaternion(), eA = new T.Euler(), v1 = V(0, 0, 0), v2 = V(0, 0, 0), v3 = V(0, 0, 0), eY = V(0, 1, 0), sk = V(1, 1, 1);
      /** Stellt alle Staubblaetter: auf = 0 Knospe … 1 offen, streut = Pollen sichtbar 0…1 */
      function staubStellen(auf, streut) {
        var i, k, j, b, e, r0, h0, r1, h1, r2, h2, u, a, bb, c, da, db, r, h, s, tr1, th1, le, x, y, z, tx, ty, tz, nx, ny, nz, bx, bz, ra, ws, wc, n = 0;
        for (i = 0; i < NS; i++) {
          b = STAUB[i]; k = weich(0.22 + 0.16 * b.warte, 0.82 + 0.16 * b.warte, auf);
          r0 = b.auf[0]; h0 = b.auf[1]; r1 = misch(b.zu[2], b.auf[2], k); h1 = misch(b.zu[3], b.auf[3], k); r2 = misch(b.zu[4], b.auf[4], k); h2 = misch(b.zu[5], b.auf[5], k);
          bx = b.c; bz = -b.s;                                                    // Richtung quer zur Kruemmungsebene
          for (j = 0; j <= SL; j++) {
            u = j / SL; a = (1 - u) * (1 - u); bb = 2 * u * (1 - u); c = u * u; r = a * r0 + bb * r1 + c * r2; h = a * h0 + bb * h1 + c * h2; s = b.seite * k * u * u;
            da = 2 * (1 - u); db = 2 * u; tr1 = da * (r1 - r0) + db * (r2 - r1); th1 = da * (h1 - h0) + db * (h2 - h1); le = Math.sqrt(tr1 * tr1 + th1 * th1) || 1; tr1 /= le; th1 /= le;
            x = b.s * r + bx * s; y = h; z = b.c * r + bz * s; tx = b.s * tr1; ty = th1; tz = b.c * tr1;
            nx = b.s * th1; ny = -tr1; nz = b.c * th1;                              // Hauptnormale in der Kruemmungsebene
            ra = 0.0098 * (1 - 0.35 * u + 0.28 * Math.exp(-u * 14)) * (0.75 + 0.25 * k);
            for (e = 0; e <= SR; e++) {
              ws = Math.sin(e / SR * 6.2831853); wc = Math.cos(e / SR * 6.2831853); var ox = nx * wc + bx * ws, oy = ny * wc, oz = nz * wc + bz * ws, ii = n * 3;
              fPos[ii] = x + ox * ra; fPos[ii + 1] = y + oy * ra; fPos[ii + 2] = z + oz * ra; fNor[ii] = ox; fNor[ii + 1] = oy; fNor[ii + 2] = oz; n++;
            }
          }
          b.spitze.set(x, y, z); b.tang.set(tx, ty, tz);
          qA.setFromUnitVectors(eY, b.tang); eA.set(b.kipp * k, b.roll, 0.25 * b.kipp); qB.setFromEuler(eA); qA.multiply(qB); sk.setScalar(b.gr * (0.78 + 0.22 * k)); v1.copy(b.spitze).addScaledVector(b.tang, 0.012);
          mM.compose(v1, qA, sk); beutelM.setMatrixAt(i, mM);
          for (j = 0; j < NPJ; j++) koerner(pollenM, i * NPJ + j, pLage[i * NPJ + j], i === NAH ? 0 : streut);
          if (i === NAH) for (j = 0; j < NF; j++) koerner(feinM, j, feinLage[j], streut);
        }
        fPA.needsUpdate = fNA.needsUpdate = true; beutelM.instanceMatrix.needsUpdate = pollenM.instanceMatrix.needsUpdate = feinM.instanceMatrix.needsUpdate = true; pollenM.visible = feinM.visible = streut > 0.02;
      }
      function koerner(M, nr, pl, gr) { v2.set(pl[0], pl[1], pl[2]); eA.set(pl[3], pl[3] * 1.7, 0); qB.setFromEuler(eA); v3.setScalar(Math.max(1e-4, gr * pl[4])); mN.compose(v2, qB, v3); mN.premultiply(mM); M.setMatrixAt(nr, mN); }

      /* ---------- 5 · Schnittflaechen: Streifen in der Ebene z = 0, Schicht um Schicht ---------- */
      function flaeche() { return { p: [], c: [], u: [], n: [], i: [] }; }
      function ecke(f, x, y, z, c, ny) { f.p.push(x, y, z); f.c.push(c.r, c.g, c.b); f.u.push(x * 3.2, y * 3.2); f.n.push(0, ny || 0, ny ? 0 : 1); return f.p.length / 3 - 1; }
      function drei(f, a, b, c) { var p = f.p, k = (p[b * 3] - p[a * 3]) * (p[c * 3 + 1] - p[a * 3 + 1]) - (p[b * 3 + 1] - p[a * 3 + 1]) * (p[c * 3] - p[a * 3]); if (k < 0) f.i.push(a, c, b); else f.i.push(a, b, c); }
      /** Linien [[x, y] …] mit gleich vielen Punkten; zwischen Linie j und j + 1 laeuft die Farbe von F2[j][0] nach F2[j][1] */
      function streifen(f, L, F2, z) { var j, i, a, b, a0, b0; for (j = 0; j < L.length - 1; j++) for (i = 0; i < L[j].length; i++) { a = ecke(f, L[j][i][0], L[j][i][1], z, F2[j][0]); b = ecke(f, L[j + 1][i][0], L[j + 1][i][1], z, F2[j][1]); if (i) { drei(f, a0, b0, a); drei(f, b0, b, a); } a0 = a; b0 = b; } }
      function scheibe(f, K, z, c, c2) { var i, m = [0, 0], a, a0, m0; for (i = 0; i < K.length; i++) { m[0] += K[i][0] / K.length; m[1] += K[i][1] / K.length; } m0 = ecke(f, m[0], m[1], z, c2 || c); for (i = 0; i <= K.length; i++) { a = ecke(f, K[i % K.length][0], K[i % K.length][1], z, c); if (i) drei(f, m0, a0, a); a0 = a; } }
      function fertig(f) { var ge = new T.BufferGeometry(); ge.setAttribute('position', new T.Float32BufferAttribute(f.p, 3)); ge.setAttribute('normal', new T.Float32BufferAttribute(f.n, 3)); ge.setAttribute('uv', new T.Float32BufferAttribute(f.u, 2)); ge.setAttribute('color', new T.Float32BufferAttribute(f.c, 3)); ge.setIndex(f.i); return ge; }
      /** Linien zwischen aussen und innen, Anteile ks; s = Seite */
      function schichten(Au, In, ks, s) { return ks.map(function (k) { return Au.map(function (p, i) { return [s * misch(p[0], In[i][0], k), misch(p[1], In[i][1], k)]; }); }); }
      var C = { haut: lin('#6f8c33'), fleisch: lin('#b9cd80'), fleisch2: lin('#cddc9b'), strang: lin('#93b05a'), druese: lin('#d98f2c'), druese2: lin('#efb649'), wand: lin('#c3d68a'), wand2: lin('#dbe6b0'), kern: lin('#a7c266'), griffel: lin('#bdd283'), bahn: lin('#f4e6b4'), narbe: lin('#e3d878'),
        huelleA: lin('#c2d582'), huelleI: lin('#dde8b2'), naht: lin('#7f9e45'), gewebe: lin('#f3efcf'), sack: lin('#2f5a4e'), sack2: lin('#4c8069'), mikro: lin('#4b6a2c') };
      var FS = flaeche(), FG = flaeche(), FA = flaeche(), s;
      var a1 = [[0, -0.56]].concat(bA), i1 = [[0, -0.452]].concat(bI), a2 = fA.concat([[0.047, -0.06]]), i2 = fI.concat([[0, -0.06]]);
      for (s = -1; s < 2; s += 2) {
        streifen(FS, schichten(a1, i1, [0, 0.09, 0.36, 0.43, 0.7, 1], s), [[C.haut, C.haut], [C.fleisch, C.fleisch2], [C.strang, C.strang], [C.fleisch2, C.fleisch], [C.druese, C.druese2]], 0.0015);
        streifen(FS, schichten(a2, i2, [0, 0.08, 0.74, 1], s), [[C.haut, C.haut], [C.wand, C.wand2], [C.kern, C.kern]], 0.0025);
      }
      var kreis = []; for (i = 0; i < 20; i++) kreis.push([Math.cos(i / 20 * 6.2832) * 0.053, Math.sin(i / 20 * 6.2832) * 0.053]);
      var sm = ecke(FS, 0, -0.558, 0, C.fleisch, 1), s0 = 0; for (i = 0; i <= 20; i++) { var s2 = ecke(FS, kreis[i % 20][0], -0.558, kreis[i % 20][1], C.strang, 1); if (i) FS.i.push(sm, s2, s0); s0 = s2; }

      /* Griffel und Narbe: Rinde, in der Mitte das Leitgewebe, durch das der Pollenschlauch waechst */
      var gy = [], nG = [16, 26, 40][st]; for (i = 0; i <= nG; i++) gy.push(-0.06 + (GRIFFEL_Y + 0.05) * i / nG);
      function gLinie(m) { return gy.map(function (y) { return [griffelX(y) + m * griffelR(y), y]; }); }
      streifen(FG, [-1, -0.88, -0.34, 0.34, 0.88, 1].map(gLinie), [[C.haut, C.haut], [C.griffel, C.griffel], [C.bahn, C.bahn], [C.griffel, C.griffel], [C.haut, C.haut]], 0.0015);
      var nO = [], nU = [], nM = []; for (i = 0; i <= 24; i++) { var nx1 = (i / 12 - 1) * 0.0945, nq = griffelX(0.9); nO.push([nq + nx1, narbeH(Math.abs(nx1), nx1 < 0 ? Math.PI : 0)]); nU.push([nq + nx1, 0.9 - 0.05 * Math.sqrt(Math.max(0, 1 - Math.pow(nx1 / 0.0951, 2)))]); nM.push([nq + nx1, misch(nO[i][1], nU[i][1], 0.34)]); }
      streifen(FG, [nO, nM, nU], [[C.narbe, C.narbe], [C.bahn, C.griffel]], 0.0005);
      /* Leitgewebe bis zur Hoehle des Fruchtknotens */
      streifen(FS, [[[-0.016, -0.06], [-0.009, -0.166]], [[0.016, -0.06], [0.009, -0.166]]], [[C.bahn, C.bahn]], 0.0032);

      /* Samenanlage: haengt, ihre kleine Oeffnung (Mikropyle) zeigt nach oben. Huelle, Gewebe, Embryosack */
      var SX = 0.012, SY = -0.286, SW = 0.054, SH = 0.088;
      function ei(k, dy) { var K = [], i, t; for (i = 0; i < 40; i++) { t = i / 40 * Math.PI * 2; K.push([SX + Math.sin(t) * SW * k * (1 - 0.1 * Math.cos(t)), SY + (dy || 0) + Math.cos(t) * SH * k]); } return K; }
      [[1, 'naht'], [0.955, 'huelleA'], [0.68, 'naht'], [0.65, 'gewebe']].forEach(function (x, i) { scheibe(FA, ei(x[0]), 0.004 + i * 0.0006, C[x[1]], x[1] === 'gewebe' ? lin('#fbf8e4') : null); });
      function bogen(k, a, b) { var K = [], i, t; for (i = 0; i <= 18; i++) { t = a + (b - a) * i / 18; K.push([SX + Math.sin(t) * SW * k * (1 - 0.1 * Math.cos(t)), SY + Math.cos(t) * SH * k]); } return K; }
      streifen(FA, [bogen(0.94, 0.62, 3.0), bogen(0.83, 0.62, 3.0)], [[C.strang, C.strang]], 0.0062);                        // der Strang aus dem Stielchen laeuft aussen bis zum Grund
      scheibe(FA, [[SX - 0.0046, SY + SH * 1.012], [SX + 0.0046, SY + SH * 1.012], [SX + 0.003, SY + 0.05], [SX - 0.003, SY + 0.05]], 0.0071, C.mikro);
      var sack = [], sackD = 0.0135; for (i = 0; i < 36; i++) { var sw = i / 36 * Math.PI * 2; sack.push([SX + Math.sin(sw) * 0.0215 * (1 + 0.12 * Math.cos(sw)), SY + sackD + Math.cos(sw) * 0.039]); }
      scheibe(FA, sack.map(function (p) { return [SX + (p[0] - SX) * 1.09, SY + sackD + (p[1] - SY - sackD) * 1.05]; }), 0.0075, C.naht); scheibe(FA, sack, 0.0079, C.sack, C.sack2);

      var schnittG = new T.Group(); kern1.add(schnittG);
      /* Nektar am Grund: fuellt den Winkel zwischen Fruchtknoten und Becherwand. t = quer (0 innen, 1 aussen), h = Hoehe (0 Grund, 1 Spiegel) */
      function nektarOrt(t, h) { var yi = -0.449 + 0.139 * h, ya = -0.449 + 0.154 * h; return [misch(rVon(fA, yi), rVon(bI, ya), t), misch(yi, ya, t) - 0.02 * Math.sin(Math.PI * t) * h * h]; }
      var SPIEGEL = []; for (i = 0; i <= 14; i++) SPIEGEL.push(nektarOrt(i / 14, 1));
      for (s = -1; s < 2; s += 2) { var NL = []; for (i = 0; i <= 4; i++) { NL.push([]); for (j = 0; j <= 12; j++) { var no = nektarOrt(i / 4, j / 12); NL[i].push([s * no[0], no[1]]); } } streifen(FA, NL, [0, 1, 2, 3].map(function () { return [lin('#dd9420'), lin('#e8a62f')]; }), 0.0008); }
      function flaechenStoff(art) { return H.haut({ art: art, ecken: true, rau: 0.42, relief: 0.003, mass: 8, leuchten: '#20260f', leuchtkraft: 0.5 }); }
      var flaechenM = new T.Mesh(fertig(FS), flaechenStoff('zellen')), flaechenG = new T.Mesh(fertig(FG), schnitt(flaechenStoff('zellen'), 'flaeche')), anlageM = new T.Mesh(fertig(FA), flaechenStoff('glatt')); flaechenM.receiveShadow = flaechenG.receiveShadow = anlageM.receiveShadow = st === 2; schnittG.add(flaechenM, flaechenG, anlageM);

      /* Hoehle des Fruchtknotens, hintere Haelfte der Samenanlage, die zweite Samenanlage und die Stielchen, an denen sie haengen */
      function faerbeGlatt(geo, a, b) { return H.faerbe(geo, function (x, y, z, c) { mischF(c, a, b, H.wolke(x * 30, y * 30, z * 30, 2)); }); }
      function strang(P, r) { return H.rohr(H.bahn(P), r, { lang: 20, rund: 8 }); }
      var ovalG = function (x, y, z, k) { return H.lege(new T.SphereGeometry(1, 22, 16), x, y, z, SW * k, SH * k, 0.042 * k); };
      var kammerTeile = [faerbeGlatt(drehe(fI, rund), lin('#8fae55'), lin('#a9c46c')), faerbeGlatt(ovalG(SX, SY, 0, 1), C.huelleA, C.huelleI), faerbeGlatt(H.lege(ovalG(0, 0, 0, 0.8), -0.024, SY + 0.004, -0.036, 1, 1, 1, 0, 0, 0.12), lin('#a9bf6b'), lin('#c6d690')),
        faerbeGlatt(strang([[0.074, -0.196, 0], [0.064, -0.203, 0.001], [SX + 0.041, SY + 0.066, 0.001], [SX + 0.03, SY + 0.06, 0]], 0.0105), C.strang, C.huelleA), faerbeGlatt(strang([[0.079, -0.194, -0.02], [0.05, -0.2, -0.03], [0.012, -0.232, -0.036]], 0.0075), C.strang, C.huelleA)];
      var kammerM = new T.Mesh(H.zusammen(kammerTeile), schnitt(H.haut({ art: 'glatt', ecken: true, doppelt: true, rau: 0.45, relief: 0 }), 'ganz')); kammerM.receiveShadow = st === 2; schnittG.add(kammerM);

      /* Nektar: ein Ring am Grund des Bechers und Tropfen an der Innenwand */
      var nekTeile = [drehe(SPIEGEL, rund)], nz2 = H.zufall(5);
      for (i = 0; i < 26; i++) { var nw = nz2() * Math.PI * 2, ny2 = -0.36 + nz2() * 0.3, nr2 = 0.008 + nz2() * 0.012, nt = H.lege(new T.SphereGeometry(1, [7, 9, 14][st], [5, 7, 10][st]), 0, 0, 0, nr2 * 0.62, nr2 * 1.15, nr2); H.lege(nt, innenR(ny2) - nr2 * 0.1, ny2, 0); H.lege(nt, 0, 0, 0, 1, 1, 1, 0, nw, 0); nekTeile.push(nt); }
      var nektarM = new T.Mesh(H.zusammen(nekTeile), schnitt(H.haut({ art: null, farbe: fl('#d9860f'), rau: 0.1, glanz: 1.1, doppelt: true, leuchten: fl('#b85c00'), leuchtkraft: 0.3 }), 'ganz')); kern1.add(nektarM);

      /* ---------- 6 · Bestaeubung: Pollenkorn, Schlauch, Eizelle, Polkerne ---------- */
      var NX = griffelX(0.9) + 0.03, WEG = H.bahn([[NX, 0.945, 0.004], [NX - 0.006, 0.915, 0.006], [griffelX(0.85) + 0.004, 0.86, 0.007], [griffelX(0.7) - 0.004, 0.7, 0.007], [griffelX(0.5) + 0.005, 0.5, 0.007], [griffelX(0.3) - 0.004, 0.3, 0.007], [griffelX(0.1) + 0.003, 0.1, 0.007], [0, -0.06, 0.008], [0.002, -0.15, 0.009], [SX - 0.004, -0.188, 0.011], [SX, SY + SH, 0.011], [SX, SY + 0.055, 0.0105]]);
      var wuchs = { value: 0 }, schlauchMat = schlauchStoff('#ff8a1f', '#ff6a00', wuchs);
      function schlauchStoff(farbe, leucht, bis) {
        var m = H.haut({ art: null, farbe: fl(farbe), rau: 0.35, leuchten: fl(leucht), leuchtkraft: 0.5 });
        m.onBeforeCompile = function (sh) {
          sh.uniforms.gsWuchs = bis; sh.uniforms.gsZeit = S.zeit;
          sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 gsU;').replace('#include <begin_vertex>', '#include <begin_vertex>\ngsU = uv;');
          sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 gsU;\nuniform float gsWuchs;\nuniform float gsZeit;')
            .replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\nif ( gsU.y > gsWuchs ) discard;')
            .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance *= 0.55 + 1.1 * smoothstep( 0.12, 0.0, gsWuchs - gsU.y ) + 0.35 * smoothstep( 0.75, 1.0, sin( gsU.y * 90.0 - gsZeit * 3.0 ) );');
        };
        m.customProgramCacheKey = function () { return 'gs-bluete-schlauch'; };
        return m;
      }
      var bestG = new T.Group(); kern1.add(bestG);
      var schlauchM = new T.Mesh(H.rohr(WEG, function (u) { return 0.0088 * (1 - 0.25 * weich(0.93, 1, u)); }, { lang: [70, 120, 200][st], rund: [6, 7, 10][st], kappen: false }), schlauchMat); schlauchM.frustumCulled = false;
      function kugel(r, farbe, leucht, k) { return new T.Mesh(new T.SphereGeometry(r, [8, 12, 18][st], [6, 9, 14][st]), H.haut({ art: null, farbe: fl(farbe), rau: 0.35, leuchten: fl(leucht), leuchtkraft: k })); }
      var spitzeM = kugel(0.0105, '#ffb35c', '#ff8a1c', 1.0), spermaA = kugel(0.0062, '#fff6ea', '#ffe3c4', 0.75), spermaB = kugel(0.0062, '#fff6ea', '#ffe3c4', 0.75), eiM = kugel(0.0084, '#ff7f95', '#e0305a', 0.45), polA = kugel(0.0064, '#ffd34d', '#d09000', 0.45), polB = kugel(0.0064, '#ffd34d', '#d09000', 0.45);
      var glut = H.schein({ farbe: fl('#ff7a1a'), groesse: 0.11, kraft: 0.3 }), glutEi = H.schein({ farbe: fl('#ff5f82'), groesse: 0.085, kraft: 0 }), glutMitte = H.schein({ farbe: fl('#ffc22e'), groesse: 0.095, kraft: 0 });
      bestG.add(schlauchM, spitzeM, spermaA, spermaB, glut, glutEi, glutMitte); schnittG.add(eiM, polA, polB);
      var EI = V(SX, SY + 0.039, 0.013), MITTE = V(SX, SY + 0.009, 0.013); eiM.position.copy(EI);
      /* Ein zweites Korn stammt vom eigenen Baum: sein Schlauch bleibt im Griffel stecken (Selbstunvertraeglichkeit) */
      var N2 = griffelX(0.9) - 0.042, WEG2 = H.bahn([[N2, 0.94, -0.012], [N2 + 0.01, 0.912, 0.004], [griffelX(0.85) - 0.012, 0.86, 0.007], [griffelX(0.74) - 0.013, 0.74, 0.007], [griffelX(0.6) - 0.012, 0.6, 0.007]]), wuchs2 = { value: 0 };
      var schlauch2 = new T.Mesh(H.rohr(WEG2, 0.0078, { lang: [24, 40, 64][st], rund: [6, 7, 10][st], kappen: false }), schlauchStoff('#8d7f9c', '#4d3f63', wuchs2)), ende2 = kugel(0.0125, '#8d7f9c', '#4d3f63', 0.4); schlauch2.frustumCulled = false; bestG.add(schlauch2, ende2);
      /* Drei Koerner landen auf der Narbe: das erste keimt und kommt an */
      var KORN = [{ x: 0.03, z: 0.012, s: 1 }, { x: -0.042, z: -0.022, s: 0.92 }, { x: -0.008, z: -0.05, s: 0.96 }], kornM = new T.InstancedMesh(kornGeo([10, 14, 24][st], 0.0215), H.haut({ art: 'glatt', farbe: fl('#f9b91e'), rau: 0.55, relief: 0.004, mass: 3, leuchten: fl('#c87400'), leuchtkraft: 0.25 }), 3); kornM.frustumCulled = false; kern1.add(kornM);

      /* ---------- 7 · Dahinter: eine zweite Knospe am eigenen Stiel und weiche Lichtflecken ---------- */
      var k2 = netz(NU >> 1, NV >> 1, kronUmriss, LK, D_KRONE, true), l2 = netz(KU, KV, kelchUmriss, 0.44, D_KELCH, false), knospe2 = new T.Group(); blaetterBiegen(0.1, k2, l2);
      function frei(m) { var alt = m.onBeforeCompile; m.onBeforeCompile = function (sh) { alt(sh); sh.uniforms.gsSchnitt = { value: 9 }; }; return m; }       // diese Knospe wird nie geschnitten
      var k2M = new T.Mesh(k2.geo, frei(schnitt(blattStoff(adernTex, 0.55, 0xffffff), 'blatt', kronZusatz))), l2M = new T.Mesh(l2.geo, frei(schnitt(blattStoff(H.textur('faser'), 0.88, 0xffffff), 'blatt', kelchZusatz)));
      knospe2.position.set(-1.12, 0.42, -1.15); knospe2.rotation.set(0.25, 0.9, 0.26); knospe2.updateMatrixWorld(true);
      var becher2 = H.zusammen([becherGeo.clone(), H.faerbe(H.rohr(H.bahn([V(0, -0.55, 0), V(0.01, -0.74, 0)].concat([V(-0.95, -0.75, -1.3), V(-0.72, -1.9, -1.32), V(-0.55, -3.4, -1.2), WURZEL].map(function (p) { return knospe2.worldToLocal(p.clone()); }))), 0.045, { lang: [18, 28, 44][st], rund: [6, 8, 10][st] }), function (x, y, z, c) { mischF(c, F.gruen, F.gruenH, H.wolke(x * 6, y * 5, z * 6, 2)); })]);
      knospe2.add(k2M, l2M, new T.Mesh(becher2, H.haut({ art: 'glatt', ecken: true, rau: 0.56, relief: 0.002, mass: [3, 2] }))); g.add(knospe2);
      var fn = [10, 16, 24][st], fp = new Float32Array(fn * 3), fc = new Float32Array(fn * 3), fz = H.zufall(77), fcol = new T.Color();
      for (i = 0; i < fn; i++) { fp[i * 3] = (fz() - 0.5) * 9; fp[i * 3 + 1] = (fz() - 0.35) * 7; fp[i * 3 + 2] = -3.2 - fz() * 2.8; if (fz() < 0.42) fcol.setHSL(0.95, 0.32, 0.2 + fz() * 0.24); else fcol.setHSL(0.22 + fz() * 0.14, 0.45, 0.12 + fz() * 0.2); fc[i * 3] = fcol.r; fc[i * 3 + 1] = fcol.g; fc[i * 3 + 2] = fcol.b; }
      var fgeo = new T.BufferGeometry(); fgeo.setAttribute('position', new T.BufferAttribute(fp, 3)); fgeo.setAttribute('color', new T.BufferAttribute(fc, 3));
      var flecken = new T.Points(fgeo, new T.PointsMaterial({ size: 1.6, map: H.schein({}).material.map, vertexColors: true, transparent: true, opacity: 0.5, depthWrite: false, blending: T.AdditiveBlending, fog: false })); flecken.renderOrder = -1; flecken.frustumCulled = false; g.add(flecken);

      /* ---------- 8 · Zustand: Ziele setzen, im Bild weich nachfuehren ---------- */
      var Zs = { bereit: false, aufZ: 1, auf: w.ruhig ? 1 : 0.34, gebaut: -1, schnittZ: 0, schnitt: 0, stiel: 9, pollenZ: 0, pollen: 0, teil: null, sagAuf: 2, sagWeg: 0 };
      function dehnung(auf) { return misch(0.46, 1, weich(0.15, 0.85, auf)); }
      function neigung(auf, s) { return misch(misch(0.3, 0.66, weich(0, 0.9, auf)), 0.1, s); }
      function drehung(s) { return misch(-0.27, 0, s); }
      function gestreckt(y, auf) { var d = dehnung(auf); return y <= -0.06 ? y : (y < 0.84 ? (y + 0.06) * d - 0.06 : y - 0.84 + 0.9 * d - 0.06); }

      /* Teile. b = Blickabstand, Winkel, Hoehe [, Versatz x, y] an der ganzen Bluete, s = dasselbe im Laengsschnitt. nur = wann es das Teil zu sehen gibt */
      var INNEN = [{ auf: { von: 0.72, bis: 1 } }, { schnitt: true }], TEILE = {
        krone: { b: [3.2, 8, 28, -0.22, 0.12], s: [2.4, -14, 12] }, kelch: { b: [2.1, 18, -20, 0.04, -0.02], s: [1.7, -26, 4, -0.1, 0] },
        staubblatt: { b: [2.0, 14, 24, -0.2, -0.1], s: [1.8, 12, 12, 0, -0.2], nur: INNEN }, staubfaden: { b: [1.5, -8, 20], s: [1.4, -8, 10], nur: INNEN }, staubbeutel: { b: [0.75, 6, 24], s: [0.85, 10, 14], nur: INNEN }, pollen: { b: [0.55, 10, 22], s: [0.55, 10, 14], nur: [{ auf: { von: 0.94, bis: 1 } }] },
        stempel: { b: [2.1, -6, 26], s: [2.3, 0, 6, 0, -0.16], nur: INNEN }, narbe: { b: [1.0, 10, 34], s: [0.8, 6, 16], nur: INNEN }, griffel: { b: [1.5, 12, 24], s: [1.2, 0, 6], nur: INNEN },
        fruchtknoten: { s: [1.3, 0, 6], nur: [{ schnitt: true }] }, samenanlage: { s: [0.52, 0, 4, -0.03, 0.03], nur: [{ schnitt: true }] }, nektar: { s: [1.0, -14, 14], nur: [{ schnitt: true }] }
      };
      var RANG = { krone: 1, staubblatt: 1, stempel: 1, fruchtknoten: 1, staubfaden: 3, pollen: 3 };
      var ST = { staubblatt: [staubBei(2.4, 0), 0.85], staubblattS: [staubBei(2.75, 0), 0.97], staubfaden: [staubBei(2.55, 1), 0.5], staubbeutel: [BEU, 1.03], staubbeutelS: [staubBei(-2.6, 0), 1.03], pollen: [NAH, 1.0] };
      /** Punkt auf dem Staubfaden i bei u (0 Ansatz … 1 Spitze) */
      function amFaden(i, u, auf, v) { var b = STAUB[i], k = weich(0.22 + 0.16 * b.warte, 0.82 + 0.16 * b.warte, auf), a = (1 - u) * (1 - u), bb = 2 * u * (1 - u), c = u * u, r = a * b.auf[0] + bb * misch(b.zu[2], b.auf[2], k) + c * misch(b.zu[4], b.auf[4], k), s = b.seite * k * u * u; return v.set(b.s * r + b.c * s, a * b.auf[1] + bb * misch(b.zu[3], b.auf[3], k) + c * misch(b.zu[5], b.auf[5], k), b.c * r - b.s * s); }
      function amNetz(N, i, u, v, z) { var e = (i * N.n + Math.round(v * N.nv) * (N.nu + 1) + Math.round(u * N.nu)) * 3; return z.set(N.p[e], N.p[e + 1], N.p[e + 2]); }
      /** Wo ein Teil in der Bluete sitzt: auf = wie offen, s = Schnitt 0/1, N1/N2 = gebogene Netze zu diesem Zustand */
      function lokal(id, auf, s, N1, N2, v) {
        if (id === 'krone') return s ? amNetz(N1, 3, 0.4, 0.5, v) : amNetz(N1, 2, 0.5, 0.62, v);            // vorn, im Schnitt eines der hinteren
        if (id === 'kelch') return amNetz(N2, s ? 2 : 1, 0.5, auf > 0.5 ? 0.75 : 0.5, v);                    // nahe der Spitze: der Name deckt das Blatt nicht zu
        if (ST[id]) { var am = s && ST[id + 'S'] || ST[id]; amFaden(am[0], am[1], auf, v); if (id === 'pollen') v.x += 0.03; return v; }
        if (id === 'stempel') return v.set(griffelX(0.62), gestreckt(0.62, auf), s ? 0.004 : 0.034);
        if (id === 'narbe') return v.set(griffelX(0.9) - 0.03, gestreckt(0.9, auf) + 0.036, s ? 0 : 0.02);
        if (id === 'griffel') return v.set(griffelX(0.34), gestreckt(0.34, auf), s ? 0.004 : 0.036);
        if (id === 'fruchtknoten') return v.set(-0.098, -0.33, 0.004);
        if (id === 'samenanlage') return v.set(SX + 0.043, SY - 0.04, 0.01);
        return v.set(innenR(-0.2) * 0.86, -0.2, -innenR(-0.2) * 0.5);              // Nektar: an der Innenwand des Bechers
      }
      var hv = V(0, 0, 0), mW = new T.Matrix4(), mX = new T.Matrix4(), teile = [], teilVon = {}, probeK = netz(10, 16, kronUmriss, LK, D_KRONE, false), probeL = netz(2, 8, kelchUmriss, 0.44, D_KELCH, false);
      /** Lage der Bluete im fertigen Zustand (ohne Wind) */
      function lageMatrix(auf, s) { eA.set(neigung(auf, s), 0, 0); qA.setFromEuler(eA); sk.set(1, 1, 1); mW.compose(bl.position, qA, sk); eA.set(0, drehung(s), 0); qB.setFromEuler(eA); v1.set(0, 0.56, 0); mX.compose(v1, qB, sk); return mW.multiply(mX); }
      Object.keys(TEILE).forEach(function (id) {
        var t = TEILE[id], d = { id: id, titel: 'bu_' + id, satz: 'bu_' + id + '_s', mehr: 'bu_' + id + '_m', rang: RANG[id] || 2, blick: { auf: [0, 0, 0], abstand: 2, winkel: 0, hoehe: 10 },
          ort: function (v) { return lokal(id, Zs.auf, Zs.schnittZ, kron, kelch, v).applyMatrix4(kern1.matrixWorld); } };
        if (t.nur) d.nur = t.nur; teile.push(d); teilVon[id] = d;
      });
      var seiteUnten = teilVon.kelch.seite = [0, 0, 1], seiteOben = [0, 0, 1]; ['staubblatt', 'staubfaden', 'staubbeutel', 'pollen', 'stempel', 'narbe', 'griffel'].forEach(function (id) { teilVon[id].seite = seiteOben; });
      teilVon.krone.hell = [kronM]; teilVon.kelch.hell = [kelchM]; teilVon.staubblatt.hell = [fadenM, beutelM]; teilVon.staubfaden.hell = [fadenM]; teilVon.staubbeutel.hell = [beutelM]; teilVon.pollen.hell = [pollenM, feinM];
      teilVon.stempel.hell = [narbeM, griffelM, fruchtM]; teilVon.narbe.hell = [narbeM]; teilVon.griffel.hell = [griffelM]; teilVon.fruchtknoten.hell = [fruchtM]; teilVon.nektar.hell = [nektarM];
      /** Ziel der Kamera je Teil: dorthin, wo es nach dem Uebergang sitzt */
      function blicke() {
        blaetterBiegen(Zs.aufZ, probeK, probeL); lageMatrix(Zs.aufZ, Zs.schnittZ);
        for (var i = 0; i < teile.length; i++) {
          var d = teile[i], b = d.blick, t = TEILE[d.id], z = Zs.schnittZ || !t.b ? t.s : t.b; lokal(d.id, Zs.aufZ, Zs.schnittZ, probeK, probeL, hv).applyMatrix4(mW);
          b.abstand = z[0]; b.winkel = z[1]; b.hoehe = z[2]; b.auf[0] = hv.x + (z[3] || 0); b.auf[1] = hv.y + (z[4] || 0); b.auf[2] = hv.z;
          if (d.id === 'kelch' && !Zs.schnittZ && Zs.aufZ < 0.4) b.hoehe = 2;
        }
      }

      /* ---------- 9 · Kamerafahrt: mit Schnitt und Bestaeubung rueckt sie naeher. Wer ein Teil gewaehlt hat, behaelt seinen Blick ---------- */
      var START = [0, 0.02, 0.22, 5, 0, 16], Fa = { an: false, ist: START.slice(), soll: START.slice(), kam: { auf: [0, 0, 0], abstand: 5, winkel: 0, hoehe: 16 } };
      /** Weg des Pollens (Reglerwert) → wie weit der Schlauch ist (0…1 auf WEG) */
      function schlauchBei(v) { return v < 0.17 ? 0 : (v < 0.78 ? (v - 0.17) / 0.61 * 0.955 : Math.min(1, 0.955 + (v - 0.78) / 0.07 * 0.045)); }
      function zielSicht() {
        var z = Fa.soll, v = Zs.pollenZ;
        if (!Zs.schnittZ && v <= 0) { for (var i = 0; i < 6; i++) z[i] = START[i]; return; }
        lageMatrix(Zs.aufZ, Zs.schnittZ);
        if (v <= 0) hv.set(0, misch(0.1, 0.2, Zs.aufZ), 0); else if (v < 0.17) hv.set(0.01, window.innerHeight < 640 ? 1.02 : 0.82, 0);         // niedriger Bildschirm: die Narbe unter den Hinweis ruecken
         else { WEG.getPointAt(schlauchBei(v), hv); hv.y = misch(hv.y, 0.25, 0.25 * weich(0.17, 0.4, v) * (1 - weich(0.6, 0.85, v))); }
        hv.applyMatrix4(mW); z[0] = hv.x; z[1] = hv.y; z[2] = hv.z; z[4] = 0;
        z[3] = v <= 0 ? misch(2.6, 3.5, Zs.aufZ) : misch(misch(1.35, 1.75, weich(0.17, 0.4, v)), 0.92, weich(0.6, 0.86, v)); z[5] = v <= 0 ? 8 : misch(14, 5, weich(0.1, 0.5, v));
      }
      function fahre(teil) {
        if (!Zs.bereit || !A._tu || !A._pruef) return;
        var p = A._pruef(), k = p.kamera, i, b; if (!k || p.modus) return;              // auf einer Reise fuehrt die Reise
        if (teil) { b = teil.blick; for (i = 0; i < 3; i++) Fa.soll[i] = b.auf[i]; Fa.soll[3] = b.abstand; Fa.soll[4] = b.winkel; Fa.soll[5] = b.hoehe; } else zielSicht();
        Fa.ist[0] = k.auf[0]; Fa.ist[1] = k.auf[1]; Fa.ist[2] = k.auf[2]; Fa.ist[3] = k.abstand; Fa.ist[4] = k.winkel; Fa.ist[5] = k.hoehe; Fa.an = true;
        if (Zs.teil && !teil) { Zs.teil = null; A._tu('teil', null); Fa.an = true; }
        if (w.ruhig) { for (i = 0; i < 6; i++) Fa.ist[i] = Fa.soll[i]; }
      }
      function fahrt(dt) {
        var i, d = 0, a = Fa.ist, z = Fa.soll, k = Fa.kam;
        for (i = 0; i < 6; i++) { a[i] = H.geh(a[i], z[i], 2.4, dt); d = Math.max(d, Math.abs(a[i] - z[i]) * (i > 3 ? 0.05 : 1)); }
        k.auf[0] = a[0]; k.auf[1] = a[1]; k.auf[2] = a[2]; k.abstand = a[3]; k.winkel = a[4]; k.hoehe = a[5]; A._tu('kamera', k); if (d < 0.004) Fa.an = false;
      }

      /** Die EINE Stelle, an der die Regler wirken */
      function lage() {
        teilVon.krone.rang = Zs.schnittZ ? 2 : 1; teilVon.samenanlage.rang = Zs.schnittZ ? 1 : 2;
        var zu = Zs.schnittZ || Zs.aufZ < 0.6; seiteUnten[1] = zu ? 0 : -0.79; seiteUnten[2] = zu ? 1 : -0.61; seiteOben[1] = zu ? 0 : 0.79; seiteOben[2] = zu ? 1 : 0.61;        // offen: der Kelch liegt unten, die Mitte oben
        blicke();
      }
      function sagen(auf) {
        var a = Zs.aufZ < 0.16 ? 0 : (Zs.aufZ < 0.9 ? 1 : 2), v = Zs.pollenZ, p = v <= 0.005 ? 0 : (v < 0.17 ? 1 : (v < 0.78 ? 2 : (v < 0.88 ? 3 : 4)));
        if (auf && a !== Zs.sagAuf) w.sag('bu_sag_auf' + a); if (!auf && p && p !== Zs.sagWeg) w.sag('bu_sag_weg' + p); Zs.sagAuf = a; Zs.sagWeg = p;
      }
      /** Bestaeubt wird nur die offene Bluete, und den Schlauch sieht man erst im Schnitt */
      function bereite() { if (Zs.aufZ < 0.95) A._tu('regler', 'auf', 1); if (!Zs.schnittZ) A._tu('regler', 'schnitt', true); }
      var regler = [
        { id: 'auf', titel: 'bu_r_auf', art: 'schieber', min: 0, max: 1, start: 1, wechsel: function (v) { Zs.aufZ = v; if (v < 0.8 && Zs.pollenZ > 0 && Zs.bereit) A._tu('regler', 'pollen', 0); lage(); if (Zs.bereit) sagen(true); if (Zs.teil) fahre(teilVon[Zs.teil]); else if (Zs.schnittZ && Zs.pollenZ <= 0) fahre(); } },
        { id: 'pollen', titel: 'bu_r_pollen', art: 'schieber', min: 0, max: 1, start: 0, wechsel: function (v) { var alt = Zs.pollenZ; Zs.pollenZ = v; if (!Zs.bereit) return; if (v > 0 && alt <= 0) bereite(); sagen(false); if (v > 0 || alt > 0) fahre(); } },
        { id: 'schnitt', titel: 'bu_r_schnitt', art: 'schalter', start: false, wechsel: function (v) { Zs.schnittZ = v ? 1 : 0; lage(); if (v && Zs.bereit && Zs.pollenZ <= 0) w.sag('bu_sag_schnitt'); fahre(); } }
      ];

      /** Bestaeubung bis zur Stelle v zeichnen */
      function bestaeube(v, t) {
        var i, u = schlauchBei(v), f, e, k, r;
        kornM.visible = v > 0.002;
        if (kornM.visible) for (i = 0; i < 3; i++) {
          k = KORN[i]; f = weich(0.0, 0.085, v - i * 0.022); r = Math.sqrt(k.x * k.x + k.z * k.z); e = 1 - f;
          v2.set(griffelX(0.9) + k.x + e * (0.34 + 0.1 * i), narbeH(r, Math.atan2(k.z, k.x)) + 0.017 + e * (0.42 - 0.08 * i) + 0.05 * Math.sin(f * 3.1416), (i ? k.z : 0.002) + e * 0.3);
          eA.set(e * 3 + i, e * 4 + i * 2, 0.3 * i); qB.setFromEuler(eA); v3.setScalar(k.s * weich(0, 0.02, v - i * 0.022) * (1 + 0.14 * weich(0.09, 0.16, v)) + 1e-4); mM.compose(v2, qB, v3); kornM.setMatrixAt(i, mM);
        }
        kornM.instanceMatrix.needsUpdate = true;
        wuchs.value = u; var da = u > 0.002 && S.ebene.value < 0.5; bestG.visible = da;
        /* Embryosack: die Polkerne ruecken zusammen; am Ende verschmilzt je eine Spermazelle */
        var nah = weich(0.45, 0.8, v), los = weich(0.86, 0.95, v), voll = weich(0.94, 1, v), puls = 0.5 + 0.5 * Math.sin(t * 2.4);
        polA.position.set(MITTE.x - 0.0062 * (1.7 - nah), MITTE.y + 0.007 * (1.5 - nah), MITTE.z); polB.position.set(MITTE.x + 0.0062 * (1.7 - nah), MITTE.y - 0.006 * (1.5 - nah), MITTE.z);
        eiM.scale.setScalar(1 + 0.35 * voll); polA.scale.setScalar(1 + 0.45 * voll); polB.scale.setScalar(1 + 0.45 * voll); eiM.material.emissiveIntensity = 0.45 + 0.7 * voll; polA.material.emissiveIntensity = polB.material.emissiveIntensity = 0.45 + 0.6 * voll;
        if (!da) return;
        WEG.getPointAt(Math.max(0.001, u), v1); spitzeM.position.copy(v1); spitzeM.scale.setScalar(weich(0, 0.02, u) * (1 - 0.6 * los)); glut.position.copy(v1); glut.position.z += 0.02; glut.material.opacity = (0.26 + 0.16 * puls) * (1 - los);
        WEG.getPointAt(Math.max(0.001, u - 0.016), v2); WEG.getPointAt(Math.max(0.001, u - 0.03), v3); v2.z += 0.007; v3.z += 0.007;
        f = weich(0.17, 0.42, v); wuchs2.value = f; WEG2.getPointAt(Math.max(0.001, f), hv); ende2.position.copy(hv); ende2.scale.setScalar(0.62 * weich(0, 0.05, f) + 0.5 * weich(0.8, 1, f));        // schwillt an und bleibt stehen
        spermaA.position.copy(v2).lerp(EI, los); spermaB.position.copy(v3).lerp(MITTE, los); f = weich(0.03, 0.07, u) * (1 - voll); spermaA.scale.setScalar(Math.max(1e-3, f)); spermaB.scale.setScalar(Math.max(1e-3, f));
        glutEi.position.set(EI.x, EI.y, EI.z + 0.02); glutMitte.position.set(MITTE.x, MITTE.y, MITTE.z + 0.02); glutEi.material.opacity = voll * (0.22 + 0.2 * puls); glutMitte.material.opacity = voll * (0.22 + 0.2 * (1 - puls));
      }

      /* ---------- 10 · Rueckgabe an den Kern ---------- */
      return {
        kamera: { auf: START.slice(0, 3), abstand: START[3], winkel: START[4], hoehe: START[5], min: 0.8, max: 8, hoeheMin: -50, hoeheMax: 80, schwenk: 1.8 },
        stoffe: [],
        teile: teile,
        regler: regler,

        bild: function (dt, t) {
          var s, k; if (w.ruhig) dt = 1;                                       // weniger Bewegung: neue Zustaende stehen sofort
          if (!Zs.bereit) { Zs.bereit = true; if (Zs.pollenZ > 0) bereite(); if (Zs.schnittZ) fahre(); }
          Zs.auf = Math.abs(Zs.aufZ - Zs.auf) < 0.0008 ? Zs.aufZ : H.geh(Zs.auf, Zs.aufZ, 1.9, dt);
          if (Zs.auf !== Zs.gebaut) {
            Zs.gebaut = Zs.auf; blaetterBiegen(Zs.auf, kron, kelch); staubStellen(Zs.auf, weich(0.86, 1, Zs.auf));
            S.griffel.value = dehnung(Zs.auf); S.offen.value = weich(0.3, 0.7, Zs.auf); S.rosa.value = misch(0.6, 0.12, weich(0.1, 0.9, Zs.auf));
          }
          Zs.schnitt = Math.abs(Zs.schnittZ - Zs.schnitt) < 0.0015 ? Zs.schnittZ : H.geh(Zs.schnitt, Zs.schnittZ, 2.6, dt); s = Zs.schnitt;
          S.ebene.value = s < 0.002 ? 3 : misch(1.3, 0, weich(0, 1, s)); schnittG.visible = S.ebene.value < 0.4;
          k = 1 - 0.6 * s; bl.rotation.set(neigung(Zs.auf, s) + Math.sin(t * 0.7) * 0.014 * k, 0, Math.sin(t * 0.53 + 1) * 0.02 * k);
          if (Math.abs(bl.rotation.x - Zs.stiel) > 0.002) { Zs.stiel = bl.rotation.x; stielBiegen(Zs.stiel); }
          kern1.rotation.y = drehung(s) + Math.sin(t * 0.41) * 0.02 * k;
          knospe2.rotation.z = 0.26 + Math.sin(t * 0.6 + 2) * 0.03; knospe2.position.y = 0.42 - 2.4 * weich(0.05, 0.9, s); knospe2.visible = s < 0.95;
          Zs.pollen = Math.abs(Zs.pollenZ - Zs.pollen) < 0.0006 ? Zs.pollenZ : H.geh(Zs.pollen, Zs.pollenZ, 3, dt); bestaeube(Zs.pollen, t);
          S.zeit.value = t * H.tempoFaktor;
          if (Fa.an) fahrt(dt);
        },
        zeigen: function (id) {
          Zs.teil = id || null; Fa.an = false;
          if (!id) { if (Zs.schnittZ || Zs.pollenZ > 0) fahre(); return; }
          /* Der Kern hat den Zustand eben erst hergestellt (`nur`)? Dann steht er schon, wenn die Kamera losfliegt */
          if (Zs.schnittZ && Zs.schnitt < 0.3) Zs.schnitt = 1; if (Zs.aufZ - Zs.auf > 0.25) Zs.auf = Zs.aufZ;
        }
      };
    }
  });


  /* ================================================================ Texte (de · fr · it · en · es) */
  A.texte({
    bu_titel: { de: 'Die Blüte', fr: 'La fleur', it: 'Il fiore', en: 'The flower', es: 'La flor' },
    bu_satz: {
      de: 'Eine Kirschblüte hat beides: Staubblätter mit Pollen und einen Stempel mit Samenanlagen. Lass sie aufblühen, schneide sie auf und folge einem Pollenkorn.',
      fr: 'Une fleur de cerisier a les deux : des étamines avec du pollen et un pistil avec des ovules. Fais-la éclore, coupe-la en long et suis un grain de pollen.',
      it: 'Un fiore di ciliegio ha entrambi: stami con il polline e un pistillo con gli ovuli. Fallo sbocciare, taglialo per il lungo e segui un granello di polline.',
      en: 'A cherry flower has both: stamens with pollen and a pistil with ovules. Let it open, cut it lengthwise and follow a grain of pollen.',
      es: 'Una flor de cerezo tiene ambas cosas: estambres con polen y un pistilo con óvulos. Haz que se abra, córtala a lo largo y sigue un grano de polen.'
    },
    bu_mehr: {
      de: 'Vorbild ist die Süsskirsche, Prunus avium. Beim Bestimmen zählt man Kelchblätter, Kronblätter, Staubblätter und Griffel und schaut, ob sie frei oder verwachsen sind. Vereinfacht: Pollen, Pollenschlauch, Fruchtknoten und Samenanlage sind vergrössert, im Embryosack fehlen einige Zellen, die Farben im Schnitt sind gewählt, und Tage vergehen in Sekunden.',
      fr: 'Le modèle est le cerisier doux, Prunus avium. Pour déterminer une plante, on compte les sépales, les pétales, les étamines et les styles, et on regarde s’ils sont libres ou soudés. Simplifié : le pollen, son tube, l’ovaire et l’ovule sont agrandis, quelques cellules du sac embryonnaire manquent, les couleurs de la coupe sont choisies et les jours passent en secondes.',
      it: 'Il modello è il ciliegio dolce, Prunus avium. Per determinare una pianta si contano sepali, petali, stami e stili e si guarda se sono liberi o saldati. Semplificato: polline, tubetto pollinico, ovario e ovulo sono ingranditi, nel sacco embrionale mancano alcune cellule, i colori della sezione sono scelti e i giorni passano in pochi secondi.',
      en: 'The model is the sweet cherry, Prunus avium. To identify a plant, you count sepals, petals, stamens and styles and check whether they are free or fused. Simplified: pollen, pollen tube, ovary and ovule are enlarged, some cells of the embryo sac are missing, the colours of the section are chosen, and days pass in seconds.',
      es: 'El modelo es el cerezo dulce, Prunus avium. Para identificar una planta se cuentan los sépalos, los pétalos, los estambres y los estilos, y se mira si están libres o soldados. Simplificado: el polen, su tubo, el ovario y el óvulo están ampliados, faltan algunas células del saco embrionario, los colores del corte se han elegido y los días pasan en segundos.'
    },

    bu_r_auf: { de: 'Aufblühen', fr: 'Éclosion', it: 'Sboccio', en: 'Opening', es: 'Apertura' },
    bu_r_pollen: { de: 'Weg des Pollens', fr: 'Trajet du pollen', it: 'Percorso del polline', en: 'Path of the pollen', es: 'Recorrido del polen' },
    bu_r_schnitt: { de: 'Längsschnitt', fr: 'Coupe en long', it: 'Sezione', en: 'Cut open', es: 'Corte a lo largo' },

    bu_sag_auf0: {
      de: 'Knospe: Kronblätter, Staubblätter und Stempel liegen dicht gedrängt beisammen.',
      fr: 'Bouton : pétales, étamines et pistil sont serrés les uns contre les autres.',
      it: 'Bocciolo: petali, stami e pistillo sono raccolti stretti insieme.',
      en: 'Bud: petals, stamens and pistil are packed tightly together.',
      es: 'Capullo: pétalos, estambres y pistilo están muy juntos y apretados.'
    },
    bu_sag_auf1: {
      de: 'Die Kelchblätter klappen zurück, die Kronblätter entfalten sich.',
      fr: 'Les sépales se rabattent, les pétales se déploient.',
      it: 'I sepali si ripiegano all’indietro, i petali si distendono.',
      en: 'The sepals fold back, the petals unfold.',
      es: 'Los sépalos se doblan hacia atrás, los pétalos se despliegan.'
    },
    bu_sag_auf2: {
      de: 'Offen: Die Staubbeutel geben Pollen frei. So bleibt eine Kirschblüte drei bis fünf Tage.',
      fr: 'Ouverte : les anthères libèrent le pollen. Une fleur de cerisier reste ainsi trois à cinq jours.',
      it: 'Aperto: le antere liberano il polline. Un fiore di ciliegio resta così da tre a cinque giorni.',
      en: 'Open: the anthers release pollen. A cherry flower stays like this for three to five days.',
      es: 'Abierta: las anteras liberan polen. Una flor de cerezo sigue así de tres a cinco días.'
    },
    bu_sag_schnitt: {
      de: 'Der Länge nach aufgeschnitten: Der Fruchtknoten steht frei im Blütenbecher.',
      fr: 'Coupée en long : l’ovaire se dresse librement dans le réceptacle en coupe.',
      it: 'Tagliato per il lungo: l’ovario sta libero nella coppa fiorale.',
      en: 'Cut lengthwise: the ovary stands free in the floral cup.',
      es: 'Cortada a lo largo: el ovario está libre dentro de la copa floral.'
    },
    bu_sag_weg1: {
      de: 'Eine Biene hat Pollen einer anderen Kirsche gebracht. Er haftet auf der Narbe.',
      fr: 'Une abeille a apporté le pollen d’un autre cerisier. Il adhère au stigmate.',
      it: 'Un’ape ha portato il polline di un altro ciliegio. Aderisce allo stigma.',
      en: 'A bee has brought pollen from another cherry tree. It sticks to the stigma.',
      es: 'Una abeja ha traído polen de otro cerezo. Se adhiere al estigma.'
    },
    bu_sag_weg2: {
      de: 'Das Korn keimt. Sein Schlauch wächst durch den Griffel, in der Natur zwei bis drei Tage lang.',
      fr: 'Le grain germe. Son tube traverse le style ; dans la nature, cela prend deux à trois jours.',
      it: 'Il granello germina. Il suo tubetto attraversa lo stilo, in natura in due o tre giorni.',
      en: 'The grain germinates. Its tube grows through the style, which takes two to three days in nature.',
      es: 'El grano germina. Su tubo crece por el estilo; en la naturaleza tarda de dos a tres días.'
    },
    bu_sag_weg3: {
      de: 'Der Schlauch erreicht die Samenanlage und tritt durch ihre kleine Öffnung ein.',
      fr: 'Le tube atteint l’ovule et entre par sa petite ouverture.',
      it: 'Il tubetto raggiunge l’ovulo ed entra dalla sua piccola apertura.',
      en: 'The tube reaches the ovule and enters through its small opening.',
      es: 'El tubo llega al óvulo y entra por su pequeña abertura.'
    },
    bu_sag_weg4: {
      de: 'Befruchtung: Eine Spermazelle verschmilzt mit der Eizelle, die zweite mit den beiden Polkernen.',
      fr: 'Fécondation : une cellule spermatique fusionne avec l’oosphère, la seconde avec les deux noyaux polaires.',
      it: 'Fecondazione: una cellula spermatica si fonde con la cellula uovo, la seconda con i due nuclei polari.',
      en: 'Fertilisation: one sperm cell fuses with the egg cell, the second with the two polar nuclei.',
      es: 'Fecundación: una célula espermática se une a la ovocélula, la segunda a los dos núcleos polares.'
    },

    bu_krone: { de: 'Kronblätter', fr: 'Pétales', it: 'Petali', en: 'Petals', es: 'Pétalos' },
    bu_krone_s: {
      de: 'Fünf weisse Kronblätter, jedes für sich angewachsen. Sie locken Insekten an und umgeben Staubblätter und Stempel.',
      fr: 'Cinq pétales blancs, séparés les uns des autres. Ils attirent les insectes et entourent les étamines et le pistil.',
      it: 'Cinque petali bianchi, separati l’uno dall’altro. Attirano gli insetti e circondano gli stami e il pistillo.',
      en: 'Five white petals, each attached on its own. They attract insects and surround the stamens and the pistil.',
      es: 'Cinco pétalos blancos, separados unos de otros. Atraen a los insectos y rodean los estambres y el pistilo.'
    },
    bu_krone_m: {
      de: 'Beim Bestimmen wichtig: Sind die Kronblätter frei wie hier oder zu einer Röhre verwachsen wie bei den Lippenblütlern? Auch die Zahl hilft: Bei den Rosengewächsen sind es meist fünf.',
      fr: 'Important pour la détermination : les pétales sont-ils libres comme ici, ou soudés en tube comme chez les Lamiacées ? Leur nombre aide aussi : chez les Rosacées, il y en a le plus souvent cinq.',
      it: 'Importante per la determinazione: i petali sono liberi come qui, o saldati in un tubo come nelle Lamiacee? Anche il numero aiuta: nelle Rosacee sono per lo più cinque.',
      en: 'Important for identification: are the petals free, as here, or fused into a tube, as in the mint family? Their number helps too: in the rose family there are usually five.',
      es: 'Importante para identificar una planta: ¿los pétalos están libres, como aquí, o soldados en un tubo, como en las labiadas? Su número también ayuda: en las rosáceas suelen ser cinco.'
    },
    bu_kelch: { de: 'Kelchblätter', fr: 'Sépales', it: 'Sepali', en: 'Sepals', es: 'Sépalos' },
    bu_kelch_s: {
      de: 'Fünf Kelchblätter. In der Knospe umhüllen und schützen sie die Blüte, bei der offenen Kirschblüte sind sie zurückgeschlagen.',
      fr: 'Cinq sépales. Dans le bouton, ils enveloppent et protègent la fleur ; sur la fleur de cerisier ouverte, ils sont rabattus en arrière.',
      it: 'Cinque sepali. Nel bocciolo avvolgono e proteggono il fiore; nel fiore di ciliegio aperto sono ripiegati all’indietro.',
      en: 'Five sepals. In the bud they wrap and protect the flower; once a cherry flower is open, they are folded back.',
      es: 'Cinco sépalos. En el capullo envuelven y protegen la flor; en la flor de cerezo abierta están doblados hacia atrás.'
    },
    bu_kelch_m: {
      de: 'Die Haltung des Kelchs hilft beim Bestimmen: Beim Knolligen Hahnenfuss (Ranunculus bulbosus) ist er zurückgeschlagen, beim Scharfen Hahnenfuss (Ranunculus acris) liegt er den Kronblättern an.',
      fr: 'Le port du calice aide à la détermination : chez la renoncule bulbeuse (Ranunculus bulbosus), il est rabattu en arrière, chez la renoncule âcre (Ranunculus acris), il est appliqué contre les pétales.',
      it: 'La posizione del calice aiuta a determinare la pianta: nel ranuncolo bulboso (Ranunculus bulbosus) è ripiegato all’indietro, nel ranuncolo comune (Ranunculus acris) aderisce ai petali.',
      en: 'The position of the sepals helps with identification: in the bulbous buttercup (Ranunculus bulbosus) they are folded back, in the meadow buttercup (Ranunculus acris) they lie against the petals.',
      es: 'La posición del cáliz ayuda a identificar: en el ranúnculo bulboso (Ranunculus bulbosus) está doblado hacia atrás, en el ranúnculo acre (Ranunculus acris) queda pegado a los pétalos.'
    },
    bu_staubblatt: { de: 'Staubblatt', fr: 'Étamine', it: 'Stame', en: 'Stamen', es: 'Estambre' },
    bu_staubblatt_s: {
      de: 'Das männliche Organ der Blüte: ein dünner Faden mit einem Staubbeutel an der Spitze. Eine Kirschblüte hat rund dreissig davon.',
      fr: 'L’organe mâle de la fleur : un filet mince avec une anthère au sommet. Une fleur de cerisier en compte une trentaine.',
      it: 'L’organo maschile del fiore: un filamento sottile con un’antera in cima. Un fiore di ciliegio ne ha una trentina.',
      en: 'The male organ of the flower: a thin filament with an anther at the tip. A cherry flower has about thirty of them.',
      es: 'El órgano masculino de la flor: un filamento fino con una antera en la punta. Una flor de cerezo tiene unos treinta.'
    },
    bu_staubblatt_m: {
      de: 'Auch die Zahl der Staubblätter ist ein Merkmal: Rosengewächse haben meist viele, Lippenblütler meist vier. In der Knospe sind sie noch nach innen gekrümmt.',
      fr: 'Le nombre d’étamines est aussi un critère : les Rosacées en ont généralement beaucoup, les Lamiacées le plus souvent quatre. Dans le bouton, elles sont encore recourbées vers l’intérieur.',
      it: 'Anche il numero degli stami è un carattere utile: le Rosacee ne hanno di solito molti, le Lamiacee per lo più quattro. Nel bocciolo sono ancora curvati verso l’interno.',
      en: 'The number of stamens is a feature too: the rose family usually has many, the mint family mostly four. In the bud they are still curved inwards.',
      es: 'El número de estambres también es una característica: las rosáceas suelen tener muchos, las labiadas casi siempre cuatro. En el capullo todavía están curvados hacia dentro.'
    },
    bu_staubfaden: { de: 'Staubfaden (Filament)', fr: 'Filet de l’étamine', it: 'Filamento', en: 'Filament', es: 'Filamento' },
    bu_staubfaden_s: {
      de: 'Der Stiel des Staubblatts. Er setzt am Rand des Blütenbechers an und trägt den Staubbeutel.',
      fr: 'Le pied de l’étamine. Il s’insère au bord du réceptacle en coupe et porte l’anthère.',
      it: 'Il gambo dello stame. Si inserisce sul bordo della coppa fiorale e porta l’antera.',
      en: 'The stalk of the stamen. It is attached to the rim of the floral cup and carries the anther.',
      es: 'El pie del estambre. Se inserta en el borde de la copa floral y sostiene la antera.'
    },
    bu_staubfaden_m: {
      de: 'Schau, wo die Staubblätter ansetzen: Bei Rosengewächsen wie der Kirsche stehen sie zusammen mit Kelch und Krone am Rand eines Blütenbechers.',
      fr: 'Regarde où s’insèrent les étamines : chez des Rosacées comme le cerisier, elles se trouvent avec le calice et la corolle au bord d’un réceptacle en coupe.',
      it: 'Guarda dove si inseriscono gli stami: nelle Rosacee come il ciliegio si trovano, insieme a calice e corolla, sul bordo di una coppa fiorale.',
      en: 'Look at where the stamens are attached: in members of the rose family such as the cherry, they sit with sepals and petals on the rim of a floral cup.',
      es: 'Fíjate en dónde se insertan los estambres: en rosáceas como el cerezo están, junto con el cáliz y la corola, en el borde de una copa floral.'
    },
    bu_staubbeutel: { de: 'Staubbeutel (Anthere)', fr: 'Anthère', it: 'Antera', en: 'Anther', es: 'Antera' },
    bu_staubbeutel_s: {
      de: 'Hier reift der Pollen. Ein Staubbeutel hat meist zwei Hälften mit je zwei Pollensäcken. Bei der Kirsche öffnet er sich mit Längsspalten.',
      fr: 'Ici mûrit le pollen. Une anthère a le plus souvent deux moitiés, chacune avec deux sacs polliniques. Chez le cerisier, elle s’ouvre par des fentes longitudinales.',
      it: 'Qui matura il polline. Un’antera ha di solito due metà, ciascuna con due sacche polliniche. Nel ciliegio si apre con fessure longitudinali.',
      en: 'This is where pollen ripens. An anther usually has two halves with two pollen sacs each. In the cherry it opens along lengthwise slits.',
      es: 'Aquí madura el polen. Una antera suele tener dos mitades con dos sacos polínicos cada una. En el cerezo se abre por hendiduras longitudinales.'
    },
    bu_staubbeutel_m: {
      de: 'Bei der Süsskirsche öffnen sich die Staubbeutel kurz nach dem Aufblühen. Danach liegt der Pollen frei und bleibt an Insekten hängen.',
      fr: 'Chez le cerisier doux, les anthères s’ouvrent peu après l’éclosion de la fleur. Le pollen est alors exposé et reste accroché aux insectes.',
      it: 'Nel ciliegio dolce le antere si aprono poco dopo che il fiore è sbocciato. Il polline resta allora esposto e si attacca agli insetti.',
      en: 'In the sweet cherry, the anthers open shortly after the flower does. The pollen is then exposed and clings to insects.',
      es: 'En el cerezo dulce, las anteras se abren poco después de abrirse la flor. El polen queda entonces expuesto y se adhiere a los insectos.'
    },
    bu_pollen: { de: 'Pollen (Blütenstaub)', fr: 'Pollen', it: 'Polline', en: 'Pollen', es: 'Polen' },
    bu_pollen_s: {
      de: 'Ein Korn misst rund vier Hundertstel Millimeter. Kirschpollen reist mit Bienen und Hummeln von Blüte zu Blüte, Graspollen mit dem Wind.',
      fr: 'Un grain mesure environ quatre centièmes de millimètre. Le pollen du cerisier voyage avec les abeilles et les bourdons, celui des graminées avec le vent.',
      it: 'Un granello misura circa quattro centesimi di millimetro. Il polline del ciliegio viaggia con api e bombi, quello delle graminacee con il vento.',
      en: 'A grain measures about four hundredths of a millimetre. Cherry pollen travels from flower to flower with bees and bumblebees, grass pollen with the wind.',
      es: 'Un grano mide unas cuatro centésimas de milímetro. El polen del cerezo viaja con abejas y abejorros, el de las gramíneas con el viento.'
    },
    bu_pollen_m: {
      de: 'Kirschpollen hat drei Längsfurchen mit dünnen Stellen, an denen der Pollenschlauch austreten kann. Im Modell sind die Körner vergrössert, damit man sie erkennt.',
      fr: 'Le pollen du cerisier a trois sillons avec des zones minces par où le tube pollinique peut sortir. Dans le modèle, les grains sont agrandis pour qu’on les distingue.',
      it: 'Il polline del ciliegio ha tre solchi con punti sottili da cui può uscire il tubetto pollinico. Nel modello i granelli sono ingranditi, così si riconoscono.',
      en: 'Cherry pollen has three furrows with thin spots where the pollen tube can emerge. In the model the grains are enlarged so that you can make them out.',
      es: 'El polen del cerezo tiene tres surcos con zonas finas por donde puede salir el tubo polínico. En el modelo los granos están ampliados para que se distingan.'
    },
    bu_stempel: { de: 'Stempel', fr: 'Pistil', it: 'Pistillo', en: 'Pistil', es: 'Pistilo' },
    bu_stempel_s: {
      de: 'Das weibliche Organ der Blüte: oben die Narbe, in der Mitte der Griffel, unten der Fruchtknoten mit den Samenanlagen.',
      fr: 'L’organe femelle de la fleur : en haut le stigmate, au milieu le style, en bas l’ovaire avec les ovules.',
      it: 'L’organo femminile del fiore: in alto lo stigma, al centro lo stilo, in basso l’ovario con gli ovuli.',
      en: 'The female organ of the flower: the stigma at the top, the style in the middle, the ovary with the ovules at the bottom.',
      es: 'El órgano femenino de la flor: arriba el estigma, en el centro el estilo, abajo el ovario con los óvulos.'
    },
    bu_stempel_m: {
      de: 'Bei der Kirsche besteht er aus einem einzigen Fruchtblatt, beim Apfel sind es meist fünf. Man sieht es später der Frucht an: ein Stein in der Kirsche, fünf Kammern im Kerngehäuse des Apfels.',
      fr: 'Chez le cerisier, il est formé d’un unique carpelle, chez le pommier, il y en a le plus souvent cinq. Cela se voit plus tard dans le fruit : un noyau dans la cerise, cinq loges dans le cœur de la pomme.',
      it: 'Nel ciliegio è formato da un unico carpello, nel melo sono per lo più cinque. Si vede più tardi nel frutto: un nocciolo nella ciliegia, cinque logge nel torsolo della mela.',
      en: 'In the cherry it consists of a single carpel, in the apple there are usually five. You can see it later in the fruit: one stone in the cherry, five chambers in the core of the apple.',
      es: 'En el cerezo está formado por un único carpelo, en el manzano suelen ser cinco. Más tarde se ve en el fruto: un hueso en la cereza, cinco cámaras en el corazón de la manzana.'
    },
    bu_narbe: { de: 'Narbe', fr: 'Stigmate', it: 'Stigma', en: 'Stigma', es: 'Estigma' },
    bu_narbe_s: {
      de: 'Das obere Ende des Stempels. Hier bleibt der Pollen haften, nimmt Wasser auf und keimt.',
      fr: 'L’extrémité supérieure du pistil. Ici, le pollen adhère, absorbe de l’eau et germe.',
      it: 'L’estremità superiore del pistillo. Qui il polline aderisce, assorbe acqua e germina.',
      en: 'The upper end of the pistil. Here pollen sticks, takes up water and germinates.',
      es: 'El extremo superior del pistilo. Aquí el polen se adhiere, absorbe agua y germina.'
    },
    bu_narbe_m: {
      de: 'Bei den meisten Süsskirschen kommt eigener Pollen nicht zum Ziel. Er muss von einer anderen, passenden Sorte stammen.',
      fr: 'Chez la plupart des cerisiers doux, leur propre pollen n’arrive pas au but. Il doit venir d’une autre variété compatible.',
      it: 'Nella maggior parte dei ciliegi dolci il proprio polline non arriva a destinazione. Deve provenire da un’altra varietà compatibile.',
      en: 'In most sweet cherries, the tree’s own pollen does not reach its goal. It has to come from another, compatible variety.',
      es: 'En la mayoría de los cerezos dulces, el polen propio no llega a su destino. Tiene que venir de otra variedad compatible.'
    },
    bu_griffel: { de: 'Griffel', fr: 'Style', it: 'Stilo', en: 'Style', es: 'Estilo' },
    bu_griffel_s: {
      de: 'Der schlanke Teil zwischen Narbe und Fruchtknoten. In seinem Inneren wachsen die Pollenschläuche nach unten.',
      fr: 'La partie mince entre le stigmate et l’ovaire. À l’intérieur, les tubes polliniques poussent vers le bas.',
      it: 'La parte sottile tra lo stigma e l’ovario. Al suo interno i tubetti pollinici crescono verso il basso.',
      en: 'The slender part between stigma and ovary. Inside it, the pollen tubes grow downwards.',
      es: 'La parte delgada entre el estigma y el ovario. En su interior, los tubos polínicos crecen hacia abajo.'
    },
    bu_griffel_m: {
      de: 'Bei der Süsskirsche braucht ein Pollenschlauch zwei bis drei Tage bis zum Grund des Griffels. Der violette Schlauch in der Szene gehört zu eigenem Pollen: Bei den meisten Sorten bleibt er unterwegs stecken.',
      fr: 'Chez le cerisier doux, un tube pollinique met deux à trois jours pour atteindre la base du style. Le tube violet de la scène vient du propre pollen de l’arbre : chez la plupart des variétés, il s’arrête en chemin.',
      it: 'Nel ciliegio dolce un tubetto pollinico impiega da due a tre giorni per arrivare alla base dello stilo. Il tubetto viola nella scena viene dal polline della pianta stessa: nella maggior parte delle varietà si ferma lungo il percorso.',
      en: 'In the sweet cherry, a pollen tube takes two to three days to reach the base of the style. The purple tube in the scene comes from the tree’s own pollen: in most varieties it gets stuck on the way.',
      es: 'En el cerezo dulce, un tubo polínico tarda de dos a tres días en llegar a la base del estilo. El tubo violeta de la escena viene del polen del propio árbol: en la mayoría de las variedades se detiene por el camino.'
    },
    bu_fruchtknoten: { de: 'Fruchtknoten', fr: 'Ovaire', it: 'Ovario', en: 'Ovary', es: 'Ovario' },
    bu_fruchtknoten_s: {
      de: 'Er umschliesst die Samenanlagen. Nach der Befruchtung wird er zur Kirsche: Aus seiner Wand entstehen Fruchtfleisch und Stein.',
      fr: 'Il renferme les ovules. Après la fécondation, il devient la cerise : sa paroi donne la chair et le noyau.',
      it: 'Racchiude gli ovuli. Dopo la fecondazione diventa la ciliegia: dalla sua parete si formano la polpa e il nocciolo.',
      en: 'It encloses the ovules. After fertilisation it becomes the cherry: its wall forms the flesh and the stone.',
      es: 'Encierra los óvulos. Tras la fecundación se convierte en la cereza: de su pared se forman la pulpa y el hueso.'
    },
    bu_fruchtknoten_m: {
      de: 'Beim Bestimmen zählt seine Lage: Bei der Kirsche steht er frei im Blütenbecher, beim Apfel ist er mit dem Becher verwachsen.',
      fr: 'Sa position compte pour la détermination : chez le cerisier, il est libre dans la coupe du réceptacle, chez le pommier, il est soudé avec elle.',
      it: 'Per la determinazione conta la sua posizione: nel ciliegio è libero nella coppa fiorale, nel melo è saldato con essa.',
      en: 'Its position matters for identification: in the cherry it stands free in the floral cup, in the apple it is fused with the cup.',
      es: 'Para identificar una planta importa su posición: en el cerezo está libre dentro de la copa floral, en el manzano está soldado a ella.'
    },
    bu_samenanlage: { de: 'Samenanlage', fr: 'Ovule', it: 'Ovulo', en: 'Ovule', es: 'Óvulo' },
    bu_samenanlage_s: {
      de: 'Hier liegt die Eizelle, im dunklen Embryosack. Die Hülle der Samenanlage lässt oben eine kleine Öffnung frei.',
      fr: 'Ici se trouve la cellule femelle, l’oosphère, dans le sac embryonnaire sombre. L’enveloppe de l’ovule laisse une petite ouverture en haut.',
      it: 'Qui si trova la cellula uovo, nel sacco embrionale scuro. L’involucro dell’ovulo lascia in alto una piccola apertura.',
      en: 'The egg cell lies here, in the dark embryo sac. The coat of the ovule leaves a small opening at the top.',
      es: 'Aquí está la célula femenina, la ovocélula, en el saco embrionario oscuro. La cubierta del óvulo deja arriba una pequeña abertura.'
    },
    bu_samenanlage_m: {
      de: 'Bei der Befruchtung verschmilzt eine Spermazelle mit der Eizelle, daraus wird der Keimling. Die zweite verschmilzt mit den beiden Polkernen, daraus wird das Nährgewebe. Zwei Samenanlagen hängen im Fruchtknoten der Kirsche, meist wird eine davon zum Samen.',
      fr: 'Lors de la fécondation, une cellule spermatique fusionne avec l’oosphère et donne l’embryon. La seconde fusionne avec les deux noyaux polaires et donne le tissu nourricier. Deux ovules pendent dans l’ovaire du cerisier ; en général l’un d’eux devient une graine.',
      it: 'Nella fecondazione una cellula spermatica si fonde con la cellula uovo: ne nasce l’embrione. La seconda si fonde con i due nuclei polari: ne nasce il tessuto nutritivo. Nell’ovario del ciliegio pendono due ovuli, di solito uno diventa seme.',
      en: 'At fertilisation, one sperm cell fuses with the egg cell and forms the embryo. The second fuses with the two polar nuclei and forms the nutritive tissue. Two ovules hang in the ovary of the cherry, and usually one of them becomes a seed.',
      es: 'En la fecundación, una célula espermática se une a la ovocélula y forma el embrión. La segunda se une a los dos núcleos polares y forma el tejido nutritivo. En el ovario del cerezo cuelgan dos óvulos, y por lo general uno se convierte en semilla.'
    },
    bu_nektar: { de: 'Blütenbecher mit Nektar', fr: 'Réceptacle et nectar', it: 'Coppa fiorale con nettare', en: 'Floral cup with nectar', es: 'Copa floral con néctar' },
    bu_nektar_s: {
      de: 'Der Blütenboden ist zu einem Becher vertieft. Seine Innenwand gibt Nektar ab, einen zuckerhaltigen Saft, den Bienen sammeln.',
      fr: 'Le réceptacle de la fleur est creusé en coupe. Sa paroi interne libère du nectar, un liquide sucré que les abeilles récoltent.',
      it: 'Il ricettacolo del fiore è incavato a coppa. La sua parete interna libera nettare, un liquido zuccherino che le api raccolgono.',
      en: 'The base of the flower is hollowed into a cup. Its inner wall releases nectar, a sugary liquid that bees collect.',
      es: 'El receptáculo de la flor está ahuecado en forma de copa. Su pared interior libera néctar, un líquido azucarado que recogen las abejas.'
    },
    bu_nektar_m: {
      de: 'Am Rand des Bechers sitzen Kelchblätter, Kronblätter und Staubblätter, in seiner Mitte steht der Fruchtknoten. Der Nektar der Süsskirsche enthält rund 28 bis 55 Prozent Zucker.',
      fr: 'Au bord de la coupe se trouvent les sépales, les pétales et les étamines, au milieu se dresse l’ovaire. Le nectar du cerisier doux contient environ 28 à 55 pour cent de sucre.',
      it: 'Sul bordo della coppa si trovano sepali, petali e stami, al centro sta l’ovario. Il nettare del ciliegio dolce contiene all’incirca dal 28 al 55 per cento di zuccheri.',
      en: 'Sepals, petals and stamens sit on the rim of the cup, and the ovary stands in its centre. The nectar of the sweet cherry contains about 28 to 55 per cent sugar.',
      es: 'En el borde de la copa están los sépalos, los pétalos y los estambres; en el centro se encuentra el ovario. El néctar del cerezo dulce contiene aproximadamente entre un 28 y un 55 por ciento de azúcar.'
    },

    bu_q1: {
      de: 'Süsskirsche, Blüte und Befruchtung: Fruit Development in Sweet Cherry, Plants 2022, 11, 1531',
      fr: 'Cerisier doux, fleur et fécondation : Fruit Development in Sweet Cherry, Plants 2022, 11, 1531',
      it: 'Ciliegio dolce, fiore e fecondazione: Fruit Development in Sweet Cherry, Plants 2022, 11, 1531',
      en: 'Sweet cherry, flower and fertilisation: Fruit Development in Sweet Cherry, Plants 2022, 11, 1531',
      es: 'Cerezo dulce, flor y fecundación: Fruit Development in Sweet Cherry, Plants 2022, 11, 1531'
    },
    bu_q2: {
      de: 'Merkmale: Flora of North America, Prunus avium; Universität Konstanz und KIT, Skripte zu den Rosengewächsen',
      fr: 'Caractères : Flora of North America, Prunus avium ; Université de Constance et KIT, polycopiés sur les Rosacées',
      it: 'Caratteri: Flora of North America, Prunus avium; Università di Costanza e KIT, dispense sulle Rosacee',
      en: 'Features: Flora of North America, Prunus avium; University of Konstanz and KIT, course notes on the rose family',
      es: 'Características: Flora of North America, Prunus avium; Universidad de Constanza y KIT, apuntes sobre las rosáceas'
    },
    bu_q3: {
      de: 'Pollenkorn: PalDat, Prunus avium. Weg des Pollenschlauchs: Zheng u. a. 2018, Int. J. Mol. Sci. 19, 3529',
      fr: 'Grain de pollen : PalDat, Prunus avium. Trajet du tube pollinique : Zheng et al. 2018, Int. J. Mol. Sci. 19, 3529',
      it: 'Granello di polline: PalDat, Prunus avium. Percorso del tubetto pollinico: Zheng et al. 2018, Int. J. Mol. Sci. 19, 3529',
      en: 'Pollen grain: PalDat, Prunus avium. Path of the pollen tube: Zheng et al. 2018, Int. J. Mol. Sci. 19, 3529',
      es: 'Grano de polen: PalDat, Prunus avium. Recorrido del tubo polínico: Zheng et al. 2018, Int. J. Mol. Sci. 19, 3529'
    }
  });
})();
