/* GreenScan · Atelier · Szene „Der Pilz" (pilz)
 *
 * Ein MODELLPILZ auf einem Stueck Waldboden, rund 16 cm Bildbreite. Er gleicht absichtlich keiner Art: Farben und Zusammenstellung
 * sind erfunden, damit alle Merkmale an EINEM Koerper zu sehen sind (Hutformen, vier Arten von Unterseite, Huellen, Ring, Scheide).
 * Der Text sagt in jeder Sprache: Das Modell ersetzt keine Bestimmung, ueber die Geniessbarkeit entscheidet nur die Pilzkontrolle.
 *
 * Bauweise:
 *   - Der Fruchtkoerper ist EINE Rechnung: ein Hutprofil P(u) (Scheitel → Rand) aus fuenf Formen und einer geschlossenen Jugendform,
 *     gemischt nach Gewichten. Daraus folgen Fleisch (F = P − n·Dicke), Unterseite, Stielansatz, Huellen. `forme()` schreibt alle
 *     Geometrien neu in vorhandene Felder — nur wenn sich ein Wert bewegt hat. So stimmt jede Kombination der Regler.
 *   - Lamellen, Leisten und Stacheln sind je drei InstancedMeshes (ganze, halbe, viertel Reihen): EINE kleine Geometrie in der
 *     Ebene (Radius, Hoehe), um die Achse vervielfacht. Sie folgt dem Hutprofil, weil sie aus ihm gerechnet wird.
 *   - Laengsschnitt: eine Ebene z = c wandert wie ein Messer von vorn bis zur Achse. Jedes Material verwirft, was davor liegt;
 *     in der Achse liegen echte Schnittflaechen (Fleisch, Stiel, Roehrenschicht, Huellen), der Boden weicht mit zurueck.
 *
 * Fachlich (Lehrbuch): Gesamthuelle (Velum universale) umschliesst den jungen Fruchtkoerper; ihre Reste sind Scheide (Volva) und
 * Flocken auf dem Hut. Die Teilhuelle (Velum partiale) spannt vom Hutrand zum Stiel und bleibt als Ring zurueck. Die Fruchtschicht
 * (Hymenium) sitzt auf Lamellen, in Roehren, auf Leisten oder Stacheln. Der Fruchtkoerper ist nur ein Teil des Pilzes: das Myzel
 * lebt im Boden.
 */
(function () {
  'use strict';
  var A = window.GSAtelier;
  if (!A) return;

  A.szene({
    id: 'pilz', reihe: 'pilz', breite: 0.16, flaechen: ['blatt', 'boden', 'faser', 'pilzhaut'],
    titel: 'pi_titel', satz: 'pi_satz', mehr: 'pi_mehr', quellen: ['pi_q1', 'pi_q2', 'pi_q3'],

    baue: function (w) {
      var T = w.THREE, H = w.H, g = w.gruppe, q = w.q, st = q.stufe;
      var PI = Math.PI, TAU = PI * 2, i, j, k;
      function V(x, y, z) { return new T.Vector3(x, y, z); }
      function sm(a, b, x) { x = (x - a) / (b - a); x = x < 0 ? 0 : x > 1 ? 1 : x; return x * x * (3 - 2 * x); }
      function pick(a) { return a[st]; }

      /* ---------- 1 · Masse (1 Einheit ≈ 2,6 cm) ---------- */
      var M = {
        zf: 0.2,                                   // hier ist der Boden vorn aufgeschnitten
        Lmin: 0.22, Lmax: 1.72,                    // Stiellaenge: Ei … ausgewachsen
        rB: 0.31, yB: -0.02, tB: 0.3,              // Knolle: Radius, Mitte, Tiefe nach unten
        neig: 0.17,                                // so weit neigt sich der Stiel oben zur Seite
        eiA: 0.385, eiB: 0.62, eiY: 0.25,          // Gesamthuelle als Ei: Halbachsen und Mitte
        cFern: 1.35, cNah: 0.004                   // Schnittebene: aus … in der Achse
      };
      var NU = pick([16, 22, 30]), NF = pick([8, 11, 15]), NT = pick([40, 56, 72]), NS = pick([18, 26, 36]);
      var FORMEN = ['gewoelbt', 'kegelig', 'flach', 'trichter', 'gebuckelt'], UNTER = ['lamellen', 'roehren', 'leisten', 'stacheln'];

      /* Unregelmaessigkeit rund um die Achse: reine Streckung, damit Hut, Lamellen und Stiel zusammenpassen */
      function irr(a) { return 1 + 0.03 * Math.sin(2 * a + 0.7) + 0.017 * Math.sin(3 * a + 2.1) + 0.008 * Math.sin(5 * a + 0.3); }
      var cosT = new Float32Array(NT + 1), sinT = new Float32Array(NT + 1), irrT = new Float32Array(NT + 1);
      for (j = 0; j <= NT; j++) { var th = j / NT * TAU; cosT[j] = Math.cos(th); sinT[j] = Math.sin(th); irrT[j] = irr(th); }
      var irr0 = irr(0), irrPi = irr(PI);

      /* ---------- 2 · Schnitt: jedes Material verwirft, was vor der Ebene liegt ---------- */
      var uSchnitt = { value: new T.Vector2(0, M.cFern) };
      function schnitt(m) {
        var alt = m.onBeforeCompile, altKey = m.customProgramCacheKey, hatte = !!(m.userData && m.userData.gsFlick);
        m.onBeforeCompile = function (sh, r) {
          if (hatte && alt) alt.call(m, sh, r);
          sh.uniforms.gpSchnitt = uSchnitt;
          sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying float gpZ;')
            .replace('#include <project_vertex>', '#include <project_vertex>\nvec4 gpW = vec4( transformed, 1.0 );\n#ifdef USE_INSTANCING\ngpW = instanceMatrix * gpW;\n#endif\ngpZ = ( modelMatrix * gpW ).z;');
          sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float gpZ;\nuniform vec2 gpSchnitt;')
            .replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\nif ( gpSchnitt.x > 0.5 && gpZ > gpSchnitt.y ) discard;');
        };
        m.customProgramCacheKey = function () { return (hatte && altKey ? altKey.call(m) : '') + '|gp'; };
        m.needsUpdate = true;
        return m;
      }
      var RAND = { mitte: [0, -0.95], halb: [1.45, 0.95], weich: 0.95 };
      function aus(m) { return H.rand(m, RAND); }

      /* ---------- 3 · Drehgitter: Reihen (entlang des Profils) × Spalten (rund um die Achse) ---------- */
      /** Legt ein Gitter an; Orte und Normalen werden spaeter geschrieben. opt: { uv: [mu, mv], farbe: function (a, j, c) } */
      function dreh(R, C, opt) {
        opt = opt || {};
        var n = R * (C + 1), pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), uv = new Float32Array(n * 2), idx = [], a, b, o;
        var mu = (opt.uv || [1, 1])[0], mv = (opt.uv || [1, 1])[1];
        for (a = 0; a < R; a++) for (b = 0; b <= C; b++) { o = a * (C + 1) + b; uv[o * 2] = b / C * mu; uv[o * 2 + 1] = a / (R - 1) * mv; }
        for (a = 0; a < R - 1; a++) for (b = 0; b < C; b++) { o = a * (C + 1) + b; idx.push(o, o + 1, o + C + 1, o + 1, o + C + 2, o + C + 1); }
        var geo = new T.BufferGeometry();
        geo.setAttribute('position', new T.BufferAttribute(pos, 3).setUsage(T.DynamicDrawUsage));
        geo.setAttribute('normal', new T.BufferAttribute(nor, 3).setUsage(T.DynamicDrawUsage));
        geo.setAttribute('uv', new T.BufferAttribute(uv, 2));
        if (opt.farbe) {
          var col = new Float32Array(n * 3), c = new T.Color();
          for (a = 0; a < R; a++) for (b = 0; b <= C; b++) { o = a * (C + 1) + b; c.setRGB(1, 1, 1); opt.farbe(a, b, c); col[o * 3] = c.r; col[o * 3 + 1] = c.g; col[o * 3 + 2] = c.b; }
          geo.setAttribute('color', new T.BufferAttribute(col, 3));
        }
        geo.setIndex(idx);
        geo.boundingSphere = new T.Sphere(V(0, 1, 0), 4);
        return { geo: geo, pos: pos, nor: nor, R: R, C: C };
      }
      /** Eine Reihe als Kreis um die Achse: Radius r, Hoehe y, Achse bei x0. */
      function reihe(dg, a, r, y, x0) {
        var p = dg.pos, o = a * (dg.C + 1) * 3, b, rr, C = dg.C, sch = NT / C;
        for (b = 0; b <= C; b++) { rr = r * irrT[b * sch]; p[o] = x0 + rr * cosT[b * sch]; p[o + 1] = y; p[o + 2] = rr * sinT[b * sch]; o += 3; }
      }
      /** Normalen aus den Nachbarn (rund um die Achse ohne Naht), danach an die Grafikkarte melden. */
      function fertig(dg) {
        var p = dg.pos, n = dg.nor, R = dg.R, C = dg.C, W = C + 1, a, b, o, o2, am, ap, bm, bp, ux, uy, uz, vx, vy, vz, nx, ny, nz, l;
        for (a = 0; a < R; a++) {
          am = a > 0 ? a - 1 : a; ap = a < R - 1 ? a + 1 : a;
          for (b = 0; b <= C; b++) {
            bm = b > 0 ? b - 1 : C - 1; bp = b < C ? b + 1 : 1;
            o = (ap * W + b) * 3; o2 = (am * W + b) * 3; ux = p[o] - p[o2]; uy = p[o + 1] - p[o2 + 1]; uz = p[o + 2] - p[o2 + 2];
            o = (a * W + bp) * 3; o2 = (a * W + bm) * 3; vx = p[o] - p[o2]; vy = p[o + 1] - p[o2 + 1]; vz = p[o + 2] - p[o2 + 2];
            nx = vy * uz - vz * uy; ny = vz * ux - vx * uz; nz = vx * uy - vy * ux; l = Math.sqrt(nx * nx + ny * ny + nz * nz);
            o = (a * W + b) * 3;
            if (l < 1e-9) { n[o] = 0; n[o + 1] = 0; n[o + 2] = 0; } else { n[o] = nx / l; n[o + 1] = ny / l; n[o + 2] = nz / l; }
          }
        }
        /* Reihen auf der Achse (Radius 0) haben keine eigene Richtung: sie nehmen die der Nachbarreihe */
        for (a = 0; a < R; a += R - 1) {
          o = a * W * 3; if (n[o] !== 0 || n[o + 1] !== 0 || n[o + 2] !== 0) continue;
          o2 = (a === 0 ? 1 : R - 2) * W * 3;
          for (b = 0; b <= C; b++) { n[o + b * 3] = 0; n[o + b * 3 + 1] = n[o2 + b * 3 + 1] >= 0 ? 1 : -1; n[o + b * 3 + 2] = 0; }
        }
        dg.geo.attributes.position.needsUpdate = true; dg.geo.attributes.normal.needsUpdate = true;
      }

      /* ---------- 4 · Zustand: Gewichte gleiten auf ihre Ziele zu ---------- */
      var Z = {
        wf: new Float32Array(5), zf: new Float32Array(5), wu: new Float32Array(4), zu: new Float32Array(4),
        e: 1, eZ: 1, c: M.cFern, cZ: M.cFern, zwang: false, schalter: false, neu: true, stufe: -1,
        erstH: true, erstU: true, erstE: true, erstS: true, sporen: 0
      };
      Z.wf[0] = Z.zf[0] = 1; Z.wu[0] = Z.zu[0] = 1;

      /* Abgeleitete Groessen (setzt forme) */
      var G = { o: 1, L: 1.7, Rb: 0.3, thS: 1, dS: 1, flare: 0, att: 0.1, dec: 0, hang: 1, phiR: PI / 2, offen: 1, capX: 0, capY: 1.7, neig: 0, cs: 1, sn: 0, iS: 2, iE: NU - 0.3, Rm: 1, yU: 0, unterHell: 0, sporY: 1.4 };

      /* Profilfelder */
      var U = new Float32Array(NU + 1), Pr = new Float32Array(NU + 1), Py = new Float32Array(NU + 1), Nr = new Float32Array(NU + 1), Ny = new Float32Array(NU + 1),
        Fr = new Float32Array(NU + 1), Fy = new Float32Array(NU + 1);
      for (i = 0; i <= NU; i++) U[i] = 1 - Math.pow(1 - i / NU, 1.3);
      var pr = 0, py = 0, qr = 0, qy = 0, qnr = 0, qny = 0;                 // Zwischenwerte (statt Rueckgabe-Objekten)

      /** Hutform k an der Stelle u (0 Scheitel … 1 Rand) → pr, py. Hoehe 0 = Stielspitze. */
      function formP(kf, u) {
        var a, s;
        if (kf === 0) { a = 1.22; pr = Math.sin(a * u) / Math.sin(a); py = 0.5 * (Math.cos(a * u) - Math.cos(a)) / (1 - Math.cos(a)); }
        else if (kf === 1) { pr = 0.8 * Math.pow(u, 0.94); s = Math.sqrt(u * u + 0.03); py = 0.92 * (1 - (s - 0.1732) / 0.8417) + 0.03 * Math.pow(u, 6); }
        else if (kf === 2) { pr = 1.1 * u; py = 0.17 * (1 - Math.pow(u, 3.4)); }
        else if (kf === 3) { pr = 1.05 * u; py = -0.2 + 0.52 * Math.pow(u, 1.3) - 0.12 * Math.pow(u, 7); }
        else { pr = 1.07 * u; py = 0.2 * (1 - u * u * u) + 0.2 * Math.exp(-(u / 0.2) * (u / 0.2)); }
      }
      var TH_A = [0.24, 0.12, 0.15, 0.13, 0.15], TH_U = [0, 0.12, 0, 0, 0.2];                    // Fleischdicke: flaechig, Buckel
      var FLARE = [0.012, 0.01, 0.03, 0.11, 0.02], ATT = [0.1, 0.3, 0.85, 1, 0.4], DEC = [0, 0, 0.03, 0.36, 0];

      /** Radius des Stiels in der Hoehe y (Welt): unten die Knolle, oben leicht verjuengt, unter dem Hut ein kleiner Kragen. */
      function rSt(y) {
        var r0 = 0.15 - 0.028 * H.klemm(y / 1.7, 0, 1) + G.flare * Math.exp(-Math.max(0, G.yU - y) / 0.2), d;
        if (y >= M.yB) { d = (y - M.yB) / 0.2; return r0 + (M.rB - r0) * Math.exp(-d * d); }
        d = (M.yB - y) / M.tB; return d >= 1 ? 1e-4 : M.rB * Math.sqrt(1 - d * d);
      }
      function achse(y) { return M.neig * Math.pow(Math.max(0, y) / M.Lmax, 1.7); }
      /** Unterseite des Hutfleischs an der (gebrochenen) Stelle fi → qr, qy, qnr, qny */
      function probe(fi) {
        if (fi < 0) fi = 0; if (fi > NU) fi = NU;
        var i0 = Math.floor(fi); if (i0 >= NU) i0 = NU - 1;
        var f = fi - i0;
        qr = Fr[i0] + (Fr[i0 + 1] - Fr[i0]) * f; qy = Fy[i0] + (Fy[i0 + 1] - Fy[i0]) * f;
        qnr = Nr[i0] + (Nr[i0 + 1] - Nr[i0]) * f; qny = Ny[i0] + (Ny[i0 + 1] - Ny[i0]) * f;
      }

      /* ---------- 5 · Stoffe (Materialien). Farben sind Modellfarben: kein Rot mit weissen Punkten, kein Weiss ---------- */
      var cT = new T.Color(), cA = new T.Color(), cB = new T.Color(), cC = new T.Color();
      var hutMat = schnitt(H.haut({ art: 'pilzhaut', farbe: '#ffffff', ecken: true, rau: 0.22, mass: [2, 1], relief: 0.005, glanz: 0.9 }));
      var stielMat = schnitt(H.haut({ art: 'faser', farbe: '#ffffff', ecken: true, rau: 0.8, mass: [3, 1.6], relief: 0.02, glanz: 0.4 }));
      var lamMat = schnitt(H.haut({ art: null, farbe: '#ffffff', ecken: true, rau: 0.85, leuchten: '#5a3c28', leuchtkraft: 0.1, glanz: 0.2 }));
      var leistMat = schnitt(H.haut({ art: null, farbe: '#ffffff', ecken: true, rau: 0.8, leuchten: '#6a5136', leuchtkraft: 0.3, glanz: 0.25 }));
      var stachMat = schnitt(H.haut({ art: null, farbe: '#ffffff', ecken: true, rau: 0.8, leuchten: '#6a563c', leuchtkraft: 0.36, glanz: 0.25 }));
      var huellMat = schnitt(H.haut({ art: 'pilzhaut', farbe: '#8c7650', rau: 0.9, mass: [2, 1], relief: 0.025, doppelt: true, glanz: 0.2 }));
      var ringMat = schnitt(H.haut({ art: 'faser', farbe: '#b09a70', rau: 0.9, mass: [3, 1.6], relief: 0.015, doppelt: true, glanz: 0.25, leuchten: '#5a4a34', leuchtkraft: 0.18 }));
      var flockMat = schnitt(H.haut({ art: 'pilzhaut', farbe: '#a08a5c', rau: 0.96, mass: [2, 1], relief: 0.03, glanz: 0.15 }));
      var fleischMat = schnitt(H.haut({ art: 'pilzhaut', farbe: '#ffffff', ecken: true, rau: 0.92, mass: [2, 1], relief: 0.006, doppelt: true, glanz: 0.12 }));
      var stielSchnMat = schnitt(H.haut({ art: 'faser', farbe: '#ffffff', ecken: true, rau: 0.9, mass: [3, 1.6], relief: 0.012, doppelt: true, glanz: 0.15 }));
      var deckel = schnitt(new T.MeshBasicMaterial({ color: new T.Color('#9c8d72'), side: T.BackSide }));          // waehrend das Messer wandert: Blick auf festes Fleisch

      /* Poren: ein kleines gerechnetes Bild (dunkle Loecher, helle Waende), kachelbar */
      var porenTex = (function () {
        var N = st === 0 ? 128 : 256, c = document.createElement('canvas'), z = H.zufall(88), n = 5, cx = [], cy = [], a, b, d, x, y, e, m;
        c.width = c.height = N;
        for (a = 0; a < n * n; a++) { cx.push((a % n + 0.25 + z() * 0.5) / n); cy.push((Math.floor(a / n) + 0.25 + z() * 0.5) / n); }
        var ctx = c.getContext('2d'), bild = ctx.createImageData(N, N), o = 0;
        for (y = 0; y < N; y++) for (x = 0; x < N; x++) {
          d = 9;
          for (a = 0; a < n * n; a++) { e = Math.abs(x / N - cx[a]); if (e > 0.5) e = 1 - e; m = Math.abs(y / N - cy[a]); if (m > 0.5) m = 1 - m; b = e * e + m * m; if (b < d) d = b; }
          d = Math.sqrt(d) * n; m = Math.round(255 * (0.2 + 0.8 * sm(0.2, 0.47, d)));
          bild.data[o++] = m; bild.data[o++] = m; bild.data[o++] = m; bild.data[o++] = 255;
        }
        ctx.putImageData(bild, 0, 0);
        var t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.encoding = T.sRGBEncoding; t.anisotropy = 4; t.repeat.set(1, 1);
        return t;
      })();
      var porenMat = st === 0
        ? new T.MeshLambertMaterial({ color: new T.Color('#a08a3c'), map: porenTex })
        : new T.MeshStandardMaterial({ color: new T.Color('#a08a3c'), map: porenTex, bumpMap: porenTex, bumpScale: 0.02, roughness: 0.85, metalness: 0 });
      porenMat.emissive = new T.Color('#6a5a30'); porenMat.emissiveIntensity = 0.3; schnitt(porenMat);
      var roehrSchnMat = schnitt(H.haut({ art: 'faser', farbe: '#9a8444', rau: 0.9, mass: [3, 1.6], relief: 0.02, doppelt: true, glanz: 0.15 }));

      /* ---------- 6 · Hut: Huthaut oben, Fleischunterseite unten — ein geschlossener Koerper ---------- */
      var hutGrp = new T.Group(); g.add(hutGrp);
      var zHut = H.zufall(31);
      var streif = new Float32Array(NT + 1); for (j = 0; j <= NT; j++) streif[j] = zHut(); streif[NT] = streif[0];
      var RH = NU + 1 + NF + 1;
      var hut = dreh(RH, NT, {
        uv: [2, 1],
        farbe: function (a, b, c) {
          if (a > NU) { c.set('#2a1e16'); return; }                                         // Unterseite: helles Fleisch
          var u = U[a], th = b / NT * TAU, n1 = H.wolke(Math.cos(th) * u * 2.4 + 3, Math.sin(th) * u * 2.4, 1.7, 3);
          cA.set('#090818'); cB.set('#1b1838'); cC.set('#4d4a6c');
          c.copy(cA).lerp(cB, sm(0.05, 0.6, u)).lerp(cC, sm(0.62, 1, u) * 0.85);
          c.multiplyScalar(0.9 + 0.22 * n1 + (u > 0.55 ? (streif[b] - 0.5) * 0.22 * sm(0.55, 0.95, u) : 0));
        }
      });
      var hutMesh = new T.Mesh(hut.geo, hutMat); hutMesh.castShadow = true; hutGrp.add(hutMesh);
      var hutDeckel = new T.Mesh(hut.geo, deckel); hutGrp.add(hutDeckel);

      /* ---------- 7 · Stiel mit Knolle (Reihen von oben nach unten) ---------- */
      var stiel = dreh(NS + 1, NT, {
        uv: [1, 1],
        farbe: function (a, b, c) {
          var t = a / NS, n1 = H.wolke(b / NT * 9, t * 6, 4.4, 2);
          cA.set('#b9a27c'); cB.set('#9c8062'); cC.set('#6e573c');
          c.copy(cA).lerp(cB, sm(0.25, 0.7, t) * (0.5 + 0.5 * n1)).lerp(cC, sm(0.8, 1, t) * 0.7);
          c.multiplyScalar(0.95 + 0.1 * n1);
        }
      });
      var stielMesh = new T.Mesh(stiel.geo, stielMat); stielMesh.castShadow = true; stielMesh.receiveShadow = true; g.add(stielMesh);
      var stielDeckel = new T.Mesh(stiel.geo, deckel); g.add(stielDeckel);
      var stielY = new Float32Array(NS + 1);

      /* ---------- 8 · Unterseite: Reihen in der Ebene (Radius, Hoehe), rund um die Achse vervielfacht ---------- */
      var dummy = new T.Object3D(), m1 = new T.Matrix4(), m2 = new T.Matrix4(), m3 = new T.Matrix4(), farb = new T.Color();
      /** Eine Platte (Lamelle oder Leiste): Spalten von innen nach aussen, je vier Ecken (oben/unten, zwei Seiten). */
      function platteGeo(NB, hell, dunkel) {
        var n = (NB + 1) * 4, pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), col = new Float32Array(n * 3), idx = [], c, o;
        cA.set(dunkel); cB.set(hell);
        for (c = 0; c <= NB; c++) {
          o = c * 12;
          nor[o + 1] = -0.55; nor[o + 2] = 0.83; nor[o + 4] = -0.85; nor[o + 5] = 0.53; nor[o + 7] = -0.55; nor[o + 8] = -0.83; nor[o + 10] = -0.85; nor[o + 11] = -0.53;
          col[o] = cA.r; col[o + 1] = cA.g; col[o + 2] = cA.b; col[o + 3] = cB.r; col[o + 4] = cB.g; col[o + 5] = cB.b;
          col[o + 6] = cA.r; col[o + 7] = cA.g; col[o + 8] = cA.b; col[o + 9] = cB.r; col[o + 10] = cB.g; col[o + 11] = cB.b;
          if (c < NB) { o = c * 4; idx.push(o, o + 1, o + 4, o + 1, o + 5, o + 4, o + 2, o + 6, o + 3, o + 3, o + 6, o + 7); }
        }
        var geo = new T.BufferGeometry();
        geo.setAttribute('position', new T.BufferAttribute(pos, 3).setUsage(T.DynamicDrawUsage));
        geo.setAttribute('normal', new T.BufferAttribute(nor, 3)); geo.setAttribute('color', new T.BufferAttribute(col, 3));
        geo.setIndex(idx); geo.boundingSphere = new T.Sphere(V(0, 0, 0), 3);
        return geo;
      }
      /** Reihen rund um die Achse. lagen: Plaetze in Achteln des Abstands zweier ganzer Reihen (keine liegt in der Schnittebene). */
      function rundum(geo, mat, N, lagen, zf, streu) {
        var m = new T.InstancedMesh(geo, mat, N * lagen.length), n, l, a, o = 0, wk = new Float32Array(N * lagen.length);
        for (n = 0; n < N; n++) for (l = 0; l < lagen.length; l++) {
          a = (n + lagen[l] / 8 + (zf() - 0.5) * streu) / N * TAU; wk[o] = a;
          dummy.position.set(0, 0, 0); dummy.rotation.set(0, -a, 0); dummy.scale.set(irr(a), 1, 1); dummy.updateMatrix(); m.setMatrixAt(o, dummy.matrix);
          farb.setScalar(0.9 + zf() * 0.16); m.setColorAt(o, farb); o++;
        }
        m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true; m.frustumCulled = false; m.userData.winkel = wk;
        hutGrp.add(m); return m;
      }
      function plattenArt(o) {
        var zf = H.zufall(o.samen), t;
        o.stufen = [{ s0: 0, lagen: [1.5], nb: o.nb }, { s0: o.s1, lagen: [5.5], nb: Math.max(4, Math.round(o.nb * 0.6)) }, { s0: o.s2, lagen: [3.5, 7.5], nb: Math.max(3, Math.round(o.nb * 0.4)) }];
        for (t = 0; t < 3; t++) {
          var s = o.stufen[t]; s.geo = platteGeo(s.nb, o.hell, o.dunkel); s.pos = s.geo.attributes.position.array;
          s.mesh = rundum(s.geo, o.mat, o.N, s.lagen, zf, o.streu);
        }
        return o;
      }
      var lam = plattenArt({ N: pick([56, 72, 90]), nb: pick([8, 11, 14]), s1: 0.42, s2: 0.7, D: 0.175, tw: 0.0065, bw: 0.0006, mat: lamMat, hell: '#a88e68', dunkel: '#2e2018', samen: 5, streu: 0.12 });
      var lei = plattenArt({ N: pick([22, 26, 30]), nb: pick([8, 10, 12]), s1: 0.36, s2: 0.62, D: 0.05, tw: 0.03, bw: 0.011, mat: leistMat, hell: '#b89a5c', dunkel: '#4a3820', samen: 7, streu: 0.25 });

      /* Stacheln: je Reihe eine Kette kleiner Kegel */
      var NK = st === 0 ? 4 : 5;
      function stachelGeo(n) {
        var pos = new Float32Array(n * (NK + 1) * 3), nor = new Float32Array(n * (NK + 1) * 3), col = new Float32Array(n * (NK + 1) * 3), idx = [], c, a, o, b;
        cA.set('#5e4a30'); cB.set('#c4ac80');
        for (c = 0; c < n; c++) {
          b = c * (NK + 1);
          for (a = 0; a < NK; a++) {
            o = (b + a) * 3; nor[o] = Math.cos(a / NK * TAU); nor[o + 1] = -0.2; nor[o + 2] = Math.sin(a / NK * TAU);
            col[o] = cA.r; col[o + 1] = cA.g; col[o + 2] = cA.b; idx.push(b + a, b + (a + 1) % NK, b + NK);
          }
          o = (b + NK) * 3; nor[o + 1] = -1; col[o] = cB.r; col[o + 1] = cB.g; col[o + 2] = cB.b;
        }
        var geo = new T.BufferGeometry();
        geo.setAttribute('position', new T.BufferAttribute(pos, 3).setUsage(T.DynamicDrawUsage));
        geo.setAttribute('normal', new T.BufferAttribute(nor, 3)); geo.setAttribute('color', new T.BufferAttribute(col, 3));
        geo.setIndex(idx); geo.boundingSphere = new T.Sphere(V(0, 0, 0), 3);
        return geo;
      }
      var sta = { N: pick([28, 36, 44]), stufen: [{ s0: 0.03, lagen: [1.5], n: pick([14, 17, 20]) }, { s0: 0.5, lagen: [5.5], n: pick([7, 9, 10]) }, { s0: 0.75, lagen: [3.5, 7.5], n: pick([4, 5, 5]) }] };
      (function () {
        var zf = H.zufall(9), t, s, c;
        for (t = 0; t < 3; t++) {
          s = sta.stufen[t]; s.geo = stachelGeo(s.n); s.pos = s.geo.attributes.position.array; s.lang = new Float32Array(s.n);
          for (c = 0; c < s.n; c++) s.lang[c] = 0.75 + zf() * 0.5;
          s.mesh = rundum(s.geo, stachMat, sta.N, s.lagen, zf, 0.3);
        }
      })();

      /* Roehren: eine Schicht unter dem Hut, unten die Poren */
      var NP = pick([10, 14, 18]);
      var roehr = dreh(NP + 3, NT, { uv: [1, 1] });
      (function () {                                                    // Poren rund: Wiederholung rundum und nach aussen
        var uv = roehr.geo.attributes.uv.array, a, b, o;
        for (a = 0; a < NP + 3; a++) for (b = 0; b <= NT; b++) { o = (a * (NT + 1) + b) * 2; uv[o] = b / NT * 16; uv[o + 1] = Math.min(1, Math.max(0, (a - 1) / NP)) * 3.2; }
      })();
      var roehrMesh = new T.Mesh(roehr.geo, porenMat); hutGrp.add(roehrMesh);

      /* ---------- 9 · Huellen: Flocken auf dem Hut, Teilhuelle/Ring, Gesamthuelle/Scheide ---------- */
      var NFL = 44, flockU = new Float32Array(NFL), flockT = new Float32Array(NFL), flockG = new Float32Array(NFL), zFl = H.zufall(17);
      var flockGeo = H.verforme(H.lege(new T.IcosahedronGeometry(1, st === 0 ? 0 : 1), 0, 0.1, 0, 1, 0.3, 1), 0.22, 1.6, 3);
      flockGeo.computeVertexNormals();
      var flocken = new T.InstancedMesh(flockGeo, flockMat, NFL); flocken.frustumCulled = false; flocken.castShadow = true; hutGrp.add(flocken);
      for (i = 0; i < NFL; i++) {
        flockU[i] = 0.04 + 0.8 * Math.pow((i + 0.5) / NFL, 0.75); flockT[i] = i * 2.39996 + (zFl() - 0.5) * 0.5; flockG[i] = (0.036 + zFl() * 0.05) * (1.15 - 0.4 * flockU[i]);
        farb.setScalar(0.88 + zFl() * 0.2); flocken.setColorAt(i, farb);
      }
      flocken.instanceColor.needsUpdate = true;
      var vAuf = V(0, 1, 0), vN = V(0, 1, 0);
      /* Tau auf der Huthaut (nur wo es Glanzlichter gibt) */
      var NTA = st === 0 ? 0 : (st === 1 ? 36 : 64), tau = null, tauU = new Float32Array(NTA), tauT = new Float32Array(NTA), tauG = new Float32Array(NTA);
      if (NTA) {
        var tauMat = schnitt(new T.MeshStandardMaterial({ color: new T.Color('#e8f2ff'), roughness: 0.04, metalness: 0, transparent: true, opacity: 0.2, depthWrite: false }));
        tauMat.envMapIntensity = 4;
        tau = new T.InstancedMesh(H.lege(new T.SphereGeometry(1, 8, 5), 0, 0.35, 0, 1, 0.62, 1), tauMat, NTA); tau.frustumCulled = false; tau.renderOrder = 3; hutGrp.add(tau);
        for (i = 0; i < NTA; i++) { tauU[i] = 0.12 + 0.84 * Math.sqrt(zFl()); tauT[i] = zFl() * TAU; tauG[i] = 0.008 + 0.02 * zFl() * zFl(); }
      }

      var NRI = pick([6, 8, 10]);
      var ring = dreh(NRI + 1, NT, { uv: [3, 1] });
      var ringMesh = new T.Mesh(ring.geo, ringMat); ringMesh.castShadow = true; ringMesh.receiveShadow = true; hutGrp.add(ringMesh);
      var ringLappen = new Float32Array(NT + 1); for (j = 0; j <= NT; j++) ringLappen[j] = 0.5 + 0.5 * H.wolke(Math.cos(j / NT * TAU) * 2.2, Math.sin(j / NT * TAU) * 2.2, 8.1, 3);

      var NH = pick([10, 14, 20]);
      var huelle = dreh(NH + 1, NT, { uv: [1, 1] });
      var huellMesh = new T.Mesh(huelle.geo, huellMat); huellMesh.castShadow = true; huellMesh.receiveShadow = true; g.add(huellMesh);
      var huellLappen = new Float32Array(NT + 1); for (j = 0; j <= NT; j++) huellLappen[j] = H.wolke(Math.cos(j / NT * TAU) * 1.7 + 5, Math.sin(j / NT * TAU) * 1.7, 2.2, 3);

      /* ---------- 10 · Schnittflaechen in der Achse (z knapp vor 0) ---------- */
      /** Streifen aus `reihen` Punktreihen mit je `quer` Punkten; faerbe(a, k, c). */
      function flaeche(reihen, quer, mat, faerbe) {
        var n = reihen * quer, pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), uv = new Float32Array(n * 2), col = new Float32Array(n * 3), idx = [], a, b, o, c = new T.Color();
        for (a = 0; a < reihen; a++) for (b = 0; b < quer; b++) {
          o = a * quer + b; nor[o * 3 + 2] = 1; c.setRGB(1, 1, 1); if (faerbe) faerbe(a, b, c); col[o * 3] = c.r; col[o * 3 + 1] = c.g; col[o * 3 + 2] = c.b;
          if (a < reihen - 1 && b < quer - 1) idx.push(o, o + 1, o + quer, o + 1, o + quer + 1, o + quer);
        }
        var geo = new T.BufferGeometry();
        geo.setAttribute('position', new T.BufferAttribute(pos, 3).setUsage(T.DynamicDrawUsage)); geo.setAttribute('normal', new T.BufferAttribute(nor, 3));
        geo.setAttribute('uv', new T.BufferAttribute(uv, 2).setUsage(T.DynamicDrawUsage)); geo.setAttribute('color', new T.BufferAttribute(col, 3));
        geo.setIndex(idx); geo.boundingSphere = new T.Sphere(V(0, 1, 0), 4);
        var m = new T.Mesh(geo, mat); m.visible = false; m.renderOrder = 1;
        return { mesh: m, pos: pos, uv: uv, geo: geo, quer: quer };
      }
      function punkt(fl, o, x, y, z) { fl.pos[o * 3] = x; fl.pos[o * 3 + 1] = y; fl.pos[o * 3 + 2] = z; fl.uv[o * 2] = x * 0.35; fl.uv[o * 2 + 1] = y * 1.4; }
      function melde(fl) { fl.geo.attributes.position.needsUpdate = true; fl.geo.attributes.uv.needsUpdate = true; }
      /* Hutfleisch: je Seite Reihen entlang des Profils, quer: Huthaut · darunter · Mitte · Unterseite */
      var sHut = flaeche(2 * (NU + 1), 4, fleischMat, function (a, b, c) {
        var u = U[a % (NU + 1)];
        if (b === 0) c.set('#14122c').lerp(cC.set('#4d4a6c'), sm(0.5, 1, u)); else if (b === 1) c.set('#8f7f66'); else if (b === 2) c.set('#a59679'); else c.set('#7d6c54');
      });
      sHut.geo.setIndex((function () { var idx = [], a, b, o; for (a = 0; a < 2 * (NU + 1) - 1; a++) { if (a === NU) continue; for (b = 0; b < 3; b++) { o = a * 4 + b; idx.push(o, o + 1, o + 4, o + 1, o + 5, o + 4); } } return idx; })());
      hutGrp.add(sHut.mesh);
      var sStiel = flaeche(NS + 1, 7, stielSchnMat, function (a, b, c) {
        var t = Math.abs(b - 3) / 3;
        c.set('#a89a80').lerp(cC.set('#93846a'), sm(0.3, 0.75, t)).lerp(cC.set('#6a5a42'), sm(0.9, 1, t));
        if (b === 3) c.multiplyScalar(0.97);
      });
      g.add(sStiel.mesh);
      var sRoehr = flaeche(2 * (NP + 1), 2, roehrSchnMat, null);
      sRoehr.geo.setIndex((function () { var idx = [], a, o; for (a = 0; a < 2 * (NP + 1) - 1; a++) { if (a === NP) continue; o = a * 2; idx.push(o, o + 1, o + 2, o + 1, o + 3, o + 2); } return idx; })());
      hutGrp.add(sRoehr.mesh);
      var bandMat = schnitt(H.haut({ art: null, farbe: '#8f7e58', rau: 0.9, doppelt: true }));
      var sRing = flaeche(2 * (NRI + 1), 2, bandMat, null);
      sRing.geo.setIndex((function () { var idx = [], a, o; for (a = 0; a < 2 * (NRI + 1) - 1; a++) { if (a === NRI) continue; o = a * 2; idx.push(o, o + 1, o + 2, o + 1, o + 3, o + 2); } return idx; })());
      hutGrp.add(sRing.mesh);
      var sHuelle = flaeche(2 * (NH + 1), 2, bandMat, null);
      sHuelle.geo.setIndex((function () { var idx = [], a, o; for (a = 0; a < 2 * (NH + 1) - 1; a++) { if (a === NH) continue; o = a * 2; idx.push(o, o + 1, o + 2, o + 1, o + 3, o + 2); } return idx; })());
      g.add(sHuelle.mesh);

      /* ---------- 11 · Waldboden ---------- */
      var h00 = 0;
      function hoehe(x, z) { return 0.1 * H.wolke(x * 0.55 + 4.2, 0.37, z * 0.55 - 1.3, 3) + 0.035 * H.rausch(x * 2.1, 7.7, z * 2.1) - h00 - 0.3 * sm(1.5, 2.9, Math.sqrt(x * x + (z + 0.9) * (z + 0.9))); }
      h00 = hoehe(0, 0) + 0.0;
      function moosig(x, z) { return sm(-0.25, 0.2, H.wolke(x * 0.8 + 9, 2.2, z * 0.8 + 1, 3) + 0.25 - 0.1 * Math.abs(x)); }
      var BX = pick([30, 44, 58]), BZ = pick([22, 32, 44]), X0 = -2.5, X1 = 2.5, Z0 = -2.9;
      var bodenMat = schnitt(aus(H.haut({ art: 'boden', farbe: '#ffffff', ecken: true, rau: 0.96, mass: 4, relief: 0.035, glanz: 0.15 })));
      var boden = (function () {
        var geo = new T.PlaneGeometry(X1 - X0, M.zf - Z0, BX, BZ); geo.rotateX(-PI / 2); geo.translate((X0 + X1) / 2, 0, (Z0 + M.zf) / 2);
        var p = geo.attributes.position, n;
        for (n = 0; n < p.count; n++) p.setY(n, hoehe(p.getX(n), p.getZ(n)));
        geo.computeVertexNormals();
        H.faerbe(geo, function (x, y, z, c) {
          var m = moosig(x, z), n1 = H.wolke(x * 3, 1, z * 3, 2);
          c.set('#3a2c1f').lerp(cA.set('#5b4630'), 0.5 + 0.5 * n1).lerp(cB.set('#3f5a26'), m * 0.9);
          var d = Math.sqrt(x * x + z * z); if (d < 0.6) c.multiplyScalar(0.72 + 0.28 * sm(0.25, 0.6, d));               // unter dem Pilz ist es dunkler
        });
        var m = new T.Mesh(geo, bodenMat); m.receiveShadow = true; g.add(m); return m;
      })();
      /* Schnittwand vorn: Streu, Humus, Mineralboden — sie weicht mit dem Messer zurueck */
      var wandGrp = new T.Group(); wandGrp.position.z = M.zf; g.add(wandGrp);
      var TIEF = [0, 0.035, 0.1, 0.22, 0.45, 0.8, 1.15, 1.5], WX = pick([36, 50, 64]);
      var wandMat = aus(H.haut({ art: 'boden', farbe: '#ffffff', ecken: true, rau: 0.98, mass: 4, relief: 0.05, glanz: 0.1 }));
      var wand = flaeche(WX + 1, TIEF.length, wandMat, function (a, b, c) {
        var x = X0 + (X1 - X0) * a / WX, n1 = H.wolke(x * 2.2, TIEF[b] * 5, 3.3, 3), tf = TIEF[b];
        if (b === 0) c.set('#3a2a18'); else if (b === 1) c.set('#1e150d'); else if (b === 2) c.set('#130d08'); else if (b === 3) c.set('#2a1d12').lerp(cA.set('#4a3524'), 0.5 + 0.5 * n1); else c.set('#4b3622').lerp(cA.set('#7a5c3c'), 0.5 + 0.5 * n1);
        c.lerp(cB.set('#0d1a15'), sm(0.75, 1.45, tf));                                   // nach unten in die Buehne auslaufen
      });
      wand.mesh.visible = true; wandGrp.add(wand.mesh);
      var wandZ = 99;
      function setzeWand(zs) {
        var a, b, x, yo, o;
        for (a = 0; a <= WX; a++) {
          x = X0 + (X1 - X0) * a / WX; yo = hoehe(x, zs);
          for (b = 0; b < TIEF.length; b++) { o = a * TIEF.length + b; wand.pos[o * 3] = x; wand.pos[o * 3 + 1] = yo - TIEF[b]; wand.pos[o * 3 + 2] = 0; wand.uv[o * 2] = x * 0.3; wand.uv[o * 2 + 1] = -TIEF[b] * 0.3; }
        }
        melde(wand); wandGrp.position.z = zs; wandZ = zs;
      }

      /* Steine und Wurzeln in der Wand */
      var zB = H.zufall(53);
      (function () {
        var mat = aus(H.haut({ art: null, farbe: '#4a443c', rau: 0.9, glanz: 0.2 }));
        var steine = H.zellen({
          form: 'kugel', n: 10, material: mat, unruhe: 0.2, samen: 4,
          setze: function (n, o) {
            var x = -1.9 + zB() * 3.8, y = -0.32 - zB() * 0.75; if (Math.abs(x) < 0.5 && y > -0.6) return false;
            var s = 0.04 + zB() * 0.09; o.position.set(x, y, -0.012); o.scale.set(s * (1 + zB()), s, s * 0.45); o.rotation.z = zB() * 3;
          },
          farbe: function (n, c) { var f = 0.7 + zB() * 0.5; c.setRGB(f, f * 0.97, f * 0.92); }
        });
        wandGrp.add(steine);
        var teile = [], n, x, y, pk, s;
        for (n = 0; n < 7; n++) {
          x = -2 + zB() * 4; y = -0.1 - zB() * 0.5; pk = [];
          for (s = 0; s < 6; s++) { pk.push(V(x, y, 0.004 + zB() * 0.01)); x += (zB() - 0.5) * 0.5; y -= 0.06 + zB() * 0.16; }
          teile.push(H.rohr(H.bahn(pk), (function (r0) { return function (u) { return r0 * (1 - 0.7 * u); }; })(0.008 + zB() * 0.012), { lang: 12, rund: 5, kappen: false }));
        }
        var wz = new T.Mesh(H.zusammen(teile), aus(H.haut({ art: null, farbe: '#7a5a3c', rau: 0.9 }))); wandGrp.add(wz);
      })();

      /* Moos: kleine Sterne aus Blaettchen, dicht an dicht */
      var moosMat = schnitt(H.haut({ art: null, farbe: '#ffffff', ecken: true, rau: 0.9, doppelt: true, glanz: 0.25 }));
      (function () {
        var nb = st === 0 ? 5 : 7, pos = [], nor = [], col = [], idx = [], b, a, l, hgt, wd, ca, sa, o, zm = H.zufall(71);
        for (b = 0; b < nb; b++) {
          a = b / nb * TAU + zm() * 0.5; l = 0.75 + zm() * 0.4; hgt = 0.45 + zm() * 0.5; wd = 0.13; ca = Math.cos(a); sa = Math.sin(a); o = pos.length / 3;
          pos.push(ca * 0.06 - sa * wd, 0, sa * 0.06 + ca * wd, ca * 0.06 + sa * wd, 0, sa * 0.06 - ca * wd, ca * l * 0.6 - sa * wd * 0.8, hgt * 0.75, sa * l * 0.6 + ca * wd * 0.8, ca * l * 0.6 + sa * wd * 0.8, hgt * 0.75, sa * l * 0.6 - ca * wd * 0.8, ca * l, hgt, sa * l);
          for (k = 0; k < 5; k++) nor.push(ca * 0.45, 0.89, sa * 0.45);
          col.push(0.45, 0.5, 0.4, 0.45, 0.5, 0.4, 0.95, 1, 0.9, 0.95, 1, 0.9, 1.25, 1.3, 1.0);
          idx.push(o, o + 1, o + 2, o + 1, o + 3, o + 2, o + 2, o + 3, o + 4);
        }
        var geo = new T.BufferGeometry();
        geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); geo.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); geo.setAttribute('color', new T.Float32BufferAttribute(col, 3)); geo.setIndex(idx);
        var n = pick([850, 1450, 2900]);
        var moos = H.zellen({
          form: geo, n: n, material: moosMat,
          setze: function (nn, o2) {
            var x = X0 + 0.2 + zm() * (X1 - X0 - 0.4), z = Z0 + 0.3 + zm() * (M.zf - Z0 - 0.32), m = moosig(x, z), d = Math.sqrt(x * x + z * z);
            if (zm() > m * 1.05 || d < 0.37) return false;
            var s = (0.065 + zm() * 0.06) * H.randMass(RAND, x, z); if (s < 0.01) return false;
            o2.position.set(x, hoehe(x, z) - 0.004, z); o2.rotation.set((zm() - 0.5) * 0.5, zm() * TAU, (zm() - 0.5) * 0.5); o2.scale.set(s, s * (0.8 + zm() * 0.7), s);
          },
          farbe: function (nn, c) { var f = zm(); c.set('#35591f').lerp(cA.set('#7f9a3c'), f * f); c.multiplyScalar(0.8 + zm() * 0.45); }
        });
        moos.receiveShadow = true; g.add(moos);
      })();
      /* Nadeln, Laub, ein Zweig */
      (function () {
        var zn = H.zufall(97), nMat = schnitt(H.haut({ art: null, farbe: '#ffffff', rau: 0.8, glanz: 0.3 }));
        var ng = new T.CylinderGeometry(0.5, 0.35, 1, 3, 1); ng.rotateZ(PI / 2);
        var nadeln = H.zellen({
          form: ng, n: pick([110, 220, 340]), material: nMat,
          setze: function (n, o) {
            var x = -2 + zn() * 4, z = Z0 + 0.5 + zn() * (M.zf - Z0 - 0.55), s = H.randMass(RAND, x, z); if (s < 0.3) return false;
            var l = 0.2 + zn() * 0.22;
            o.position.set(x, hoehe(x, z) + 0.012 + zn() * 0.02, z); o.rotation.set(0, zn() * TAU, (zn() - 0.5) * 0.3); o.scale.set(l, 0.011, 0.011);
          },
          farbe: function (n, c) { c.set('#8a5a2c').lerp(cA.set('#b98a4a'), zn()); c.multiplyScalar(0.7 + zn() * 0.5); }
        });
        nadeln.receiveShadow = true; g.add(nadeln);
        /* Laub: ein Buchenblatt-Umriss, gewellt */
        var um = [], n, a;
        for (n = 0; n < 16; n++) { a = n / 16 * TAU; um.push([Math.sin(a) * 0.3 * (1 - 0.25 * Math.cos(a)) * (1 + 0.04 * Math.sin(a * 9)), 0.5 - Math.cos(a) * 0.5]); }
        var bg = H.blech(um, { teilung: st === 0 ? 1 : 2, woelbung: 0.2, bogen: 0.25, welle: 0.06 });
        bg.rotateX(-PI / 2);
        var bMat = schnitt(H.haut({ art: 'blatt', farbe: '#ffffff', rau: 0.75, mass: 1, relief: 0.02, doppelt: true, glanz: 0.35 }));
        var orte = [[-0.95, 0.06, 0.5], [0.85, -0.25, 0.44], [1.35, -0.9, 0.4], [-1.45, -0.7, 0.46], [0.35, -1.25, 0.42], [-0.5, -1.55, 0.38], [1.0, 0.05, 0.36], [-1.75, 0.02, 0.4], [1.75, -0.3, 0.4], [-0.9, -1.0, 0.42]];
        var laub = H.zellen({
          form: bg, n: orte.length, material: bMat,
          setze: function (n2, o) { var p = orte[n2]; o.position.set(p[0], hoehe(p[0], p[1]) + 0.05, p[1]); o.rotation.set((zn() - 0.5) * 0.5, zn() * TAU, (zn() - 0.5) * 0.4); o.scale.setScalar(p[2] * (0.9 + zn() * 0.3)); },
          farbe: function (n2, c) { c.set('#4f2c10').lerp(cA.set('#7a531c'), zn()).lerp(cB.set('#2e1c0e'), zn() * 0.6); }
        });
        laub.castShadow = true; laub.receiveShadow = true; g.add(laub);
        var zw = H.rohr(H.bahn([[-1.9, hoehe(-1.9, -0.5) + 0.03, -0.5], [-1.4, hoehe(-1.4, -0.38) + 0.045, -0.38], [-0.9, hoehe(-0.9, -0.42) + 0.04, -0.42], [-0.55, hoehe(-0.55, -0.6) + 0.035, -0.6]]), function (u) { return 0.022 * (1 - 0.5 * u); }, { lang: 14, rund: 6 });
        var zweig = new T.Mesh(zw, schnitt(H.haut({ art: 'faser', farbe: '#5a4636', rau: 0.95, mass: [3, 1.6], relief: 0.02 }))); zweig.castShadow = true; g.add(zweig);
      })();

      /* ---------- 12 · Myzel: ein verzweigtes Geflecht auf der Schnittwand, vom Fuss der Knolle aus ---------- */
      var myzMat = aus(H.haut({ art: null, farbe: '#f4efe2', rau: 0.75, leuchten: '#cfc7ad', leuchtkraft: 0.5, glanz: 0.2 }));
      var wege = [];
      var myzel = (function () {
        var z = H.zufall(4242), teile = [], jeStart = pick([22, 50, 100]), zahl = 0;
        function wachse(x, y, a, r, tiefe, laenge, haupt) {
          var pts = [V(x, y, 0.007)], n = 0;
          while (n < laenge && zahl < jeStart) {
            a += (z() - 0.5) * 0.85;
            if (a > -0.25 && a < PI + 0.25) a += (a < PI / 2 ? -0.22 : 0.22);                  // nicht zurueck nach oben
            x += Math.cos(a) * 0.06; y += Math.sin(a) * 0.06;
            if (y > hoehe(x, M.zf) - 0.045 || y < -1.2 || Math.abs(x) > 1.95) break;
            pts.push(V(x, y, 0.005 + z() * 0.012)); n++; zahl++;
            if (tiefe < 5 && n > 1 && z() < 0.3) wachse(x, y, a + (z() < 0.5 ? 1 : -1) * (0.45 + z() * 0.7), r * 0.7, tiefe + 1, Math.round(laenge * 0.66), false);
          }
          if (pts.length < 3) return;
          teile.push(H.rohr(H.bahn(pts), function (u) { return r * (1 - 0.62 * u); }, { lang: (pts.length - 1) * (st === 0 ? 1 : 2), rund: st === 0 ? 3 : 4, kappen: false }));
          if (haupt) wege.push(pts);
        }
        var starts = 15, s, a0;
        for (s = 0; s < starts; s++) {
          a0 = PI + 0.12 + (s + 0.5) / starts * (PI - 0.24); zahl = 0;
          wachse(Math.cos(a0) * (M.rB + 0.03), M.yB + Math.sin(a0) * (M.tB + 0.02), a0 + (z() - 0.5) * 0.4, 0.0058 + z() * 0.0025, 0, 13 + Math.round(z() * 12), true);
        }
        /* dazu feine Faeden in der Streuschicht */
        for (s = 0; s < 8; s++) { var x0 = -1.8 + s * 0.5 + z() * 0.2; zahl = jeStart - 14; if (Math.abs(x0) < 0.5) continue; wachse(x0, hoehe(x0, M.zf) - 0.09, (z() < 0.5 ? 0 : PI) + (z() - 0.5) * 0.3 - 0.3, 0.004, 3, 7, false); }
        var m = new T.Mesh(H.zusammen(teile), myzMat); wandGrp.add(m); return m;
      })();
      /* Wasser und geloeste Stoffe wandern im Myzel zum Fruchtkoerper */
      var sWasser = H.strom({ stoff: 'wasser', bahn: wege.slice(0, 6).map(function (p) { return H.bahn(p.slice().reverse()); }), n: 22, tempo: 0.1, streuung: 0.003, groesse: 0.013, samen: 3 });
      wandGrp.add(sWasser.objekt);

      /* ---------- 13 · Sporen und Licht ---------- */
      var NSP = Math.max(20, Math.round(170 * q.teilchen));
      var sporen = H.teilchen('spore', NSP, { groesse: 0.0075 }); g.add(sporen);
      var spR = new Float32Array(NSP), spT = new Float32Array(NSP), spP = new Float32Array(NSP), spV = new Float32Array(NSP), zSp = H.zufall(211);
      for (i = 0; i < NSP; i++) { spR[i] = 0.25 + 0.72 * Math.sqrt(zSp()); spT[i] = zSp() * TAU; spP[i] = zSp(); spV[i] = 0.075 + zSp() * 0.05; }
      var stroeme = [sWasser, { stoff: 'spore', daempfe: function (kk) { sporen.daempfe(kk); }, betone: function (an) { sporen.betone(an); } }];

      var sonne = H.schein({ farbe: '#ffdca0', groesse: 7.5, kraft: 0.2 }); sonne.position.set(-2.1, 2.9, -3.2); g.add(sonne);
      var schimmer = H.schein({ farbe: '#fff0c8', groesse: 2.6, kraft: 0.1 }); schimmer.position.set(-0.6, 1.9, -0.9); g.add(schimmer);
      /* Morgenlicht faellt in Bahnen durch den Wald: wenige, sehr zarte Flaechen */
      var strahlen = null;
      (function () {
        var zs = H.zufall(303), teile = [], n, a, b, d = V(0.5, -1, 0.42).normalize(), quer = V(), auf = V(), p = V(), spalte = [0, 0.5, 1, 0.5, 0], laengs = [0, 0.75, 1, 0.8, 0.35, 0];
        for (n = 0; n < (st === 0 ? 3 : 5); n++) {
          var x0 = -3.3 + n * 0.75 + zs() * 0.3, z0 = -3.4 + zs() * 2.2, br = 0.22 + zs() * 0.42, lg = 6.2, hell = 0.5 + zs() * 0.5, e2;
          for (e2 = 0; e2 < 2; e2++) {
            quer.set(e2 ? 0.25 : 1, 0, e2 ? 1 : -0.3).cross(d).normalize(); auf.copy(quer).cross(d).normalize();
            var pos = [], col = [], idx = [];
            for (a = 0; a < 6; a++) for (b = 0; b < 5; b++) {
              p.set(x0, 4.3, z0).addScaledVector(d, lg * a / 5).addScaledVector(auf, (b - 2) / 2 * br * (1 + a * 0.12));
              pos.push(p.x, p.y, p.z); var f = spalte[b] * laengs[a] * hell; col.push(f, f * 0.86, f * 0.6);
              if (a < 5 && b < 4) { var o = a * 5 + b; idx.push(o, o + 1, o + 5, o + 1, o + 6, o + 5); }
            }
            var ge = new T.BufferGeometry(); ge.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); ge.setAttribute('color', new T.Float32BufferAttribute(col, 3)); ge.setIndex(idx); teile.push(ge);
          }
        }
        var m = strahlen = new T.Mesh(H.zusammen(teile), new T.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.085, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide, fog: false }));
        m.renderOrder = 8; m.frustumCulled = false; g.add(m);
      })();
      /* Licht, das vom Boden zurueckkommt: so sieht man unter den Hut */
      var morgen = new T.DirectionalLight(0xffc27a, 0.85); morgen.position.set(-3.4, 2.2, -3.6); morgen.target.position.set(0, 1.1, 0); g.add(morgen); g.add(morgen.target);
      var auflicht = new T.DirectionalLight(0xffe6c0, 0.32); auflicht.position.set(0.8, -1.4, 2.6); auflicht.target.position.set(0, 1.3, 0); g.add(auflicht); g.add(auflicht.target);

      /* ---------- 14 · Orte der Teile (werden in `forme` nachgefuehrt) ---------- */
      var O = { hut: V(0, 2, 0), haut: V(0, 2, 0), flocke: V(0, 2, 0), rand: V(1, 1.7, 0), unter: V(0.5, 1.5, 0.5), ansatz: V(0.2, 1.6, 0), ring: V(0.3, 1.3, 0), stiel: V(0, 0.8, 0.15), knolle: V(0.1, -0.05, 0.3), scheide: V(-0.2, 0.2, 0.25), fleisch: V(0.3, 1.8, 0), myzel: V(0.8, -0.55, M.zf + 0.02), huelle: V(0.16, M.eiY + M.eiB * 0.55, M.eiA * 0.8) };
      function welt(v, r, y, a) { var x = r * irr(a) * Math.cos(a), z = r * irr(a) * Math.sin(a); v.set(G.capX + x * G.cs - y * G.sn, G.capY + x * G.sn + y * G.cs, z); }

      /* ---------- 15 · forme: alle Geometrien aus dem Zustand ---------- */
      function forme() {
        var e = Z.e, wf = Z.wf, wu = Z.wu, a, b, c, o, s, u, t, f, r, y, x, d, l, dep, ex, n, fr, fy, tr, ty, tha, thu, p;
        var aktiv = Z.c < M.cFern - 0.02;
        G.o = H.gleiten((e - 0.3) / 0.62);
        G.L = M.Lmin + (M.Lmax - M.Lmin) * H.gleiten((e - 0.08) / 0.77);
        G.Rb = 0.235 + 0.07 * sm(0.1, 0.5, e);
        G.thS = 0.86 + 0.14 * G.o; G.dS = 0.4 + 0.6 * G.o;
        G.flare = 0; G.att = 0; G.dec = 0; tha = 0; thu = 0;
        for (k = 0; k < 5; k++) { G.flare += wf[k] * FLARE[k]; G.att += wf[k] * ATT[k]; G.dec += wf[k] * DEC[k]; tha += wf[k] * TH_A[k]; thu += wf[k] * TH_U[k]; }
        G.flare *= G.o; G.dec *= G.o;
        G.hang = H.gleiten((e - 0.56) / 0.16);
        G.phiR = PI - 0.5 * PI * sm(0.05, 0.26, e); G.offen = sm(0.05, 0.3, e);

        /* Hutprofil: Jugendform (geschlossen) → gewaehlte Form */
        for (i = 0; i <= NU; i++) {
          u = U[i]; a = 2.45;
          r = G.Rb * Math.sin(a * u); y = 1.25 * G.Rb * (Math.cos(a * u) - Math.cos(a));
          fr = 0; fy = 0;
          for (k = 0; k < 5; k++) if (wf[k] > 1e-4) { formP(k, u); fr += wf[k] * pr; fy += wf[k] * py; }
          Pr[i] = r + (fr - r) * G.o; Py[i] = y + (fy - y) * G.o;
        }
        for (i = 0; i <= NU; i++) {
          a = i > 0 ? i - 1 : 0; b = i < NU ? i + 1 : NU; tr = Pr[b] - Pr[a]; ty = Py[b] - Py[a]; l = Math.sqrt(tr * tr + ty * ty) || 1;
          Nr[i] = -ty / l; Ny[i] = tr / l;
        }
        Nr[0] = 0; Ny[0] = 1;
        for (i = 0; i <= NU; i++) {
          u = U[i]; t = G.thS * (tha * Math.pow(1 - u, 1.3) + thu * Math.exp(-(u / 0.2) * (u / 0.2))) + 0.02;
          Fr[i] = Math.max(0, Pr[i] - Nr[i] * t); Fy[i] = Py[i] - Ny[i] * t;
        }
        G.Rm = Pr[NU];
        G.capY = G.L; G.capX = achse(G.L);
        G.neig = Math.atan(M.neig * 1.7 * Math.pow(G.L / M.Lmax, 0.7) / M.Lmax) * 1.15; G.cs = Math.cos(G.neig); G.sn = -Math.sin(G.neig);
        hutGrp.position.set(G.capX, G.capY, 0); hutGrp.rotation.z = -G.neig;
        G.yU = G.L + Fy[0] + 0.06;

        /* Wo trifft die Hutunterseite den Stiel? */
        G.iS = NU * 0.5;
        for (i = 1; i <= NU; i++) {
          d = Fr[i] - rSt(G.L + Fy[i]) - 0.008;
          if (d > 0) { f = Fr[i - 1] - rSt(G.L + Fy[i - 1]) - 0.008; G.iS = f < 0 ? i - 1 + (-f) / (d - f) : i - 1; break; }
        }
        G.iE = NU - 0.25;

        /* Hut */
        for (i = 0; i <= NU; i++) reihe(hut, i, Pr[i], Py[i], 0);
        for (k = 0; k <= NF; k++) { probe(NU * (1 - k / NF)); reihe(hut, NU + 1 + k, qr, qy, 0); }
        fertig(hut);
        /* zwischen Lamellen liegt die Unterseite im Schatten; unter Leisten und Stacheln hat sie deren Farbe */
        t = wu[2] + wu[3];
        if (Math.abs(t - G.unterHell) > 0.01) {
          G.unterHell = t; p = hut.geo.attributes.color.array; cA.set('#2a1e16'); cB.set('#8a7448'); cA.lerp(cB, t);
          for (o = (NU + 1) * (NT + 1) * 3; o < p.length; o += 3) { p[o] = cA.r; p[o + 1] = cA.g; p[o + 2] = cA.b; }
          hut.geo.attributes.color.needsUpdate = true;
        }

        /* Stiel: von oben (im Hutfleisch) bis zum Fuss der Knolle */
        var yo = G.L + Fy[0] + 0.02, yu = M.yB - M.tB;
        for (i = 0; i <= NS; i++) {
          t = i / NS; y = yo + (yu - yo) * (t < 0.72 ? t * 0.85 / 0.72 * 1 : 0.85 + (t - 0.72) / 0.28 * 0.15) * 1;
          if (i === 0) r = 1e-4; else if (i === 1) { y = yo - 0.012; r = rSt(y) * 0.8; } else if (i === NS) r = 1e-4; else r = rSt(y);
          stielY[i] = y; reihe(stiel, i, r, y, achse(y));
        }
        fertig(stiel);

        /* Lamellen und Leisten */
        formePlatten(lam, wu[0], G.att, G.dec, 0);
        formePlatten(lei, wu[2], 1, Math.max(G.dec, 0.3 * G.o), 1);
        formeStacheln(wu[3]);
        formeRoehren(wu[1]);

        /* Flocken auf dem Hut: Reste der Gesamthuelle */
        for (i = 0; i < NFL; i++) {
          s = sm(0.07, 0.24, e - (flockU[i] - 0.4) * 0.12) * flockG[i];
          fi2(flockU[i]);
          a = flockT[i]; x = irr(a);
          dummy.position.set(pr * x * Math.cos(a), py, pr * x * Math.sin(a));
          vN.set(qnr * Math.cos(a), qny, qnr * Math.sin(a)).normalize(); dummy.quaternion.setFromUnitVectors(vAuf, vN);
          dummy.scale.set(s, s, s); dummy.updateMatrix(); flocken.setMatrixAt(i, dummy.matrix);
        }
        flocken.instanceMatrix.needsUpdate = true;
        if (tau) {
          for (i = 0; i < NTA; i++) {
            s = sm(0.45, 0.8, e) * tauG[i]; fi2(tauU[i]); a = tauT[i]; x = irr(a);
            dummy.position.set(pr * x * Math.cos(a), py, pr * x * Math.sin(a));
            vN.set(qnr * Math.cos(a), qny, qnr * Math.sin(a)).normalize(); dummy.quaternion.setFromUnitVectors(vAuf, vN);
            dummy.scale.set(s, s, s); dummy.updateMatrix(); tau.setMatrixAt(i, dummy.matrix);
          }
          tau.instanceMatrix.needsUpdate = true;
        }

        /* Teilhuelle → Ring. Innen am Stiel, aussen erst am Hutrand, dann haengend */
        probe(G.iS); var ry = Math.min(-(0.07 + 0.36 * G.o), qy - G.dec * 1.05 - 0.2 * G.o), rr0 = rSt(G.L + ry) + 0.004, bx, by, kx, ky, hx = rr0 + 0.085, hy = ry - 0.2;
        bx = Pr[NU] - 0.012 + (hx - Pr[NU]) * G.hang; by = Py[NU] - 0.004 + (hy - Py[NU]) * G.hang;
        kx = (rr0 + Pr[NU]) * 0.5 + 0.03; ky = (ry + Py[NU]) * 0.5 - 0.02;
        kx += (rr0 + 0.105 - kx) * G.hang; ky += (ry - 0.01 - ky) * G.hang;
        for (i = 0; i <= NRI; i++) {
          t = i / NRI; a = (1 - t) * (1 - t); b = 2 * t * (1 - t); c = t * t;
          r = a * rr0 + b * kx + c * bx; y = a * ry + b * ky + c * by;
          o = i * (NT + 1) * 3; p = ring.pos;
          for (j = 0; j <= NT; j++) {
            d = 1 + G.hang * t * ((ringLappen[j] - 0.5) * 0.22 + 0.05 * t * Math.sin(j / NT * TAU * 11 + ringLappen[j] * 5)); l = r * d * irrT[j];
            p[o] = l * cosT[j]; p[o + 1] = y - G.hang * t * t * (ringLappen[j] - 0.5) * 0.13; p[o + 2] = l * sinT[j]; o += 3;
          }
        }
        fertig(ring);
        ringMesh.visible = e > 0.02;

        /* Gesamthuelle: als Ei geschlossen, dann oben offen → Scheide um die Knolle */
        p = huelle.pos;
        for (i = 0; i <= NH; i++) {
          t = 1 - i / NH;                                               // Reihe 0 = Rand oben, letzte = Fuss
          for (j = 0; j <= NT; j++) {
            f = G.phiR * (1 + G.offen * 0.1 * huellLappen[j] * 1) * Math.pow(t, 0.85); if (f > PI) f = PI;
            r = M.eiA * Math.sin(f) * (1 - 0.3 * G.offen * sm(0.3 * PI, 0.55 * PI, f)) * (1 + 0.035 * huellLappen[(j * 3) % NT]);
            r += G.offen * 0.05 * sm(0.75, 1, t) * (0.5 + huellLappen[j]);                                // der freie Rand steht etwas ab
            y = M.eiY - M.eiB * Math.cos(f) + (f > PI / 2 ? 0 : 0);
            o = (i * (NT + 1) + j) * 3; l = Math.max(1e-4, r) * irrT[j];
            p[o] = l * cosT[j]; p[o + 1] = y; p[o + 2] = l * sinT[j];
          }
        }
        fertig(huelle);

        /* Schnittflaechen */
        sHut.mesh.visible = sStiel.mesh.visible = sRing.mesh.visible = sHuelle.mesh.visible = aktiv;
        sRoehr.mesh.visible = aktiv && wu[1] > 0.02;
        hutDeckel.visible = stielDeckel.visible = aktiv;
        if (aktiv) {
          for (s = 0; s < 2; s++) {
            x = s ? -irrPi : irr0;
            for (i = 0; i <= NU; i++) {
              o = (s * (NU + 1) + i) * 4;
              punkt(sHut, o, Pr[i] * x, Py[i], 0.002); punkt(sHut, o + 1, (Pr[i] - Nr[i] * 0.014) * x, Py[i] - Ny[i] * 0.014, 0.002);
              punkt(sHut, o + 2, (Pr[i] + Fr[i]) * 0.5 * x, (Py[i] + Fy[i]) * 0.5, 0.002); punkt(sHut, o + 3, Fr[i] * x, Fy[i], 0.002);
            }
            if (sRoehr.mesh.visible) for (i = 0; i <= NP; i++) {
              t = i / NP; probe(G.iS + t * (G.iE - G.iS)); dep = tiefeRoehr(t, wu[1]); o = (s * (NP + 1) + i) * 2;
              punkt(sRoehr, o, qr * x, qy, 0.003); punkt(sRoehr, o + 1, (qr - qnr * dep) * x, qy - qny * dep, 0.003);
              sRoehr.uv[o * 2] = qr * x * 7; sRoehr.uv[o * 2 + 1] = 0; sRoehr.uv[(o + 1) * 2] = qr * x * 7; sRoehr.uv[(o + 1) * 2 + 1] = 0.5;
            }
            b = s ? NT / 2 : 0;
            for (i = 0; i <= NRI; i++) {
              o = (i * (NT + 1) + b) * 3; a = (s * (NRI + 1) + i) * 2; f = s ? -1 : 1;
              punkt(sRing, a, ring.pos[o] - ring.nor[o] * 0.008, ring.pos[o + 1] - ring.nor[o + 1] * 0.008, 0.003); punkt(sRing, a + 1, ring.pos[o] + ring.nor[o] * 0.008, ring.pos[o + 1] + ring.nor[o + 1] * 0.008, 0.003);
            }
            for (i = 0; i <= NH; i++) {
              o = (i * (NT + 1) + b) * 3; a = (s * (NH + 1) + i) * 2;
              punkt(sHuelle, a, huelle.pos[o] - huelle.nor[o] * 0.011, huelle.pos[o + 1] - huelle.nor[o + 1] * 0.011, 0.003); punkt(sHuelle, a + 1, huelle.pos[o] + huelle.nor[o] * 0.011, huelle.pos[o + 1] + huelle.nor[o + 1] * 0.011, 0.003);
            }
          }
          for (i = 0; i <= NS; i++) {
            y = stielY[i]; r = i === 0 || i === NS ? 1e-4 : (i === 1 ? rSt(y) * 0.8 : rSt(y)); x = achse(y);
            for (k = 0; k < 7; k++) { f = (k - 3) / 3; o = i * 7 + k; punkt(sStiel, o, x + f * r * (f < 0 ? irrPi : irr0), y, 0.001); sStiel.uv[o * 2] = 0.5 + f * 0.12; sStiel.uv[o * 2 + 1] = y * 0.5; }
          }
          melde(sHut); melde(sStiel); melde(sRing); melde(sHuelle); if (sRoehr.mesh.visible) melde(sRoehr);
        }

        /* Orte der Teile */
        fi2(0.5); welt(O.hut, pr, py + 0.01, 0.75);
        fi2(0.8); welt(O.haut, pr, py + 0.01, 1.7);
        fi2(flockU[9]); welt(O.flocke, pr, py + 0.03, flockT[9]);
        welt(O.rand, Pr[NU], Py[NU], 0.3);
        probe(G.iS + 0.62 * (G.iE - G.iS)); welt(O.unter, qr, qy - 0.1 * G.dS, 1.25);
        probe(G.iS + 0.04 * (G.iE - G.iS)); if (aktiv) welt(O.ansatz, qr + 0.02, qy - 0.03, 0.02); else welt(O.ansatz, qr + 0.02, qy - 0.05, 1.5);
        o = (Math.round(NRI * 0.75) * (NT + 1) + Math.round(NT * 0.2)) * 3; x = ring.pos[o]; y = ring.pos[o + 1];
        O.ring.set(G.capX + x * G.cs - y * G.sn, G.capY + x * G.sn + y * G.cs, ring.pos[o + 2]);
        y = G.L * 0.42; O.stiel.set(achse(y) + 0.02, y, rSt(y));
        O.knolle.set(0.12, -0.08, M.rB - 0.01);
        o = (1 * (NT + 1) + Math.round(NT * 0.3)) * 3; O.scheide.set(huelle.pos[o], huelle.pos[o + 1] - 0.03, huelle.pos[o + 2]);
        fi2(0.3); welt(O.fleisch, pr * 0.9, (py + Fy[Math.round(NU * 0.25)]) * 0.5, 0.012);
        O.myzel.set(0.78, -0.55, wandZ + 0.03);

        /* Sporen fallen von der Unterseite */
        probe(G.iS + 0.5 * (G.iE - G.iS)); G.sporY = G.capY + qy - 0.12;
      }
      /** Huthaut an der Stelle u (0…1) → pr, py und Normale qnr, qny */
      function fi2(u) {
        var x = (1 - Math.pow(1 - u, 1 / 1.3)) * NU, i0 = Math.floor(x); if (i0 >= NU) i0 = NU - 1; var f = x - i0;
        pr = Pr[i0] + (Pr[i0 + 1] - Pr[i0]) * f; py = Py[i0] + (Py[i0 + 1] - Py[i0]) * f; qnr = Nr[i0] + (Nr[i0 + 1] - Nr[i0]) * f; qny = Ny[i0] + (Ny[i0 + 1] - Ny[i0]) * f;
      }
      function formePlatten(art, gew, att, dec, gabel) {
        var t, s, c, sv, dep, ex, o, tx, ty, bx, by, st2, an = gew > 0.01, rIn, rAus, n, wk, ph, a;
        for (t = 0; t < 3; t++) {
          st2 = art.stufen[t]; st2.mesh.visible = an; if (!an) continue;
          for (c = 0; c <= st2.nb; c++) {
            sv = st2.s0 + (1 - st2.s0) * c / st2.nb;
            probe(G.iS + sv * (G.iE - G.iS));
            dep = art.D * gew * G.dS * (att + (1 - att) * sm(0, 0.2, sv)) * Math.pow(1 - sv * sv * sv * sv, 0.6) * (0.8 + 0.2 * Math.sin(PI * sv));
            if (t > 0) dep *= sm(st2.s0, st2.s0 + 0.12 * (1 - st2.s0) + 0.02, sv);
            ex = t === 0 ? dec * gew * Math.pow(Math.max(0, 1 - sv / 0.3), 1.6) : 0;
            tx = qr + qnr * 0.012; ty = qy + qny * 0.012; bx = qr - qnr * dep; by = qy - qny * dep - ex;
            o = c * 12; s = st2.pos;
            s[o] = tx; s[o + 1] = ty; s[o + 2] = art.tw; s[o + 3] = bx; s[o + 4] = by; s[o + 5] = art.bw;
            s[o + 6] = tx; s[o + 7] = ty; s[o + 8] = -art.tw; s[o + 9] = bx; s[o + 10] = by; s[o + 11] = -art.bw;
          }
          st2.geo.attributes.position.needsUpdate = true;
          if (gabel && t > 0) {                                           // Leisten gabeln sich: kurze laufen innen auf die Nachbarin zu
            probe(G.iS + st2.s0 * (G.iE - G.iS)); rIn = qr; probe(G.iE); rAus = qr;
            ph = rIn * (TAU / art.N) * (t === 1 ? 0.5 : 0.25) / Math.max(0.05, rAus - rIn) * 0.8;
            wk = st2.mesh.userData.winkel;
            for (n = 0; n < wk.length; n++) {
              a = wk[n];
              m1.makeRotationY(-a); m2.makeTranslation(rAus, 0, 0); m3.makeRotationY((n % 2 ? 1 : -1) * ph); m1.multiply(m2).multiply(m3); m2.makeTranslation(-rAus, 0, 0); m1.multiply(m2);
              st2.mesh.setMatrixAt(n, m1);
            }
            st2.mesh.instanceMatrix.needsUpdate = true;
          }
        }
      }
      function formeStacheln(gew) {
        var t, s, c, a, o, sv, len, rad, an = gew > 0.01, p, bx, by;
        for (t = 0; t < 3; t++) {
          s = sta.stufen[t]; s.mesh.visible = an; if (!an) continue;
          p = s.pos;
          for (c = 0; c < s.n; c++) {
            sv = s.s0 + (0.97 - s.s0) * (c + 0.5) / s.n; probe(G.iS + sv * (G.iE - G.iS));
            len = 0.105 * gew * G.dS * s.lang[c] * Math.pow(1 - sv * sv * sv, 0.5) * (0.6 + 0.4 * sm(0, 0.2, sv)); rad = 0.017 * Math.min(1, gew * 2) * (0.6 + 0.4 * G.dS);
            bx = qr + qnr * 0.006; by = qy + qny * 0.006; o = c * (NK + 1) * 3;
            for (a = 0; a < NK; a++) { p[o] = bx + Math.cos(a / NK * TAU) * rad; p[o + 1] = by; p[o + 2] = Math.sin(a / NK * TAU) * rad; o += 3; }
            p[o] = bx; p[o + 1] = by - len; p[o + 2] = 0;
          }
          s.geo.attributes.position.needsUpdate = true;
        }
      }
      function tiefeRoehr(t, gew) { return 0.15 * gew * G.dS * (0.4 + 0.6 * sm(0, 0.22, t)) * Math.pow(Math.max(0, 1 - Math.pow(t, 5)), 0.55); }
      function formeRoehren(gew) {
        var an = gew > 0.01, a, t, dep; roehrMesh.visible = an; if (!an) return;
        probe(G.iE + 0.2); reihe(roehr, 0, qr, qy, 0);                                    // am Hutrand beginnt die Schicht
        for (a = 0; a <= NP; a++) { t = 1 - a / NP; probe(G.iS + t * (G.iE - G.iS)); dep = tiefeRoehr(t, gew); reihe(roehr, a + 1, Math.max(1e-4, qr - qnr * dep), qy - qny * dep, 0); }
        probe(G.iS); reihe(roehr, NP + 2, qr, qy, 0);                                     // innen am Stiel hoch
        fertig(roehr);
      }

      /* ---------- 16 · Regler ---------- */
      function zielSchnitt() { Z.cZ = (Z.schalter || Z.zwang) ? M.cNah : M.cFern; }
      function setzeSchnitt() {
        uSchnitt.value.set(Z.c < M.cFern - 0.02 ? 1 : 0, Z.c);
        var zs = Math.min(M.zf, Z.c - 0.004); if (Math.abs(zs - wandZ) > 1e-4) setzeWand(zs);
      }
      setzeWand(M.zf);
      function stufeVon(e) { return e < 0.08 ? 0 : (e < 0.3 ? 1 : (e < 0.56 ? 2 : (e < 0.9 ? 3 : 4))); }

      forme();

      return {
        kamera: { auf: [0.08, 0.92, 0], abstand: 4.7, winkel: 24, hoehe: -5, min: 1.6, max: 9.5, hoeheMin: -34, hoeheMax: 72, schwenk: 1.6, boden: 0.12, nebel: [0.25, 3.6] },
        stoffe: ['spore', 'wasser'],
        teile: [
          { id: 'hut', nur: [{ reife: { von: 0.16, bis: 1 } }, { schnitt: true }], titel: 'pi_hut', satz: 'pi_hut_s', mehr: 'pi_hut_m', ort: O.hut, rang: 1, hell: [hutMesh], blick: { abstand: 3.6, winkel: 30, hoehe: 28 } },
          { id: 'unterseite', nur: [{ reife: { von: 0.7, bis: 1 } }, { schnitt: true }], titel: 'pi_unter', satz: 'pi_unter_s', mehr: 'pi_unter_m', ort: O.unter, rang: 1, tiefer: 'lamelle', hell: [lam.stufen[0].mesh, roehrMesh, lei.stufen[0].mesh, sta.stufen[0].mesh], blick: { abstand: 2.7, winkel: 62, hoehe: -27 } },
          { id: 'stiel', nur: [{ reife: { von: 0.34, bis: 1 } }, { schnitt: true }], titel: 'pi_stiel', satz: 'pi_stiel_s', mehr: 'pi_stiel_m', ort: O.stiel, rang: 1, hell: [stielMesh], blick: { abstand: 3.4, winkel: 14, hoehe: 4 } },
          { id: 'myzel', titel: 'pi_myzel', satz: 'pi_myzel_s', mehr: 'pi_myzel_m', ort: O.myzel, rang: 1, tiefer: 'myzel', hell: [myzel], blick: { abstand: 3.2, winkel: 8, hoehe: -4 } },
          { id: 'huelle', nur: { reife: { von: 0, bis: 0.1 } }, titel: 'pi_huelle', satz: 'pi_huelle_s', mehr: 'pi_huelle_m', ort: O.huelle, rang: 1, hell: [huellMesh], blick: { abstand: 2.3, winkel: 18, hoehe: 10 } },
          { id: 'ring', nur: { reife: { von: 0.34, bis: 1 } }, titel: 'pi_ring', satz: 'pi_ring_s', mehr: 'pi_ring_m', ort: O.ring, rang: 2, hell: [ringMesh], blick: { abstand: 2.4, winkel: 50, hoehe: 10 } },
          { id: 'scheide', nur: { reife: { von: 0.14, bis: 1 } }, titel: 'pi_scheide', satz: 'pi_scheide_s', mehr: 'pi_scheide_m', ort: O.scheide, rang: 2, hell: [huellMesh], blick: { abstand: 2.5, winkel: 40, hoehe: 16 } },
          { id: 'schuppen', nur: { reife: { von: 0.14, bis: 1 } }, titel: 'pi_schuppen', satz: 'pi_schuppen_s', mehr: 'pi_schuppen_m', ort: O.flocke, rang: 2, hell: [flocken], blick: { abstand: 2.6, winkel: 20, hoehe: 40 } },
          { id: 'knolle', titel: 'pi_knolle', satz: 'pi_knolle_s', mehr: 'pi_knolle_m', ort: O.knolle, rang: 2, blick: { abstand: 2.5, winkel: 6, hoehe: 2 } },
          { id: 'huthaut', nur: { reife: { von: 0.22, bis: 1 } }, titel: 'pi_haut', satz: 'pi_haut_s', mehr: 'pi_haut_m', ort: O.haut, rang: 3, hell: [hutMesh], blick: { abstand: 2.1, winkel: 70, hoehe: 34 } },
          { id: 'hutrand', nur: { reife: { von: 0.4, bis: 1 } }, titel: 'pi_rand', satz: 'pi_rand_s', ort: O.rand, rang: 3, blick: { abstand: 2.0, winkel: 26, hoehe: 2 } },
          { id: 'ansatz', nur: { schnitt: true }, titel: 'pi_ansatz', satz: 'pi_ansatz_s', mehr: 'pi_ansatz_m', ort: O.ansatz, rang: 3, hell: [lam.stufen[0].mesh], blick: { abstand: 2.0, winkel: 6, hoehe: -8 } },
          { id: 'fleisch', nur: { schnitt: true }, titel: 'pi_fleisch', satz: 'pi_fleisch_s', mehr: 'pi_fleisch_m', ort: O.fleisch, rang: 3, hell: [sHut.mesh, sStiel.mesh], blick: { abstand: 3.0, winkel: 4, hoehe: 6 } }
        ],
        regler: [
          { id: 'reife', titel: 'pi_r_reife', art: 'schieber', min: 0, max: 1, schritt: 0.01, start: 1,
            wechsel: function (wert) { Z.eZ = wert; var s = stufeVon(wert); if (Z.erstE) Z.e = wert; else if (s !== Z.stufe) w.sag('pi_sag_e' + s); Z.stufe = s; Z.erstE = false; Z.neu = true; } },
          { id: 'schnitt', titel: 'pi_r_schnitt', art: 'schalter', start: false,
            wechsel: function (wert) { Z.schalter = !!wert; zielSchnitt(); if (Z.erstS) { Z.c = Z.cZ; setzeSchnitt(); } else if (wert) w.sag('pi_sag_schnitt'); Z.erstS = false; Z.neu = true; } },
          { id: 'hut', titel: 'pi_r_hut', art: 'wahl', start: 'gewoelbt',
            werte: [{ id: 'gewoelbt', titel: 'pi_f_gewoelbt' }, { id: 'kegelig', titel: 'pi_f_kegelig' }, { id: 'flach', titel: 'pi_f_flach' }, { id: 'trichter', titel: 'pi_f_trichter' }, { id: 'gebuckelt', titel: 'pi_f_gebuckelt' }],
            wechsel: function (wert) { var n = Math.max(0, FORMEN.indexOf(wert)); for (k = 0; k < 5; k++) { Z.zf[k] = k === n ? 1 : 0; if (Z.erstH) Z.wf[k] = Z.zf[k]; } if (!Z.erstH) w.sag('pi_sag_' + FORMEN[n]); Z.erstH = false; Z.neu = true; } },
          { id: 'unter', titel: 'pi_r_unter', art: 'wahl', start: 'lamellen',
            werte: [{ id: 'lamellen', titel: 'pi_u_lamellen' }, { id: 'roehren', titel: 'pi_u_roehren' }, { id: 'leisten', titel: 'pi_u_leisten' }, { id: 'stacheln', titel: 'pi_u_stacheln' }],
            wechsel: function (wert) { var n = Math.max(0, UNTER.indexOf(wert)); for (k = 0; k < 4; k++) { Z.zu[k] = k === n ? 1 : 0; if (Z.erstU) Z.wu[k] = Z.zu[k]; } if (!Z.erstU) w.sag('pi_sag_' + UNTER[n]); Z.erstU = false; Z.neu = true; } }
        ],
        zeigen: function (id) { Z.zwang = id === 'fleisch' || id === 'ansatz'; zielSchnitt(); },

        bild: function (dt, t) {
          var bewegt = Z.neu, d, n, f, x, y, z, gr, a;
          for (n = 0; n < 5; n++) { d = Z.zf[n] - Z.wf[n]; if (d > 4e-4 || d < -4e-4) { Z.wf[n] = H.geh(Z.wf[n], Z.zf[n], 3.2, dt); bewegt = true; } else Z.wf[n] = Z.zf[n]; }
          for (n = 0; n < 4; n++) { d = Z.zu[n] - Z.wu[n]; if (d > 4e-4 || d < -4e-4) { Z.wu[n] = H.geh(Z.wu[n], Z.zu[n], 3.2, dt); bewegt = true; } else Z.wu[n] = Z.zu[n]; }
          d = Z.eZ - Z.e; if (d > 2e-4 || d < -2e-4) { Z.e = H.geh(Z.e, Z.eZ, 5, dt); bewegt = true; } else Z.e = Z.eZ;
          d = Z.cZ - Z.c;
          if (d > 1e-4 || d < -1e-4) { Z.c = d > 0 ? Math.min(Z.cZ, Z.c + 2.2 * dt) : Math.max(Z.cZ, Z.c - 1.3 * dt); setzeSchnitt(); bewegt = true; }
          if (bewegt) { Z.neu = false; forme(); }

          /* Sporen: fallen aus den Lamellen, ein Luftzug nimmt sie mit */
          Z.sporen = H.geh(Z.sporen, Z.e > 0.9 ? 1 : 0, 2, dt);
          if (Z.sporen > 0.01) {
            for (n = 0; n < NSP; n++) {
              f = (t * spV[n] * H.tempoFaktor + spP[n]) % 1; a = spT[n]; d = spR[n] * G.Rm;
              x = G.capX + Math.cos(a) * d; z = Math.sin(a) * d; y = G.sporY - f * (G.sporY - 0.04);
              x += f * f * 0.75 + Math.sin(t * 0.6 + spP[n] * 40) * 0.035 * f; z += Math.sin(t * 0.45 + spP[n] * 70) * 0.04 * f - f * f * 0.15;
              gr = Z.sporen * (f < 0.06 ? f / 0.06 : (f > 0.8 ? (1 - f) / 0.2 : 1));
              if (uSchnitt.value.x > 0.5 && z > uSchnitt.value.y) gr = 0;
              sporen.setze(n, x, y, z, gr, t * 0.7 + spP[n] * 20);
            }
            sporen.fertig(); sporen.visible = true;
          } else sporen.visible = false;
          sWasser.takt(dt);
          schimmer.material.opacity = 0.09 + 0.03 * Math.sin(t * 0.4); strahlen.material.opacity = 0.08 + 0.018 * Math.sin(t * 0.23) + 0.008 * Math.sin(t * 0.61);
        },
        folge: function (stoff) { H.folge(stroeme, stoff); }
      };
    }
  });

  /* ================================================================ Texte (de · fr · it · en · es) */
  A.texte({
    pi_titel: { de: 'Der Pilz', fr: 'Le champignon', it: 'Il fungo', en: 'The mushroom', es: 'La seta' },
    pi_satz: {
      de: 'Ein Modell, vom Hut bis zum Myzel.',
      fr: 'Un modèle, du chapeau au mycélium.',
      it: 'Un modello, dal cappello al micelio.',
      en: 'A model, from cap to mycelium.',
      es: 'Un modelo, del sombrero al micelio.'
    },
    pi_mehr: {
      de: 'Hut, Unterseite, Ring, Stiel, Knolle und Scheide sind Merkmale, auf die eine Bestimmung achtet. Darum zeigt man einen Pilz immer ganz, mit der Stielbasis. Farben und Zusammenstellung des Modells sind erfunden und gleichen keiner Art; Sporen und Wasserteilchen sind stark vergrössert gezeichnet.',
      fr: 'Chapeau, dessous, anneau, pied, bulbe et volve sont des caractères observés lors d’une détermination. C’est pourquoi on montre toujours le champignon entier, avec la base du pied. Les couleurs et l’assemblage du modèle sont inventés et ne correspondent à aucune espèce ; les spores et les particules d’eau sont dessinées beaucoup plus grandes.',
      it: 'Cappello, lato inferiore, anello, gambo, bulbo e volva sono caratteri osservati nella determinazione. Per questo il fungo si mostra sempre intero, con la base del gambo. Colori e composizione del modello sono inventati e non corrispondono a nessuna specie; le spore e le particelle d’acqua sono disegnate molto più grandi.',
      en: 'Cap, underside, ring, stem, bulb and volva are features used for identification. That is why a mushroom is always shown whole, including the base of the stem. The colours and the combination of features are invented and match no species; spores and water particles are drawn far larger than they are.',
      es: 'Sombrero, cara inferior, anillo, pie, bulbo y volva son caracteres que se observan en una determinación. Por eso la seta se enseña siempre entera, con la base del pie. Los colores y la combinación del modelo son inventados y no corresponden a ninguna especie; las esporas y las partículas de agua están dibujadas mucho más grandes.'
    },
    pi_hut: { de: 'Hut', fr: 'Chapeau', it: 'Cappello', en: 'Cap', es: 'Sombrero' },
    pi_hut_s: {
      de: 'Der Hut trägt auf seiner Unterseite die Fruchtschicht und schützt sie vor Regen. Seine Form ist ein wichtiges Merkmal.',
      fr: 'Le chapeau porte la couche fertile sur sa face inférieure et la protège de la pluie. Sa forme est un caractère important.',
      it: 'Il cappello porta lo strato fertile sul lato inferiore e lo protegge dalla pioggia. La sua forma è un carattere importante.',
      en: 'The cap carries the spore-producing layer on its underside and shelters it from rain. Its shape is an important feature.',
      es: 'El sombrero lleva la capa fértil en su cara inferior y la protege de la lluvia. Su forma es un carácter importante.'
    },
    pi_hut_m: {
      de: 'Viele Hüte ändern ihre Form mit dem Alter: jung gewölbt, später flach oder trichterförmig. Mit dem Regler „Hut“ siehst du fünf Grundformen.',
      fr: 'Beaucoup de chapeaux changent de forme avec l’âge : convexes quand ils sont jeunes, puis plats ou en entonnoir. Le réglage « Chapeau » montre cinq formes de base.',
      it: 'Molti cappelli cambiano forma con l’età: convessi da giovani, poi piani o a imbuto. Il comando «Cappello» mostra cinque forme di base.',
      en: 'Many caps change shape as they age: convex when young, later flat or funnel-shaped. The “Cap” control shows five basic shapes.',
      es: 'Muchos sombreros cambian de forma con la edad: convexos de jóvenes, luego planos o en embudo. El control «Sombrero» muestra cinco formas básicas.'
    },
    pi_haut: { de: 'Huthaut', fr: 'Cuticule du chapeau', it: 'Cuticola del cappello', en: 'Cap skin', es: 'Cutícula del sombrero' },
    pi_haut_s: {
      de: 'Die äusserste Schicht des Hutes. Sie kann trocken, schmierig, samtig oder schuppig sein; hier ist sie feucht und glatt.',
      fr: 'La couche la plus externe du chapeau. Elle peut être sèche, visqueuse, veloutée ou écailleuse ; ici elle est humide et lisse.',
      it: 'Lo strato più esterno del cappello. Può essere asciutto, viscido, vellutato o squamoso; qui è umido e liscio.',
      en: 'The outermost layer of the cap. It can be dry, slimy, velvety or scaly; here it is moist and smooth.',
      es: 'La capa más externa del sombrero. Puede ser seca, viscosa, aterciopelada o escamosa; aquí está húmeda y lisa.'
    },
    pi_haut_m: {
      de: 'Bei manchen Arten lässt sie sich abziehen, bei anderen nicht. Auch das ist ein Merkmal.',
      fr: 'Chez certaines espèces on peut la peler, chez d’autres non. C’est aussi un caractère.',
      it: 'In alcune specie si può staccare, in altre no. Anche questo è un carattere.',
      en: 'In some species it can be peeled off, in others not. That, too, is a feature.',
      es: 'En algunas especies se puede pelar, en otras no. También eso es un carácter.'
    },
    pi_schuppen: { de: 'Hutflocken (Hüllreste)', fr: 'Flocons (restes du voile)', it: 'Verruche (resti del velo)', en: 'Warts (veil remnants)', es: 'Escamas (restos del velo)' },
    pi_schuppen_s: {
      de: 'Reste der Gesamthülle, die den jungen Pilz umschlossen hat. Beim Aufschirmen des Hutes reisst sie in Stücke.',
      fr: 'Des restes du voile général qui enveloppait le jeune champignon. Quand le chapeau s’ouvre, le voile se déchire en morceaux.',
      it: 'Resti del velo generale che avvolgeva il fungo giovane. Quando il cappello si apre, il velo si strappa in pezzi.',
      en: 'Remnants of the universal veil that enclosed the young mushroom. As the cap expands, the veil tears into pieces.',
      es: 'Restos del velo universal que envolvía a la seta joven. Cuando el sombrero se abre, el velo se rompe en trozos.'
    },
    pi_schuppen_m: {
      de: 'Die Flocken sitzen lose auf der Huthaut. Regen kann sie abwaschen, darum fehlen sie manchmal.',
      fr: 'Les flocons sont posés sur la cuticule sans y adhérer. La pluie peut les emporter : ils manquent donc parfois.',
      it: 'Le verruche poggiano sulla cuticola senza aderirvi. La pioggia può lavarle via: per questo a volte mancano.',
      en: 'The warts sit loosely on the cap skin. Rain can wash them off, so they are sometimes missing.',
      es: 'Las escamas descansan sueltas sobre la cutícula. La lluvia puede arrastrarlas, por eso a veces faltan.'
    },
    pi_rand: { de: 'Hutrand', fr: 'Marge du chapeau', it: 'Margine del cappello', en: 'Cap margin', es: 'Margen del sombrero' },
    pi_rand_s: {
      de: 'Der Rand kann glatt, gerieft, eingerollt oder mit Hüllresten behangen sein. Hier enden die Lamellen.',
      fr: 'La marge peut être lisse, striée, enroulée ou garnie de restes de voile. Les lames se terminent ici.',
      it: 'Il margine può essere liscio, striato, involuto o ornato da resti di velo. Qui terminano le lamelle.',
      en: 'The margin can be smooth, grooved, inrolled or hung with veil remnants. This is where the gills end.',
      es: 'El margen puede ser liso, estriado, enrollado o con restos de velo colgantes. Aquí terminan las láminas.'
    },
    pi_unter: { de: 'Unterseite (Fruchtschicht)', fr: 'Dessous (hyménium)', it: 'Lato inferiore (imenio)', en: 'Underside (hymenium)', es: 'Cara inferior (himenio)' },
    pi_unter_s: {
      de: 'Hier entstehen die Sporen. Die Fruchtschicht (Hymenium) überzieht je nach Art Lamellen, Röhren, Leisten oder Stacheln.',
      fr: 'C’est ici que naissent les spores. Selon l’espèce, la couche fertile (hyménium) tapisse des lames, des tubes, des plis ou des aiguillons.',
      it: 'Qui nascono le spore. A seconda della specie, lo strato fertile (imenio) riveste lamelle, tubuli, pliche o aculei.',
      en: 'This is where the spores form. Depending on the species, the fertile layer (hymenium) covers gills, tubes, ridges or spines.',
      es: 'Aquí se forman las esporas. Según la especie, la capa fértil (himenio) recubre láminas, tubos, pliegues o aguijones.'
    },
    pi_unter_m: {
      de: 'Alle vier Bauweisen vergrössern die Fläche, auf der Sporen wachsen. Wähle mit dem Regler „Unterseite“ und geh hinein, um eine Lamelle im Schnitt zu sehen.',
      fr: 'Ces quatre constructions agrandissent la surface où poussent les spores. Choisis avec le réglage « Dessous », puis entre pour voir une lame en coupe.',
      it: 'Tutte e quattro le strutture aumentano la superficie su cui crescono le spore. Scegli con il comando «Sotto» ed entra per vedere una lamella in sezione.',
      en: 'All four designs enlarge the surface on which spores grow. Choose with the “Underside” control and go inside to see a gill in cross-section.',
      es: 'Las cuatro estructuras aumentan la superficie donde crecen las esporas. Elige con el control «Debajo» y entra para ver una lámina en corte.'
    },
    pi_ansatz: { de: 'Lamellenansatz', fr: 'Insertion des lames', it: 'Attacco delle lamelle', en: 'Gill attachment', es: 'Inserción de las láminas' },
    pi_ansatz_s: {
      de: 'So treffen die Lamellen auf den Stiel: frei, angewachsen oder am Stiel herablaufend.',
      fr: 'La façon dont les lames rejoignent le pied : libres, adnées ou décurrentes le long du pied.',
      it: 'Il modo in cui le lamelle raggiungono il gambo: libere, adnate o decorrenti lungo il gambo.',
      en: 'How the gills meet the stem: free, attached, or running down the stem (decurrent).',
      es: 'La manera en que las láminas llegan al pie: libres, adnatas o decurrentes a lo largo del pie.'
    },
    pi_ansatz_m: {
      de: 'Im Modell wechselt der Ansatz mit der Hutform: Beim Trichter laufen die Lamellen herab. In der Natur ist er ein eigenes Merkmal jeder Art.',
      fr: 'Dans le modèle, l’insertion change avec la forme du chapeau : en entonnoir, les lames descendent sur le pied. Dans la nature, c’est un caractère propre à chaque espèce.',
      it: 'Nel modello l’attacco cambia con la forma del cappello: a imbuto, le lamelle scendono sul gambo. In natura è un carattere proprio di ogni specie.',
      en: 'In the model the attachment changes with the cap shape: in the funnel the gills run down the stem. In nature it is a feature of each species in its own right.',
      es: 'En el modelo la inserción cambia con la forma del sombrero: en embudo, las láminas bajan por el pie. En la naturaleza es un carácter propio de cada especie.'
    },
    pi_huelle: { de: 'Gesamthülle (Velum)', fr: 'Voile général', it: 'Velo generale', en: 'Universal veil', es: 'Velo universal' },
    pi_huelle_s: {
      de: 'Jung steckt der ganze Pilz in einer Hülle. Streckt er sich, reisst sie: Übrig bleiben Scheide und Flocken.',
      fr: 'Jeune, le champignon entier est enfermé dans un voile. Quand il s’allonge, le voile se déchire : il en reste la volve et les flocons.',
      it: 'Da giovane tutto il fungo è chiuso in un velo. Quando si allunga, il velo si strappa: restano la volva e le verruche.',
      en: 'When young, the whole mushroom sits inside a veil. As it stretches, the veil tears: what remains are the volva and the warts.',
      es: 'De joven, toda la seta está dentro de un velo. Al alargarse, el velo se rompe: quedan la volva y las escamas.'
    },
    pi_huelle_m: {
      de: 'Die Hülle schützt den Fruchtkörper, solange er im Boden heranwächst. Schalte den Längsschnitt ein: Hut, Lamellen und Stiel sind im Kleinen schon angelegt. Nicht jeder Pilz hat eine Gesamthülle.',
      fr: 'Le voile protège le champignon tant qu’il grandit dans le sol. Active la coupe longitudinale : chapeau, lames et pied sont déjà ébauchés en petit. Tous les champignons n’ont pas de voile général.',
      it: 'Il velo protegge il corpo fruttifero finché cresce nel terreno. Attiva la sezione longitudinale: cappello, lamelle e gambo sono già abbozzati in piccolo. Non tutti i funghi hanno un velo generale.',
      en: 'The veil protects the fruiting body while it grows in the soil. Switch on the lengthwise cut: cap, gills and stem are already laid out in miniature. Not every mushroom has a universal veil.',
      es: 'El velo protege la seta mientras crece en el suelo. Activa el corte longitudinal: sombrero, láminas y pie ya están esbozados en pequeño. No todas las setas tienen velo universal.'
    },
    pi_ring: { de: 'Ring (Rest der Teilhülle)', fr: 'Anneau (voile partiel)', it: 'Anello (velo parziale)', en: 'Ring (partial veil)', es: 'Anillo (velo parcial)' },
    pi_ring_s: {
      de: 'Die Teilhülle spannt sich beim jungen Pilz vom Hutrand zum Stiel und schützt die Lamellen. Reisst sie, bleibt sie als Ring am Stiel.',
      fr: 'Chez le jeune champignon, le voile partiel est tendu de la marge au pied et protège les lames. Déchiré, il reste en anneau sur le pied.',
      it: 'Nel fungo giovane il velo parziale è teso dal margine del cappello al gambo e protegge le lamelle. Strappato, resta come anello sul gambo.',
      en: 'In the young mushroom the partial veil stretches from the cap margin to the stem and protects the gills. Once torn, it stays on the stem as a ring.',
      es: 'En la seta joven el velo parcial se extiende del margen del sombrero al pie y protege las láminas. Roto, queda como anillo en el pie.'
    },
    pi_ring_m: {
      de: 'Ein Ring kann hängen oder abstehen, häutig oder vergänglich sein. Viele Pilze haben gar keinen.',
      fr: 'Un anneau peut pendre ou s’écarter, être membraneux ou fugace. Beaucoup de champignons n’en ont pas.',
      it: 'Un anello può essere pendente o sporgente, membranoso o fugace. Molti funghi non ne hanno affatto.',
      en: 'A ring can hang down or flare out, be skin-like or short-lived. Many mushrooms have none at all.',
      es: 'Un anillo puede colgar o sobresalir, ser membranoso o fugaz. Muchas setas no tienen ninguno.'
    },
    pi_stiel: { de: 'Stiel', fr: 'Pied', it: 'Gambo', en: 'Stem', es: 'Pie' },
    pi_stiel_s: {
      de: 'Der Stiel hebt den Hut über den Boden, damit die fallenden Sporen in den Luftzug geraten.',
      fr: 'Le pied élève le chapeau au-dessus du sol pour que les spores qui tombent soient prises par les courants d’air.',
      it: 'Il gambo solleva il cappello dal suolo, così le spore che cadono vengono prese dalle correnti d’aria.',
      en: 'The stem lifts the cap above the ground so that the falling spores are caught by moving air.',
      es: 'El pie eleva el sombrero sobre el suelo para que las esporas que caen sean arrastradas por las corrientes de aire.'
    },
    pi_stiel_m: {
      de: 'Merkmale sind seine Form, seine Oberfläche und sein Inneres: voll, wattig gefüllt oder hohl. Schalte dazu den Längsschnitt ein.',
      fr: 'Ses caractères sont sa forme, sa surface et son intérieur : plein, farci ou creux. Active la coupe longitudinale pour le voir.',
      it: 'I suoi caratteri sono la forma, la superficie e l’interno: pieno, farcito o cavo. Attiva la sezione longitudinale per vederlo.',
      en: 'Its features are its shape, its surface and its inside: solid, stuffed or hollow. Switch on the lengthwise cut to see it.',
      es: 'Sus caracteres son la forma, la superficie y el interior: macizo, relleno o hueco. Activa el corte longitudinal para verlo.'
    },
    pi_knolle: { de: 'Knolle (Stielbasis)', fr: 'Bulbe (base du pied)', it: 'Bulbo (base del gambo)', en: 'Bulb (stem base)', es: 'Bulbo (base del pie)' },
    pi_knolle_s: {
      de: 'Das verdickte untere Ende des Stiels. Es steckt oft tief in Streu und Erde.',
      fr: 'L’extrémité inférieure épaissie du pied. Elle est souvent enfouie dans la litière et la terre.',
      it: 'L’estremità inferiore ingrossata del gambo. Spesso è immersa nella lettiera e nel terreno.',
      en: 'The thickened lower end of the stem. It is often buried deep in leaf litter and soil.',
      es: 'El extremo inferior engrosado del pie. A menudo queda hundido en la hojarasca y la tierra.'
    },
    pi_knolle_m: {
      de: 'Ob die Basis knollig, zugespitzt oder wurzelnd ist, gehört zur Bestimmung. Darum dreht man einen Pilz dafür ganz aus dem Boden.',
      fr: 'Que la base soit bulbeuse, effilée ou radicante fait partie de la détermination. C’est pourquoi on sort alors le champignon entier du sol.',
      it: 'Che la base sia bulbosa, appuntita o radicante fa parte della determinazione. Per questo il fungo si estrae intero dal terreno.',
      en: 'Whether the base is bulbous, tapered or rooting is part of identification. That is why a mushroom is twisted out of the ground whole for it.',
      es: 'Que la base sea bulbosa, afilada o radicante forma parte de la determinación. Por eso la seta se saca entera del suelo.'
    },
    pi_scheide: { de: 'Scheide (Volva)', fr: 'Volve', it: 'Volva', en: 'Volva (cup)', es: 'Volva' },
    pi_scheide_s: {
      de: 'Der untere Rest der Gesamthülle: Sie umgibt die Stielbasis wie ein Sack.',
      fr: 'Le reste inférieur du voile général : elle entoure la base du pied comme un sac.',
      it: 'Il resto inferiore del velo generale: avvolge la base del gambo come un sacco.',
      en: 'The lower remnant of the universal veil: it surrounds the stem base like a sack.',
      es: 'El resto inferior del velo universal: rodea la base del pie como un saco.'
    },
    pi_scheide_m: {
      de: 'Die Scheide liegt oft verborgen im Boden; wer den Pilz abschneidet, lässt sie zurück. Nicht jeder Pilz hat eine Gesamthülle: Das Modell zeigt alle Merkmale an einem Körper.',
      fr: 'La volve est souvent cachée dans le sol ; qui coupe le champignon la laisse sur place. Tous les champignons n’ont pas de voile général : le modèle réunit tous les caractères sur un seul corps.',
      it: 'La volva è spesso nascosta nel terreno; chi taglia il fungo la lascia lì. Non tutti i funghi hanno un velo generale: il modello riunisce tutti i caratteri in un solo corpo.',
      en: 'The volva is often hidden in the soil; if you cut the mushroom off, it stays behind. Not every mushroom has a universal veil: the model shows all features on one body.',
      es: 'La volva suele estar oculta en el suelo; quien corta la seta la deja allí. No todas las setas tienen velo universal: el modelo reúne todos los caracteres en un solo cuerpo.'
    },
    pi_fleisch: { de: 'Fleisch (im Schnitt)', fr: 'Chair (en coupe)', it: 'Carne (in sezione)', en: 'Flesh (cut open)', es: 'Carne (en el corte)' },
    pi_fleisch_s: {
      de: 'Das Innere von Hut und Stiel ist ein Flechtgewebe: dicht verflochtene Pilzfäden (Hyphen).',
      fr: 'L’intérieur du chapeau et du pied est un faux tissu : des filaments (hyphes) étroitement entrelacés.',
      it: 'L’interno di cappello e gambo è un falso tessuto: filamenti (ife) fittamente intrecciati.',
      en: 'The inside of cap and stem is a false tissue: densely interwoven fungal threads (hyphae).',
      es: 'El interior del sombrero y del pie es un falso tejido: filamentos (hifas) densamente entrelazados.'
    },
    pi_fleisch_m: {
      de: 'Im Längsschnitt sieht man, wie dick das Fleisch ist, wie die Lamellen ansetzen und ob der Stiel voll oder hohl ist. Bei manchen Arten verfärbt sich die Schnittfläche.',
      fr: 'La coupe longitudinale montre l’épaisseur de la chair, l’insertion des lames et si le pied est plein ou creux. Chez certaines espèces, la surface coupée change de couleur.',
      it: 'La sezione longitudinale mostra lo spessore della carne, l’attacco delle lamelle e se il gambo è pieno o cavo. In alcune specie la superficie tagliata cambia colore.',
      en: 'The lengthwise cut shows how thick the flesh is, how the gills attach and whether the stem is solid or hollow. In some species the cut surface changes colour.',
      es: 'El corte longitudinal muestra el grosor de la carne, la inserción de las láminas y si el pie es macizo o hueco. En algunas especies la superficie cortada cambia de color.'
    },
    pi_myzel: { de: 'Myzel (Pilzgeflecht)', fr: 'Mycélium', it: 'Micelio', en: 'Mycelium', es: 'Micelio' },
    pi_myzel_s: {
      de: 'Der eigentliche Pilz: ein Geflecht feiner Fäden im Boden. Der Fruchtkörper darüber dient der Verbreitung der Sporen.',
      fr: 'Le champignon proprement dit : un réseau de fins filaments dans le sol. Le sporophore au-dessus sert à disperser les spores.',
      it: 'Il fungo vero e proprio: una rete di sottili filamenti nel terreno. Il corpo fruttifero sopra serve a diffondere le spore.',
      en: 'The actual fungus: a web of fine threads in the soil. The fruiting body above it serves to spread the spores.',
      es: 'El hongo propiamente dicho: una red de finos filamentos en el suelo. La seta de encima sirve para dispersar las esporas.'
    },
    pi_myzel_m: {
      de: 'Das Myzel lebt das ganze Jahr im Boden und versorgt den Fruchtkörper mit Wasser und Nährstoffen. Im Modell sind die Fäden dicker gezeichnet, als sie sind.',
      fr: 'Le mycélium vit toute l’année dans le sol et fournit l’eau et les nutriments au champignon visible. Dans le modèle, les filaments sont dessinés plus épais qu’en réalité.',
      it: 'Il micelio vive tutto l’anno nel terreno e rifornisce il corpo fruttifero di acqua e nutrienti. Nel modello i filamenti sono disegnati più spessi del vero.',
      en: 'The mycelium lives in the soil all year round and supplies the fruiting body with water and nutrients. In the model the threads are drawn thicker than they are.',
      es: 'El micelio vive todo el año en el suelo y abastece a la seta de agua y nutrientes. En el modelo los filamentos están dibujados más gruesos de lo real.'
    },
    pi_r_hut: { de: 'Hut', fr: 'Chapeau', it: 'Cappello', en: 'Cap', es: 'Sombrero' },
    pi_f_gewoelbt: { de: 'gewölbt', fr: 'convexe', it: 'convesso', en: 'convex', es: 'convexo' },
    pi_f_kegelig: { de: 'kegelig', fr: 'conique', it: 'conico', en: 'conical', es: 'cónico' },
    pi_f_flach: { de: 'flach', fr: 'plat', it: 'piano', en: 'flat', es: 'plano' },
    pi_f_trichter: { de: 'trichterförmig', fr: 'en entonnoir', it: 'a imbuto', en: 'funnel', es: 'en embudo' },
    pi_f_gebuckelt: { de: 'gebuckelt', fr: 'mamelonné', it: 'umbonato', en: 'umbonate', es: 'mamelonado' },
    pi_r_unter: { de: 'Unterseite', fr: 'Dessous', it: 'Sotto', en: 'Underside', es: 'Debajo' },
    pi_u_lamellen: { de: 'Lamellen', fr: 'Lames', it: 'Lamelle', en: 'Gills', es: 'Láminas' },
    pi_u_roehren: { de: 'Röhren', fr: 'Tubes', it: 'Tubuli', en: 'Tubes', es: 'Tubos' },
    pi_u_leisten: { de: 'Leisten', fr: 'Plis', it: 'Pliche', en: 'Ridges', es: 'Pliegues' },
    pi_u_stacheln: { de: 'Stacheln', fr: 'Aiguillons', it: 'Aculei', en: 'Spines', es: 'Aguijones' },
    pi_r_reife: { de: 'Entwicklung', fr: 'Développement', it: 'Sviluppo', en: 'Growth', es: 'Desarrollo' },
    pi_r_schnitt: { de: 'Längsschnitt', fr: 'Coupe longitudinale', it: 'Sezione longitudinale', en: 'Lengthwise cut', es: 'Corte longitudinal' },
    pi_sag_gewoelbt: {
      de: 'Gewölbt: gleichmässig nach oben gerundet.', fr: 'Convexe : régulièrement bombé vers le haut.', it: 'Convesso: arrotondato in modo regolare verso l’alto.',
      en: 'Convex: evenly rounded upwards.', es: 'Convexo: redondeado de forma regular hacia arriba.'
    },
    pi_sag_kegelig: {
      de: 'Kegelig: nach oben spitz zulaufend.', fr: 'Conique : se terminant en pointe vers le haut.', it: 'Conico: appuntito verso l’alto.',
      en: 'Conical: tapering to a point at the top.', es: 'Cónico: acabado en punta hacia arriba.'
    },
    pi_sag_flach: {
      de: 'Flach: ausgebreitet, der Rand kaum noch gebogen.', fr: 'Plat : étalé, la marge à peine courbée.', it: 'Piano: disteso, il margine appena incurvato.',
      en: 'Flat: spread out, the margin hardly curved any more.', es: 'Plano: extendido, con el margen apenas curvado.'
    },
    pi_sag_trichter: {
      de: 'Trichterförmig: die Mitte vertieft, der Rand hochgezogen. Die Lamellen laufen am Stiel herab.',
      fr: 'En entonnoir : le centre creusé, la marge relevée. Les lames descendent le long du pied.',
      it: 'A imbuto: il centro depresso, il margine rialzato. Le lamelle scendono lungo il gambo.',
      en: 'Funnel-shaped: the centre sunken, the margin raised. The gills run down the stem.',
      es: 'En embudo: el centro hundido y el margen levantado. Las láminas bajan por el pie.'
    },
    pi_sag_gebuckelt: {
      de: 'Gebuckelt: flach mit einem Höcker in der Mitte.', fr: 'Mamelonné : plat avec une bosse au centre.', it: 'Umbonato: piano con una gobba al centro.',
      en: 'Umbonate: flat with a raised boss in the centre.', es: 'Mamelonado: plano con un abultamiento en el centro.'
    },
    pi_sag_lamellen: {
      de: 'Lamellen: dünne Blätter vom Stiel zum Rand, dazwischen kürzere Zwischenlamellen.',
      fr: 'Lames : de fines lamelles du pied à la marge, avec des lamellules plus courtes entre elles.',
      it: 'Lamelle: sottili lamine dal gambo al margine, con lamellule più corte in mezzo.',
      en: 'Gills: thin blades from stem to margin, with shorter ones in between.',
      es: 'Láminas: hojas finas del pie al margen, con laminillas más cortas entre ellas.'
    },
    pi_sag_roehren: {
      de: 'Röhren: eine Schicht feiner Röhrchen. Ihre Öffnungen sind die Poren.', fr: 'Tubes : une couche de fins tubes. Leurs ouvertures sont les pores.',
      it: 'Tubuli: uno strato di sottili tubicini. Le loro aperture sono i pori.', en: 'Tubes: a layer of fine tubes. Their openings are the pores.',
      es: 'Tubos: una capa de tubitos finos. Sus aberturas son los poros.'
    },
    pi_sag_leisten: {
      de: 'Leisten: flache, oft gegabelte Falten, die am Stiel herablaufen.', fr: 'Plis : des crêtes basses, souvent fourchues, qui descendent sur le pied.',
      it: 'Pliche: pieghe basse, spesso forcate, che scendono lungo il gambo.', en: 'Ridges: low, often forked folds that run down the stem.',
      es: 'Pliegues: crestas bajas, a menudo bifurcadas, que bajan por el pie.'
    },
    pi_sag_stacheln: {
      de: 'Stacheln: weiche Zäpfchen, die senkrecht nach unten hängen.', fr: 'Aiguillons : de petites pointes molles qui pendent à la verticale.',
      it: 'Aculei: piccole punte molli che pendono in verticale.', en: 'Spines: soft little teeth that hang straight down.',
      es: 'Aguijones: pequeñas púas blandas que cuelgan en vertical.'
    },
    pi_sag_e0: {
      de: 'Jung: Die Gesamthülle umschliesst den ganzen Fruchtkörper wie ein Ei.', fr: 'Jeune : le voile général enveloppe tout le champignon comme un œuf.',
      it: 'Giovane: il velo generale avvolge tutto il corpo fruttifero come un uovo.', en: 'Young: the universal veil encloses the whole fruiting body like an egg.',
      es: 'Joven: el velo universal envuelve toda la seta como un huevo.'
    },
    pi_sag_e1: {
      de: 'Der Hut durchbricht die Gesamthülle. Unten bleibt die Scheide, auf dem Hut bleiben Flocken.',
      fr: 'Le chapeau perce le voile général. En bas reste la volve, sur le chapeau restent des flocons.',
      it: 'Il cappello rompe il velo generale. In basso resta la volva, sul cappello restano verruche.',
      en: 'The cap breaks through the universal veil. The volva stays at the base, warts stay on the cap.',
      es: 'El sombrero rompe el velo universal. Abajo queda la volva, y sobre el sombrero quedan escamas.'
    },
    pi_sag_e2: {
      de: 'Der Stiel streckt sich. Die Teilhülle spannt sich vom Hutrand zum Stiel und schützt die Lamellen.',
      fr: 'Le pied s’allonge. Le voile partiel est tendu de la marge au pied et protège les lames.',
      it: 'Il gambo si allunga. Il velo parziale è teso dal margine al gambo e protegge le lamelle.',
      en: 'The stem lengthens. The partial veil stretches from the margin to the stem and protects the gills.',
      es: 'El pie se alarga. El velo parcial se extiende del margen al pie y protege las láminas.'
    },
    pi_sag_e3: {
      de: 'Der Hut schirmt auf. Die Teilhülle reisst am Rand und bleibt als Ring am Stiel.',
      fr: 'Le chapeau s’étale. Le voile partiel se déchire à la marge et reste en anneau sur le pied.',
      it: 'Il cappello si apre. Il velo parziale si strappa al margine e resta come anello sul gambo.',
      en: 'The cap opens out. The partial veil tears at the margin and stays on the stem as a ring.',
      es: 'El sombrero se abre. El velo parcial se rompe en el margen y queda como anillo en el pie.'
    },
    pi_sag_e4: {
      de: 'Reif: Sporen fallen aus der Unterseite, der Luftzug trägt sie fort.', fr: 'Mûr : les spores tombent du dessous, les courants d’air les emportent.',
      it: 'Maturo: le spore cadono dal lato inferiore, le correnti d’aria le portano via.', en: 'Mature: spores fall from the underside and moving air carries them away.',
      es: 'Madura: las esporas caen de la cara inferior y las corrientes de aire se las llevan.'
    },
    pi_sag_schnitt: {
      de: 'Längsschnitt: Fleisch, Lamellenansatz und Stielinneres liegen offen.', fr: 'Coupe longitudinale : la chair, l’insertion des lames et l’intérieur du pied sont visibles.',
      it: 'Sezione longitudinale: carne, attacco delle lamelle e interno del gambo sono visibili.', en: 'Lengthwise cut: flesh, gill attachment and the inside of the stem are exposed.',
      es: 'Corte longitudinal: la carne, la inserción de las láminas y el interior del pie quedan a la vista.'
    },
    pi_q1: {
      de: 'Bau und Fachbegriffe des Fruchtkörpers nach Lehrbüchern der Pilzkunde (z. B. Webster & Weber, Introduction to Fungi, 3. Aufl.).',
      fr: 'Structure et vocabulaire du champignon d’après les manuels de mycologie (p. ex. Webster & Weber, Introduction to Fungi, 3e éd.).',
      it: 'Struttura e termini del corpo fruttifero secondo i manuali di micologia (ad es. Webster & Weber, Introduction to Fungi, 3ª ed.).',
      en: 'Structure and terms of the fruiting body following mycology textbooks (e.g. Webster & Weber, Introduction to Fungi, 3rd ed.).',
      es: 'Estructura y términos de la seta según los manuales de micología (p. ej. Webster & Weber, Introduction to Fungi, 3.ª ed.).'
    },
    pi_q2: {
      de: 'Pilzkontrolle in der Schweiz: VAPKO, Schweizerische Vereinigung amtlicher Pilzkontrollorgane (vapko.ch).',
      fr: 'Contrôle des champignons en Suisse : VAPKO, Association suisse des organes officiels de contrôle des champignons (vapko.ch).',
      it: 'Controllo dei funghi in Svizzera: VAPKO, Associazione svizzera degli organi ufficiali di controllo dei funghi (vapko.ch).',
      en: 'Mushroom inspection in Switzerland: VAPKO, the Swiss association of official mushroom inspection bodies (vapko.ch).',
      es: 'Control de setas en Suiza: VAPKO, asociación suiza de los órganos oficiales de control de setas (vapko.ch).'
    },
    pi_q3: {
      de: 'Das Modell gleicht keiner Art: Form, Farben und die Grösse der Teilchen sind zur Verdeutlichung gewählt.',
      fr: 'Le modèle ne ressemble à aucune espèce : formes, couleurs et taille des particules sont choisies pour la clarté.',
      it: 'Il modello non somiglia a nessuna specie: forme, colori e dimensione delle particelle sono scelti per chiarezza.',
      en: 'The model matches no species: shapes, colours and the size of the particles are chosen for clarity.',
      es: 'El modelo no se parece a ninguna especie: las formas, los colores y el tamaño de las partículas se han elegido para mayor claridad.'
    }
  });
})();
