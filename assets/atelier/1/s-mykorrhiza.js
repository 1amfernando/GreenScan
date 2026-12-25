/* GreenScan · Atelier · Szene „Mykorrhiza" (mykorrhiza)
 *
 * Eine feine Baumwurzel mit Ektomykorrhiza im Querschnitt (rund 0,5 mm breit). Vorn die Schnittflaeche: innen der Zentralzylinder,
 * aussen die Rindenzellen, dazwischen (nie in den Zellen) das Hartigsche Netz, ringsum der Pilzmantel. Vom Mantel wachsen Faeden
 * in den Boden, viel feiner als ein Wurzelhaar. Der Regler „Pilz" laesst Mantel, Netz und Faeden wachsen oder verschwinden —
 * und zeigt, wie viel Boden dann noch erschlossen wird.
 *
 * Fachlich (Smith & Read, Mycorrhizal Symbiosis, 3. Aufl.): Der Pilz bleibt bei der Ektomykorrhiza zwischen den Zellen; er
 * erhaelt Zucker und liefert Wasser und Mineralstoffe (vor allem Stickstoff und Phosphor).
 */
(function () {
  'use strict';
  var A = window.GSAtelier;
  if (!A) return;

  A.szene({
    id: 'mykorrhiza', reihe: 'pflanze', breite: 5e-4, eltern: 'wurzelspitze', flaechen: ['boden', 'faser', 'zellen'],
    titel: 'my_titel', satz: 'my_satz', mehr: 'my_mehr', quellen: ['my_q1', 'my_q2'],

    baue: function (w) {
      var T = w.THREE, H = w.H, g = w.gruppe, rnd = w.rnd, q = w.q, st = q.stufe;
      var i, j, k;
      function V(x, y, z) { return new T.Vector3(x, y, z); }
      function klemm(a, b, c) { return H.klemm(a, b, c); }
      var PI2 = Math.PI * 2;
      var M = { stele: 0.33, peri: 0.405, endo: 0.485, r1: 0.665, r2: 0.84, epi: 1.03, mantel: 1.27, lang: 2.0 };
      var dm = new T.Object3D(), fc = new T.Color();
      function lin(hex) { return new T.Color(hex).convertSRGBToLinear(); }

      /* ---------- 1 · Eine Zelle als Schnittflaeche: Vieleck, leicht eingezogen, vorn gewoelbt ---------- */
      function zelle(poly, z0, z1, ein, farbe, seiten) {
        var n = poly.length, cx = 0, cy = 0, a, pos = [], nor = [], col = [], idx = [];
        for (a = 0; a < n; a++) { cx += poly[a][0]; cy += poly[a][1]; }
        cx /= n; cy /= n;
        var P = [];
        for (a = 0; a < n; a++) { var dx = poly[a][0] - cx, dy = poly[a][1] - cy, l = Math.sqrt(dx * dx + dy * dy) || 1, f = Math.max(0.4, 1 - ein / l); P.push([cx + dx * f, cy + dy * f, dx / l, dy / l]); }
        function p(x, y, z, nx, ny, nz, h) { pos.push(x, y, z); var l = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1; nor.push(nx / l, ny / l, nz / l); col.push(farbe.r * h, farbe.g * h, farbe.b * h); return pos.length / 3 - 1; }
        var mitte = p(cx, cy, z1, 0, 0, 1, 1.1), rand_ = [], innen = [];
        for (a = 0; a < n; a++) rand_.push(p(P[a][0], P[a][1], z0 + (z1 - z0) * 0.45, P[a][2], P[a][3], 0.9, 0.82));
        if (seiten) {
          for (a = 0; a < n; a++) innen.push(p(cx + (P[a][0] - cx) * 0.7, cy + (P[a][1] - cy) * 0.7, z1 * 0.99, P[a][2] * 0.3, P[a][3] * 0.3, 1, 1.02));
          for (a = 0; a < n; a++) { var m = (a + 1) % n; idx.push(mitte, innen[a], innen[m], innen[a], rand_[a], rand_[m], innen[a], rand_[m], innen[m]); }
          var o = [], u = [];
          for (a = 0; a < n; a++) { o.push(p(P[a][0], P[a][1], z0 + (z1 - z0) * 0.45, P[a][2], P[a][3], 0, 0.62)); u.push(p(P[a][0], P[a][1], -0.01, P[a][2], P[a][3], 0, 0.45)); }
          for (a = 0; a < n; a++) { var m2 = (a + 1) % n; idx.push(o[a], u[a], u[m2], o[a], u[m2], o[m2]); }
        } else for (a = 0; a < n; a++) idx.push(mitte, rand_[a], rand_[(a + 1) % n]);
        var geo = new T.BufferGeometry();
        geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
        geo.setAttribute('normal', new T.Float32BufferAttribute(nor, 3));
        geo.setAttribute('color', new T.Float32BufferAttribute(col, 3));
        geo.setIndex(idx);
        return geo;
      }
      /* Ring aus Zellen mit unregelmaessigen Waenden; liefert die Wandwinkel (fuer das Netz) */
      function ring(r0, r1, n, dreh, farben, ein, ziel, hoch, detail) {
        var ws = [], a, b;
        for (a = 0; a < n; a++) ws.push(dreh + (a + (rnd() - 0.5) * 0.45) / n * PI2);
        ws.push(ws[0] + PI2);
        var zellen = [];
        for (a = 0; a < n; a++) {
          var w0 = ws[a], w1 = ws[a + 1], poly = [], m = detail || 3, ra = r0 + (rnd() - 0.5) * 0.008, rb = r1 + (rnd() - 0.5) * 0.008;
          for (b = 0; b <= m; b++) { var t = w0 + (w1 - w0) * b / m; poly.push([Math.cos(t) * rb, Math.sin(t) * rb]); }
          for (b = m; b >= 0; b--) { var t2 = w0 + (w1 - w0) * b / m; poly.push([Math.cos(t2) * ra, Math.sin(t2) * ra]); }
          var f = lin(farben[a % farben.length]).multiplyScalar(0.9 + rnd() * 0.22);
          var geo = zelle(poly, 0, hoch * (0.86 + rnd() * 0.28), ein, f, st > 0);
          ziel.push(geo);
          zellen.push({ w: (w0 + w1) / 2, r: (r0 + r1) / 2, dw: w1 - w0 });
        }
        return { waende: ws, zellen: zellen };
      }

      /* ---------- 2 · Schnittflaeche: Zentralzylinder, Endodermis, Rinde, Oberhaut ---------- */
      var zylT = [], rindeT = [], grundMat = H.haut({ art: null, farbe: '#ffffff', ecken: true, rau: 0.55, glanz: 0.25, leuchten: '#2a1c0c', leuchtkraft: 0.3 });
      var steleRing0 = st === 0 ? 4 : 5;
      ring(0.001, 0.075, 3, 0.4, ['#5aa3d6'], 0.01, zylT, 0.07, 2);
      (function () {
        /* Holzteil als Stern mit zwei Armen, Siebteil dazwischen */
        var ringe = [[0.075, 0.165, steleRing0 + 3], [0.165, 0.25, steleRing0 + 8], [0.25, M.stele, steleRing0 + 13]];
        for (var r = 0; r < ringe.length; r++) {
          var n = ringe[r][2], a, ws = [];
          for (a = 0; a < n; a++) ws.push((a + (rnd() - 0.5) * 0.4) / n * PI2);
          ws.push(ws[0] + PI2);
          for (a = 0; a < n; a++) {
            var w0 = ws[a], w1 = ws[a + 1], mw = (w0 + w1) / 2, r0 = ringe[r][0], r1 = ringe[r][1];
            var arm = Math.abs(Math.sin(mw - 0.25)), farbe = arm > 0.86 - r * 0.02 ? '#5aa3d6' : (arm < 0.45 ? '#e8992c' : '#d9bc82');
            var poly = [[Math.cos(w0) * r1, Math.sin(w0) * r1], [Math.cos(mw) * r1, Math.sin(mw) * r1], [Math.cos(w1) * r1, Math.sin(w1) * r1], [Math.cos(w1) * r0, Math.sin(w1) * r0], [Math.cos(mw) * r0, Math.sin(mw) * r0], [Math.cos(w0) * r0, Math.sin(w0) * r0]];
            zylT.push(zelle(poly, 0, 0.065 * (0.85 + rnd() * 0.3), farbe === '#5aa3d6' ? 0.013 : 0.007, lin(farbe).multiplyScalar(0.9 + rnd() * 0.2), st > 0));
          }
        }
      })();
      ring(M.stele, M.peri, st === 0 ? 16 : 24, 0.1, ['#cdab6c'], 0.006, zylT, 0.06, 2);
      ring(M.peri, M.endo, st === 0 ? 18 : 26, 0.23, ['#b8733a', '#a96a35'], 0.006, rindeT, 0.065, 2);
      var c1 = ring(M.endo, M.r1, 17, 0.05, ['#e0c48a', '#d8b878'], 0.012, rindeT, 0.085, 4);
      var c2 = ring(M.r1, M.r2, 19, 0.21, ['#e6cb92', '#dbbd7e'], 0.03, rindeT, 0.085, 4);
      var c3 = ring(M.r2, M.epi, 22, 0.09, ['#d8ae6e', '#cda05f', '#e0b97a'], 0.03, rindeT, 0.09, 3);
      var zylMesh = new T.Mesh(H.zusammen(zylT), grundMat); g.add(zylMesh);
      var rindeMat = grundMat.clone();
      var rindeMesh = new T.Mesh(H.zusammen(rindeT), rindeMat); g.add(rindeMesh);
      /* Zellkerne und Zellsaftraeume in den grossen Rindenzellen */
      var vakT = [], kernT = [];
      [c1, c2, c3].forEach(function (c, nr) {
        for (var a = 0; a < c.zellen.length; a++) {
          var z = c.zellen[a], r = z.r + (rnd() - 0.5) * 0.02, halbr = (nr === 2 ? 0.055 : 0.052), halbw = z.r * z.dw * 0.27;
          var poly = [], b;
          for (b = 0; b < 10; b++) { var t = b / 10 * PI2, rr = r + Math.cos(t) * halbr, ww = z.w + Math.sin(t) * halbw / r; poly.push([Math.cos(ww) * rr, Math.sin(ww) * rr]); }
          vakT.push(zelle(poly, 0.085, 0.115, 0.002, lin('#efe2bd'), false));
          var kr = z.r + (rnd() - 0.5) * 0.08, kw = z.w + (rnd() - 0.5) * z.dw * 0.4, kern = [];
          for (b = 0; b < 8; b++) { var t2 = b / 8 * PI2; kern.push([Math.cos(kw) * kr + Math.cos(t2) * 0.021, Math.sin(kw) * kr + Math.sin(t2) * 0.021]); }
          kernT.push(zelle(kern, 0.115, 0.135, 0, lin('#9a5450'), false));
        }
      });
      g.add(new T.Mesh(H.zusammen(vakT), grundMat)); g.add(new T.Mesh(H.zusammen(kernT), grundMat));
      /* Zellwandgrund: eine Scheibe hinter den Zellen */
      var wandScheibe = new T.Mesh(new T.CircleGeometry(M.epi, st === 0 ? 28 : 56), H.haut({ art: null, farbe: '#5a3c1c', rau: 0.9, leuchten: '#2a1606', leuchtkraft: 0.4 }));
      wandScheibe.position.z = -0.004; g.add(wandScheibe);

      /* Wurzelkoerper nach hinten: Oberhautzellen auf dem Zylinder, rundes Ende */
      var koerperMat = H.haut({ art: 'zellen', farbe: '#a9763c', mass: [9, 5], rau: 0.7, relief: 0.05 });
      var zylG = new T.CylinderGeometry(M.epi - 0.005, M.epi - 0.02, M.lang, st === 0 ? 28 : 48, 1, true);
      H.lege(zylG, 0, 0, -M.lang / 2, 1, 1, 1, Math.PI / 2); g.add(new T.Mesh(zylG, koerperMat));
      var kappe = new T.SphereGeometry(M.epi - 0.02, st === 0 ? 24 : 40, st === 0 ? 8 : 14, 0, PI2, 0, Math.PI / 2);
      H.lege(kappe, 0, 0, -M.lang, 1, 1, 0.75, -Math.PI / 2); g.add(new T.Mesh(kappe, koerperMat));

      /* ---------- 3 · Hartigsches Netz: in den Waenden der aeusseren Schichten, nie in einer Zelle ---------- */
      var netzT = [], netzDicke = [0.019, 0.018];
      function netzFaden(pts, r) {
        var kurve = H.bahn(pts, { spannung: 0.3 });
        netzT.push(H.rohr(kurve, r, { lang: st === 0 ? pts.length * 2 : pts.length * 4, rund: st === 0 ? 3 : 5, kappen: false }));
      }
      function wp(winkel, r, z) { return V(Math.cos(winkel) * r, Math.sin(winkel) * r, z === undefined ? 0.092 : z); }
      function radial(ws, r0, r1, dicke, versatz) {
        for (var a = 0; a < ws.length - 1; a++) {
          var w0 = ws[a], pts = [], b, n = 5;
          for (b = n; b >= 0; b--) pts.push(wp(w0 + (b && b < n ? (rnd() - 0.5) * versatz / r1 : 0), r0 + (r1 - r0) * b / n));
          netzFaden(pts, dicke);
          /* kurze Seitenzweige in die Wand hinein (fingerfoermig) */
          if (st) for (b = 1; b <= 2; b++) {
            var rr = r0 + (r1 - r0) * b / 3 + (rnd() - 0.5) * 0.02, s = b % 2 ? 1 : -1;
            netzFaden([wp(w0, rr, 0.092), wp(w0 + s * 0.02 / rr, rr - 0.016, 0.098), wp(w0 + s * 0.036 / rr, rr - 0.034, 0.092)], 0.009);
          }
        }
      }
      radial(c3.waende, M.r2, M.epi + 0.02, netzDicke[0], 0.018);
      radial(c2.waende, M.r1 + 0.012, M.r2, netzDicke[1], 0.018);
      (function () {                                            // Ringwand zwischen den beiden aeusseren Schichten
        var n = 22, a;
        for (a = 0; a < n; a++) {
          var w0 = a / n * PI2, pts = [], b;
          for (b = 0; b <= 4; b++) pts.push(wp(w0 + b / 4 * PI2 / n, M.r2 + (b && b < 4 ? (rnd() - 0.5) * 0.018 : 0)));
          netzFaden(pts, 0.016);
        }
      })();
      var netzMat = H.haut({ art: null, farbe: '#ffffff', rau: 0.45, leuchten: '#e6f0ff', leuchtkraft: 0.55 });
      /* das Netz waechst von aussen nach innen: die Faeden nach ihrem Abstand ordnen */
      netzT.sort(function (a, b) { var p = a.attributes.position, q2 = b.attributes.position; return Math.hypot(q2.getX(0), q2.getY(0)) - Math.hypot(p.getX(0), p.getY(0)); });
      var netzGeo = H.zusammen(netzT), netz = new T.Mesh(netzGeo, netzMat); g.add(netz);
      var netzN = netzGeo.index.count;

      /* ---------- 4 · Pilzmantel: geschnittene Faeden vorn, verwobene Faeden auf der Flaeche ---------- */
      var mantel = new T.Group(); g.add(mantel);
      var mantelGrund = new T.Mesh(new T.RingGeometry(M.epi + 0.012, M.mantel - 0.02, st === 0 ? 32 : 64, 1), H.haut({ art: null, farbe: '#9c8f74', rau: 0.9, leuchten: '#3a3220', leuchtkraft: 0.4 }));
      mantelGrund.position.z = 0.002; mantel.add(mantelGrund);
      /* Querschnitte der Faeden: heller Ring, dunklere Mitte */
      function hyphenKreis(seg) {
        var z = [], a = new T.RingGeometry(0.55, 1, seg, 1), b = new T.CircleGeometry(0.55, seg);
        H.faerbe(a, lin('#e8dcc0')); H.faerbe(b, lin('#927f5c')); H.lege(a, 0, 0, 0.004); H.lege(b, 0, 0, 0.002);
        z.push(a, b); return H.zusammen(z);
      }
      var hkN = st === 0 ? 260 : (st === 1 ? 440 : 650);
      var hk = new T.InstancedMesh(hyphenKreis(st === 2 ? 8 : 6), H.haut({ art: null, farbe: '#ffffff', ecken: true, rau: 0.6, leuchten: '#4a3e28', leuchtkraft: 0.4 }), hkN);
      var hkOrt = [], versuche = 0, hb = [];
      while (hkOrt.length < hkN && versuche++ < hkN * 30) {
        var a0 = rnd() * PI2, r0 = M.epi + 0.02 + Math.sqrt(rnd()) * (M.mantel - M.epi - 0.03), rad = 0.017 + rnd() * 0.02;
        var x0 = Math.cos(a0) * r0, y0 = Math.sin(a0) * r0, ok = true;
        for (j = 0; j < hkOrt.length; j++) { var o = hkOrt[j], dx = o[0] - x0, dy = o[1] - y0, mn = (o[2] + rad) * 0.82; if (dx * dx + dy * dy < mn * mn) { ok = false; break; } }
        if (ok) hkOrt.push([x0, y0, rad]);
      }
      for (i = 0; i < hkOrt.length; i++) {
        var o1 = hkOrt[i]; dm.position.set(o1[0], o1[1], 0.022 + rnd() * 0.02); dm.rotation.set((rnd() - 0.5) * 0.3, (rnd() - 0.5) * 0.3, rnd() * 6); dm.scale.set(o1[2] * (0.9 + rnd() * 0.3), o1[2], 1); dm.updateMatrix(); hk.setMatrixAt(i, dm.matrix);
        fc.setScalar(0.82 + rnd() * 0.3); hk.setColorAt(i, fc);
      }
      hk.count = hkOrt.length; mantel.add(hk);
      /* Mantelflaeche hinten: dichtes Gewebe aus verschlungenen Faeden */
      var mhZ = new T.CylinderGeometry(M.mantel - 0.07, M.mantel - 0.1, M.lang, st === 0 ? 24 : 40, 1, true);
      H.lege(mhZ, 0, 0, -M.lang / 2 - 0.012, 1, 1, 1, Math.PI / 2);
      var mhK = new T.SphereGeometry(M.mantel - 0.1, st === 0 ? 20 : 36, st === 0 ? 7 : 12, 0, PI2, 0, Math.PI / 2);
      H.lege(mhK, 0, 0, -M.lang - 0.012, 1, 1, 0.75, -Math.PI / 2);
      var mantelMat = H.haut({ art: 'faser', farbe: '#a4946e', mass: [7, 2], rau: 0.8, relief: 0.06 });
      mantel.add(new T.Mesh(H.zusammen([mhZ, mhK]), mantelMat));
      var webT = [], nWeb = st === 0 ? 60 : (st === 1 ? 110 : 170);
      for (i = 0; i < nWeb; i++) {
        var th = rnd() * PI2, zz = -rnd() * (M.lang + 0.45), pts = [], dth = (rnd() - 0.5) * 0.5, dz = (rnd() - 0.5) * 0.5;
        for (j = 0; j < 5; j++) {
          th += dth * 0.45 + (rnd() - 0.5) * 0.25; zz += dz * 0.35 + (rnd() - 0.5) * 0.15;
          var zc = klemm(zz, -M.lang - 0.7, -0.03), rc = M.mantel - 0.06 + rnd() * 0.07;
          if (zc < -M.lang) { var kk = (-M.lang - zc) / (0.75 * (M.mantel - 0.1)); rc *= Math.sqrt(Math.max(0.05, 1 - kk * kk)); }
          pts.push(V(Math.cos(th) * rc, Math.sin(th) * rc, zc));
        }
        webT.push(H.rohr(H.bahn(pts), 0.014 + rnd() * 0.012, { lang: st === 0 ? 8 : 14, rund: st === 0 ? 3 : (st === 1 ? 4 : 5), kappen: false }));
      }
      var webGeo = H.zusammen(webT), web = new T.Mesh(webGeo, H.haut({ art: null, farbe: '#cfc09c', rau: 0.6, leuchten: '#4a3c1c', leuchtkraft: 0.2 })); mantel.add(web);

      /* ---------- 5 · Boden: Koerner mit Wasserfilm ---------- */
      var koerner = [];
      function frei(x, y, z, r) {
        if (Math.sqrt(x * x + y * y) < M.mantel + r + 0.22) return false;
        for (var n = 0; n < koerner.length; n++) { var o = koerner[n], dx = o[0] - x, dy = o[1] - y, dz2 = o[2] - z; if (dx * dx + dy * dy + dz2 * dz2 < (o[3] + r) * (o[3] + r)) return false; }
        return true;
      }
      /* die Koerner, an denen Faeden enden: rundum, im freien Bereich des Hochformats */
      var ZIELE = [[1.78, 0.75, -0.15, 0.27], [-1.82, 0.35, -0.2, 0.3], [0.55, 2.35, -0.1, 0.3], [-1.05, 2.05, -0.25, 0.24], [-1.55, -1.75, -0.1, 0.3],
        [0.3, -2.45, -0.15, 0.28], [1.7, -1.35, -0.2, 0.25], [1.45, 2.0, -0.5, 0.2], [-2.0, -0.75, -0.4, 0.2], [2.1, -0.25, -0.55, 0.22]];
      for (i = 0; i < ZIELE.length; i++) koerner.push([ZIELE[i][0], ZIELE[i][1], ZIELE[i][2], ZIELE[i][3], 1]);
      var soll = st === 0 ? 24 : (st === 1 ? 34 : 46), tr = 0;
      while (koerner.length < soll && tr++ < 2500) {
        var kx = (rnd() - 0.5) * 6.4, ky = (rnd() - 0.5) * 7.2, kz = -2.4 + rnd() * 2.2, kr = 0.1 + rnd() * rnd() * 0.3;
        if (frei(kx, ky, kz, kr)) koerner.push([kx, ky, kz, kr, rnd() < 0.3 ? 1 : 0]);
      }
      var bodenMat = H.haut({ art: 'boden', farbe: '#ffffff', mass: 2, rau: 0.92, relief: 0.045 });
      var toene = ['#74502f', '#543822', '#8a6236', '#432c1c', '#7c5c42'];
      var kg = new T.IcosahedronGeometry(1, st === 2 ? 2 : 1); H.verforme(kg, 0.32, 1.7, 3); kg.computeVertexNormals();
      var kg2 = new T.IcosahedronGeometry(1, st === 2 ? 2 : 1); H.verforme(kg2, 0.36, 1.4, 9); kg2.computeVertexNormals();
      [kg, kg2].forEach(function (geo, nr) {
        var n = 0, a; for (a = 0; a < koerner.length; a++) if (a % 2 === nr) n++;
        var m = new T.InstancedMesh(geo, bodenMat, n), c = 0;
        for (a = 0; a < koerner.length; a++) if (a % 2 === nr) {
          var o = koerner[a]; dm.position.set(o[0], o[1], o[2]); dm.rotation.set(rnd() * 6, rnd() * 6, rnd() * 6); dm.scale.set(o[3] * (1 + rnd() * 0.15), o[3] * (0.85 + rnd() * 0.18), o[3]); dm.updateMatrix(); m.setMatrixAt(c, dm.matrix);
          fc.copy(lin(toene[(a * 3) % toene.length])).multiplyScalar(1.15 + rnd() * 0.5); m.setColorAt(c, fc); c++;
        }
        m.frustumCulled = false; g.add(m);
      });
      var kruN = st === 0 ? 70 : (st === 1 ? 150 : 240), kru = new T.InstancedMesh(new T.IcosahedronGeometry(1, 0), bodenMat, kruN), kc = 0;
      for (i = 0; i < kruN * 3 && kc < kruN; i++) {
        var cx = (rnd() - 0.5) * 7, cy = (rnd() - 0.5) * 8, cz = -2.5 + rnd() * 2.2, cr = 0.015 + rnd() * rnd() * 0.06;
        if (Math.sqrt(cx * cx + cy * cy) < M.mantel + 0.2) continue;
        dm.position.set(cx, cy, cz); dm.rotation.set(rnd() * 6, rnd() * 6, rnd() * 6); dm.scale.set(cr * 1.2, cr * 0.85, cr); dm.updateMatrix(); kru.setMatrixAt(kc, dm.matrix);
        fc.copy(lin(toene[i % toene.length])).multiplyScalar(1.0 + rnd() * 0.6); kru.setColorAt(kc, fc); kc++;
      }
      kru.count = kc; kru.frustumCulled = false; g.add(kru);
      var filme = []; for (i = 0; i < koerner.length; i++) if (koerner[i][4]) filme.push(koerner[i]);
      var filmMat = H.glas({ farbe: '#5ab4ee', durchsicht: 0.92, rand: 0.42, rau: 0.02, glanz: 1.6, leuchten: '#1c6c9c', leuchtkraft: 0.3 });
      var filmG = new T.IcosahedronGeometry(1, st === 2 ? 2 : 1); H.verforme(filmG, 0.12, 1.8, 5); filmG.computeVertexNormals();
      var film = new T.InstancedMesh(filmG, filmMat, filme.length);
      for (i = 0; i < filme.length; i++) { var f1 = filme[i]; dm.position.set(f1[0], f1[1], f1[2]); dm.rotation.set(rnd() * 6, rnd() * 6, rnd() * 6); dm.scale.setScalar(f1[3] * 1.2); dm.updateMatrix(); film.setMatrixAt(i, dm.matrix); }
      film.renderOrder = 3; film.frustumCulled = false; g.add(film);

      /* ---------- 6 · Pilzfaeden im Boden (wachsen von innen nach aussen) ---------- */
      var stuecke = [];                                         // {r: Abstand von der Achse, geo}
      function ausKorn(p, rr) {
        for (var n = 0; n < koerner.length; n++) {
          var o = koerner[n], dx = p.x - o[0], dy = p.y - o[1], dz3 = p.z - o[2], l = Math.sqrt(dx * dx + dy * dy + dz3 * dz3), mn = o[3] * 1.04 + rr;
          if (l < mn) { l = l || 1e-3; p.x = o[0] + dx / l * mn; p.y = o[1] + dy / l * mn; p.z = o[2] + dz3 / l * mn; }
        }
        var ra = Math.sqrt(p.x * p.x + p.y * p.y);
        if (p.z < 0.05 && ra < M.mantel) { p.x *= M.mantel / ra; p.y *= M.mantel / ra; }
        return p;
      }
      var segL = st === 0 ? 0.3 : (st === 1 ? 0.21 : 0.15);
      /** ein Faden: Punktfolge; wird in kurze Rohrstuecke zerlegt, damit er sichtbar wachsen kann */
      function faden(pts, r0, r1) {
        var kurve = H.bahn(pts), L = kurve.getLength(), n = Math.max(2, Math.round(L / segL)), a, alt = kurve.getPointAt(0);
        for (a = 0; a < n; a++) {
          var u0 = a / n, u1 = (a + 1) / n, p0 = kurve.getPointAt(u0), p1 = kurve.getPointAt(u1), m = kurve.getPointAt((u0 + u1) / 2);
          var teil = H.bahn([p0, m, p1]);
          stuecke.push({ r: Math.sqrt(m.x * m.x + m.y * m.y) + (-m.z) * 0.1, geo: H.rohr(teil, (function (ua, ub) { return function (u) { return H.misch(r0, r1, ua + (ub - ua) * u); }; })(u0, u1), { lang: st === 0 ? 1 : 2, rund: st === 0 ? 3 : (st === 1 ? 4 : 5), kappen: false }) });
        }
        void alt;
        return kurve;
      }
      function wandern(von, nach, n, wild) {
        var pts = [von], a;
        for (a = 1; a < n; a++) {
          var t = a / n, p = V(H.misch(von.x, nach.x, t) + (rnd() - 0.5) * wild, H.misch(von.y, nach.y, t) + (rnd() - 0.5) * wild, H.misch(von.z, nach.z, t) + (rnd() - 0.5) * wild * 0.7);
          pts.push(ausKorn(p, 0.025));
        }
        pts.push(nach);
        return pts;
      }
      var hauptWege = [];                                       // Bahnen vom Korn zur Wurzel (fuer die Stroeme)
      for (i = 0; i < ZIELE.length; i++) {
        var z1 = koerner[i], w1 = Math.atan2(z1[1], z1[0]) + (rnd() - 0.5) * 0.35;
        var start = V(Math.cos(w1) * (M.mantel - 0.03), Math.sin(w1) * (M.mantel - 0.03), 0.0 - (i % 3) * 0.05);
        /* Ziel: an der Oberflaeche des Korns, auf der Seite der Wurzel */
        var d = Math.sqrt(z1[0] * z1[0] + z1[1] * z1[1]), ende = V(z1[0] - z1[0] / d * z1[3] * 1.05, z1[1] - z1[1] / d * z1[3] * 1.05, z1[2] + z1[3] * 0.6);
        var pts2 = wandern(start, ende, 7, 0.28);
        hauptWege.push({ pts: pts2, w: w1, ziel: ende });
        faden(pts2, 0.022, 0.012);
        /* am Korn herumgreifen und weiter verzweigen */
        var um = [ende];
        for (k = 1; k <= 3; k++) { var aw = Math.atan2(z1[1], z1[0]) + Math.PI + k * (i % 2 ? 0.7 : -0.7); um.push(V(z1[0] + Math.cos(aw) * z1[3] * 1.1, z1[1] + Math.sin(aw) * z1[3] * 1.1, z1[2] + z1[3] * (0.65 - k * 0.12))); }
        faden(um, 0.011, 0.006);
        var seiten = st === 0 ? 2 : 3;
        for (k = 1; k <= seiten; k++) {
          var p0 = pts2[Math.min(pts2.length - 2, 1 + k)].clone(), ww = w1 + (k % 2 ? 1 : -1) * (0.5 + rnd() * 0.7), L2 = 0.55 + rnd() * 0.7;
          var e2 = V(p0.x + Math.cos(ww) * L2, p0.y + Math.sin(ww) * L2, klemm(p0.z + (rnd() - 0.5) * 0.7, -1.2, 0.25));
          var z2 = wandern(p0, ausKorn(e2, 0.02), 4, 0.25);
          faden(z2, 0.012, 0.006);
          if (st) { var p3 = z2[2].clone(), ww2 = ww + (rnd() - 0.5) * 2.4; faden(wandern(p3, ausKorn(V(p3.x + Math.cos(ww2) * 0.45, p3.y + Math.sin(ww2) * 0.45, klemm(p3.z + (rnd() - 0.5) * 0.5, -1.3, 0.3)), 0.015), 3, 0.18), 0.008, 0.005); }
        }
      }
      /* Faeden ringsum, auch hinten am Wurzelkoerper */
      var mehr = st === 0 ? 12 : (st === 1 ? 22 : 34);
      for (i = 0; i < mehr; i++) {
        var w2 = i / mehr * PI2 + rnd() * 0.4, zz2 = -rnd() * M.lang, s2 = V(Math.cos(w2) * (M.mantel - 0.05), Math.sin(w2) * (M.mantel - 0.05), zz2);
        var R2 = 1.9 + rnd() * 0.9, e3 = V(Math.cos(w2 + (rnd() - 0.5) * 0.6) * R2 * 0.95, Math.sin(w2 + (rnd() - 0.5) * 0.6) * R2 * 1.15, zz2 + (rnd() - 0.5) * 0.8);
        var z3 = wandern(s2, ausKorn(e3, 0.02), 5, 0.3);
        faden(z3, 0.016, 0.006);
        var p4 = z3[2].clone(), w4 = w2 + (rnd() < 0.5 ? -1 : 1) * 0.9;
        faden(wandern(p4, ausKorn(V(p4.x + Math.cos(w4) * 0.6, p4.y + Math.sin(w4) * 0.6, p4.z + (rnd() - 0.5) * 0.4), 0.015), 3, 0.2), 0.009, 0.005);
      }
      stuecke.sort(function (a, b) { return a.r - b.r; });
      var fadenGeos = [], grenzen = [0], sum = 0;
      for (i = 0; i < stuecke.length; i++) { fadenGeos.push(stuecke[i].geo); sum += stuecke[i].geo.index.count; grenzen.push(sum); }
      var fadenGeo = H.zusammen(fadenGeos);
      var fadenMat = H.haut({ art: null, farbe: '#f3ecdc', rau: 0.55, leuchten: '#a89c84', leuchtkraft: 0.4 });
      var faeden = new T.Mesh(fadenGeo, fadenMat); faeden.frustumCulled = false; g.add(faeden);
      var stN = stuecke.length;

      /* ---------- 7 · Ohne Pilz: die eigenen Wurzelhaare, kurz und dick ---------- */
      var haare = new T.Group(); g.add(haare);
      var haarT = [], haarWege = [];
      var nH = st === 0 ? 14 : 22;
      for (i = 0; i < nH; i++) {
        var a2 = i / nH * PI2 + (rnd() - 0.5) * 0.2, z4 = i % 2 ? -rnd() * 0.3 : -0.25 - rnd() * 1.2, L3 = 0.45 + rnd() * 0.35;
        var hpts = [V(Math.cos(a2) * (M.epi - 0.04), Math.sin(a2) * (M.epi - 0.04), z4)];
        for (j = 1; j <= 4; j++) { var rr = M.epi - 0.04 + L3 * j / 4, ab = a2 + (rnd() - 0.5) * 0.14; hpts.push(ausKorn(V(Math.cos(ab) * rr, Math.sin(ab) * rr, z4 + (rnd() - 0.5) * 0.16), 0.04)); }
        haarWege.push(hpts);
        haarT.push(H.rohr(H.bahn(hpts), function (u) { return 0.042 * (u > 0.9 ? Math.sqrt(Math.max(0.1, 1 - (u - 0.9) * 9)) : 1 - u * 0.1); }, { lang: st === 0 ? 8 : 14, rund: st === 0 ? 4 : 7, kappen: true }));
      }
      var haarMesh = new T.Mesh(H.zusammen(haarT), H.haut({ art: null, farbe: '#cbab6e', rau: 0.42, glanz: 0.45, leuchten: '#4a3410', leuchtkraft: 0.3 })); haare.add(haarMesh);

      /* ---------- 8 · Erschlossener Boden: ein ruhiger Saum, der waechst ---------- */
      function saumGeo(n) {
        var pos = new Float32Array((n + 1) * 2 * 3), col = new Float32Array((n + 1) * 2 * 3), idx = [], a;
        for (a = 0; a < n; a++) { var o = a * 2; idx.push(o, o + 1, o + 3, o, o + 3, o + 2); }
        for (a = 0; a <= n; a++) { col[a * 6] = col[a * 6 + 1] = col[a * 6 + 2] = 0; col[a * 6 + 3] = col[a * 6 + 4] = col[a * 6 + 5] = 1; }
        var geo = new T.BufferGeometry(); geo.setAttribute('position', new T.BufferAttribute(pos, 3)); geo.setAttribute('color', new T.BufferAttribute(col, 3)); geo.setIndex(idx);
        return geo;
      }
      var NS = 120, saum = saumGeo(NS), saumMat = new T.MeshBasicMaterial({ color: lin('#8fe0b0'), vertexColors: true, transparent: true, opacity: 0.11, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide });
      var saumMesh = new T.Mesh(saum, saumMat); saumMesh.renderOrder = 2; saumMesh.frustumCulled = false; g.add(saumMesh);
      var strichN = 90, strich = new T.InstancedMesh(new T.PlaneGeometry(0.075, 0.018), new T.MeshBasicMaterial({ color: lin('#bfeed0'), transparent: true, opacity: 0.55, depthWrite: false }), strichN);
      strich.renderOrder = 4; strich.frustumCulled = false; g.add(strich);
      function setzeSaum(f) {
        var rx = H.misch(1.55, 2.3, f), ry = H.misch(1.55, 3.0, f), p = saum.attributes.position.array, a;
        for (a = 0; a <= NS; a++) {
          var t = a / NS * PI2, c = Math.cos(t), s = Math.sin(t), welle = 1;
          p[a * 6] = c * (rx * 0.55); p[a * 6 + 1] = s * (ry * 0.55); p[a * 6 + 2] = -0.35;
          p[a * 6 + 3] = c * rx * welle; p[a * 6 + 4] = s * ry * welle; p[a * 6 + 5] = -0.35;
        }
        saum.attributes.position.needsUpdate = true;
        for (a = 0; a < strichN; a++) {
          var t2 = a / strichN * PI2, c2x = Math.cos(t2), s2x = Math.sin(t2), welle2 = 1;
          dm.position.set(c2x * rx * welle2, s2x * ry * welle2, -0.34); dm.rotation.set(0, 0, Math.atan2(c2x * ry, -s2x * rx)); dm.scale.set(1, 1, 1); dm.updateMatrix(); strich.setMatrixAt(a, dm.matrix);
        }
        strich.instanceMatrix.needsUpdate = true;
      }

      /* ---------- 9 · Der Tausch: Zucker nach aussen, Wasser und Mineralstoffe nach innen ---------- */
      function pkt(w0, r, z) { return V(Math.cos(w0) * r, Math.sin(w0) * r, z); }
      var einWege = [], zuckerWege = [], haarWegeK = [], Zf = 0.19;
      for (i = 0; i < hauptWege.length; i++) {
        var hw = hauptWege[i], wa = hw.w;
        /* Wand in der Naehe suchen: dort laeuft es durch das Netz */
        var best = wa, ab2 = 9, ws = c3.waende;
        for (j = 0; j < ws.length - 1; j++) { var d2 = Math.abs(Math.atan2(Math.sin(ws[j] - wa), Math.cos(ws[j] - wa))); if (d2 < ab2) { ab2 = d2; best = ws[j]; } }
        var rein = hw.pts.slice().reverse().map(function (p) { return p.clone(); });
        rein.push(pkt(best, M.mantel - 0.03, 0.1), pkt(best, M.epi, Zf), pkt(best, M.r2 - 0.03, Zf), pkt(best + 0.06, M.r1, Zf), pkt(best + 0.03, M.endo, Zf), pkt(best, M.peri, Zf), pkt(best - 0.02, 0.16, Zf), pkt(best, 0.05, Zf));
        einWege.push(H.bahn(rein, { spannung: 0.3 }));
        var zw = best + 0.11 + (i % 2) * 0.05;
        var zp = [pkt(zw + 0.2, 0.22, Zf), pkt(zw + 0.05, M.peri, Zf), pkt(zw, M.endo, Zf), pkt(zw - 0.03, M.r1, Zf), pkt(best + 0.025, M.r2 - 0.02, Zf), pkt(best + 0.02, M.epi - 0.02, Zf), pkt(best + 0.05, M.mantel - 0.05, Zf)];
        for (j = 1; j < 5; j++) zp.push(hw.pts[j].clone().add(V(0, 0, 0.045)));
        zuckerWege.push(H.bahn(zp, { spannung: 0.3 }));
      }
      for (i = 0; i < haarWege.length; i += 2) {
        var hp = haarWege[i].slice().reverse(), ang = Math.atan2(haarWege[i][0].y, haarWege[i][0].x);
        var q3 = hp.map(function (p) { return p.clone(); });
        q3.push(pkt(ang, M.epi - 0.08, Zf), pkt(ang, M.r1, Zf), pkt(ang, M.endo, Zf), pkt(ang, 0.08, Zf));
        haarWegeK.push(H.bahn(q3, { spannung: 0.3 }));
      }
      var gr = 0.078;
      var sWasser = H.strom({ stoff: 'wasser', bahn: einWege, n: 60, tempo: 0.34, streuung: 0.012, groesse: gr * 0.92, ende: 0.07, samen: 3 });
      var sMin = H.strom({ stoff: 'mineral', bahn: einWege, n: 46, tempo: 0.28, streuung: 0.02, groesse: gr * 1.05, ende: 0.07, samen: 11 });
      var sZuck = H.strom({ stoff: 'zucker', bahn: zuckerWege, n: 40, tempo: 0.25, streuung: 0.012, groesse: gr * 0.85, ende: 0.07, samen: 17 });
      var sHaarW = H.strom({ stoff: 'wasser', bahn: haarWegeK, n: 18, tempo: 0.22, streuung: 0.01, groesse: gr * 0.92, ende: 0.1, samen: 23, staerke: 0 });
      var sHaarM = H.strom({ stoff: 'mineral', bahn: haarWegeK, n: 8, tempo: 0.2, streuung: 0.02, groesse: gr, ende: 0.1, samen: 29, staerke: 0 });
      var stroeme = [sWasser, sMin, sZuck, sHaarW, sHaarM];
      for (i = 0; i < stroeme.length; i++) g.add(stroeme[i].objekt);

      /* ---------- 10 · Zustand ---------- */
      var Zs = { f: 1, fZiel: 1, gesetzt: -1, erst: true, teil: null };
      var NUR_MIT = { mantel: true, netz: true, faden: true, tausch: true };
      function setze_(f) {
        var e = H.gleiten(f);
        faeden.geometry.setDrawRange(0, grenzen[Math.round(stN * klemm((e - 0.1) / 0.9, 0, 1))]);
        faeden.visible = e > 0.1;
        netz.geometry.setDrawRange(0, Math.floor(netzN * klemm((e - 0.2) / 0.55, 0, 1) / 3) * 3);
        netz.visible = e > 0.2;
        var sk = H.misch(0.8, 1, klemm(e / 0.55, 0, 1));
        mantel.scale.set(sk, sk, 1); mantel.visible = e > 0.04;
        var h = klemm(1 - e / 0.45, 0, 1);
        haare.visible = h > 0.01; haare.scale.set(H.misch(0.72, 1, h), H.misch(0.72, 1, h), 1);
        setzeSaum(e);
        Zs.gesetzt = f;
      }
      function lage(melden) {
        /* wer ein Teil des Pilzes antippt, sieht ihn, auch wenn der Regler auf „ohne" steht */
        var mit = w.regler.pilz !== 'ohne' || !!NUR_MIT[Zs.teil];
        Zs.fZiel = mit ? 1 : 0;
        sWasser.staerke = mit ? 1 : 0; sMin.staerke = mit ? 1 : 0; sZuck.staerke = mit ? 1 : 0;
        sHaarW.staerke = mit ? 0 : 1; sHaarM.staerke = mit ? 0 : 1;
        if (melden) w.sag(w.regler.pilz !== 'ohne' ? 'my_sag_mit' : 'my_sag_ohne');
      }

      var wRe = (c3.waende[2] + c3.waende[3]) / 2, wNetz = c3.waende[3];
      return {
        kamera: { auf: [0, 0.0, -0.1], abstand: 6.4, winkel: 17, hoehe: 9, min: 1.0, max: 11, hoeheMin: -35, hoeheMax: 55, schwenk: 2.2 },
        stoffe: ['wasser', 'mineral', 'zucker'],
        teile: [
          { id: 'mantel', nur: { pilz: 'mit' }, titel: 'my_mantel', satz: 'my_mantel_s', mehr: 'my_mantel_m', ort: pkt(2.3, M.mantel - 0.07, 0.07), rang: 1, hell: [web, hk],
            blick: { auf: [Math.cos(2.3) * 1.12, Math.sin(2.3) * 1.12, 0], abstand: 2.1, winkel: -24, hoehe: 12 } },
          { id: 'netz', nur: { pilz: 'mit' }, titel: 'my_netz', satz: 'my_netz_s', mehr: 'my_netz_m', ort: pkt(wNetz, 0.88, 0.09), rang: 1, hell: [netz],
            blick: { auf: [Math.cos(wNetz) * 0.85, Math.sin(wNetz) * 0.85, 0], abstand: 1.45, winkel: 4, hoehe: 4 } },
          { id: 'faden', nur: { pilz: 'mit' }, titel: 'my_faden', satz: 'my_faden_s', mehr: 'my_faden_m', ort: V(-1.55, 1.3, -0.05), rang: 1, hell: [faeden],
            blick: { auf: [-1.5, 1.3, -0.1], abstand: 2.8, winkel: -8, hoehe: 6 } },
          { id: 'zelle', titel: 'my_zelle', satz: 'my_zelle_s', ort: pkt(c2.zellen[13].w, c2.zellen[13].r, 0.13), rang: 2, hell: [rindeMesh],
            blick: { auf: [Math.cos(c2.zellen[13].w) * 0.75, Math.sin(c2.zellen[13].w) * 0.75, 0], abstand: 1.6, winkel: -6, hoehe: 6 } },
          { id: 'zylinder', titel: 'my_zyl', satz: 'my_zyl_s', mehr: 'my_zyl_m', ort: V(0, 0, 0.1), rang: 2, hell: [zylMesh],
            blick: { auf: [0, 0, 0], abstand: 1.6, winkel: 6, hoehe: 8 } },
          { id: 'tausch', nur: { pilz: 'mit' }, titel: 'my_tausch', satz: 'my_tausch_s', mehr: 'my_tausch_m', ort: pkt(wRe - 1.7, 0.7, Zf + 0.02), rang: 1,
            blick: { auf: [Math.cos(wRe - 1.7) * 0.85, Math.sin(wRe - 1.7) * 0.85, 0], abstand: 2.3, winkel: 10, hoehe: 8 } },
          { id: 'korn', titel: 'my_korn', satz: 'my_korn_s', mehr: 'my_korn_m', ort: V(-1.82, 0.35, 0.16), rang: 2, hell: [film],
            blick: { auf: [-1.72, 0.35, -0.2], abstand: 1.8, winkel: 2, hoehe: 8 } }
        ],
        regler: [
          { id: 'pilz', titel: 'my_r_pilz', art: 'wahl', werte: [{ id: 'mit', titel: 'my_mit' }, { id: 'ohne', titel: 'my_ohne' }], start: 'mit', wechsel: function () { lage(!Zs.erst); } }
        ],
        bild: function (dt, t) {
          if (Zs.erst) { Zs.erst = false; Zs.f = Zs.fZiel; setze_(Zs.f); }
          if (Zs.f !== Zs.fZiel) {
            var schritt = dt * (w.ruhig ? 100 : 0.42);
            Zs.f = Zs.fZiel > Zs.f ? Math.min(Zs.fZiel, Zs.f + schritt) : Math.max(Zs.fZiel, Zs.f - schritt);
          }
          if (Math.abs(Zs.f - Zs.gesetzt) > 0.002) setze_(Zs.f);
          netzMat.emissiveIntensity = 0.5 + 0.12 * Math.sin(t * 1.6);
          for (var n = 0; n < stroeme.length; n++) stroeme[n].takt(dt);
        },
        zeigen: function (id) { Zs.teil = id; lage(false); },
        folge: function (stoff) { H.folge(stroeme, stoff); }
      };
    }
  });

  /* ================================================================ Texte (de · fr · it · en · es) */
  A.texte({
    my_titel: { de: 'Mykorrhiza', fr: 'La mycorhize', it: 'La micorriza', en: 'Mycorrhiza', es: 'La micorriza' },
    my_satz: {
      de: 'Eine feine Baumwurzel im Querschnitt: Ein Pilz umhüllt sie, und die beiden tauschen Zucker gegen Wasser und Mineralstoffe.',
      fr: 'Coupe d’une fine racine d’arbre : un champignon l’enveloppe, et les deux échangent du sucre contre de l’eau et des minéraux.',
      it: 'Sezione di una radice sottile di albero: un fungo la avvolge e i due scambiano zucchero con acqua e minerali.',
      en: 'A fine tree root in cross-section: a fungus wraps it, and the two swap sugar for water and minerals.',
      es: 'Corte de una raíz fina de árbol: un hongo la envuelve y ambos cambian azúcar por agua y minerales.'
    },
    my_mehr: {
      de: 'Gezeigt ist eine Ektomykorrhiza, wie sie viele Waldbäume bilden. Fäden und Teilchen sind stark vergrössert, die Zahl der Zellen ist verringert.',
      fr: 'Il s’agit d’une ectomycorhize, comme en forment de nombreux arbres forestiers. Les filaments et les particules sont très agrandis, les cellules moins nombreuses.',
      it: 'È un’ectomicorriza, come quella di molti alberi del bosco. Filamenti e particelle sono molto ingranditi, le cellule meno numerose.',
      en: 'This is an ectomycorrhiza, as many forest trees form. Threads and particles are greatly enlarged and there are fewer cells.',
      es: 'Es una ectomicorriza, como la que forman muchos árboles del bosque. Filamentos y partículas están muy ampliados y hay menos células.'
    },
    my_mantel: { de: 'Pilzmantel', fr: 'Manteau fongique', it: 'Mantello fungino', en: 'Fungal mantle', es: 'Manto del hongo' },
    my_mantel_s: {
      de: 'Ein dichtes Geflecht aus Pilzfäden (Hyphen) umhüllt die Wurzelspitze wie ein Handschuh.',
      fr: 'Un feutrage serré de filaments (hyphes) enveloppe la pointe de la racine comme un gant.',
      it: 'Un fitto intreccio di filamenti (ife) avvolge la punta della radice come un guanto.',
      en: 'A dense weave of fungal threads (hyphae) wraps the root tip like a glove.',
      es: 'Una densa trama de filamentos (hifas) envuelve la punta de la raíz como un guante.'
    },
    my_mantel_m: {
      de: 'Solche Wurzelenden haben meist keine eigenen Wurzelhaare mehr: Den Kontakt zum Boden übernimmt der Pilz.',
      fr: 'Ces bouts de racine n’ont généralement plus de poils absorbants : le champignon assure le contact avec le sol.',
      it: 'Queste punte di radice di solito non hanno più peli radicali: al contatto con il suolo pensa il fungo.',
      en: 'Such root tips usually have no root hairs of their own any more: the fungus makes the contact with the soil.',
      es: 'Estas puntas de raíz normalmente ya no tienen pelos radicales: el hongo se encarga del contacto con el suelo.'
    },
    my_netz: { de: 'Hartigsches Netz', fr: 'Réseau de Hartig', it: 'Reticolo di Hartig', en: 'Hartig net', es: 'Red de Hartig' },
    my_netz_s: {
      de: 'Pilzfäden wachsen zwischen die äusseren Zellen der Wurzel und umfassen sie. In die Zellen dringt der Pilz nicht ein.',
      fr: 'Des filaments s’insinuent entre les cellules externes de la racine et les entourent. Le champignon n’entre pas dans les cellules.',
      it: 'I filamenti si insinuano tra le cellule esterne della radice e le avvolgono. Il fungo non entra nelle cellule.',
      en: 'Threads grow between the outer cells of the root and surround them. The fungus does not enter the cells.',
      es: 'Los filamentos crecen entre las células externas de la raíz y las rodean. El hongo no entra en las células.'
    },
    my_netz_m: {
      de: 'Durch diese grosse Berührungsfläche wandern die Stoffe in beide Richtungen.',
      fr: 'Cette grande surface de contact laisse passer les substances dans les deux sens.',
      it: 'Attraverso questa ampia superficie di contatto le sostanze passano nei due sensi.',
      en: 'Across this large contact surface substances move in both directions.',
      es: 'Por esta gran superficie de contacto las sustancias pasan en los dos sentidos.'
    },
    my_zelle: { de: 'Rindenzelle', fr: 'Cellule du cortex', it: 'Cellula corticale', en: 'Cortex cell', es: 'Célula cortical' },
    my_zelle_s: {
      de: 'Lebende Zellen der Wurzelrinde. Sie geben Zucker ab und nehmen Wasser und Mineralstoffe auf.',
      fr: 'Cellules vivantes du cortex de la racine. Elles cèdent du sucre et reçoivent eau et minéraux.',
      it: 'Cellule vive della corteccia della radice. Cedono zucchero e ricevono acqua e minerali.',
      en: 'Living cells of the root cortex. They release sugar and take in water and minerals.',
      es: 'Células vivas de la corteza de la raíz. Ceden azúcar y reciben agua y minerales.'
    },
    my_zyl: { de: 'Zentralzylinder', fr: 'Cylindre central', it: 'Cilindro centrale', en: 'Central cylinder', es: 'Cilindro central' },
    my_zyl_s: {
      de: 'Hier liegen die Leitungen: der Holzteil für Wasser und der Siebteil für Zucker.',
      fr: 'C’est là que se trouvent les conduites : le bois pour l’eau, le liber pour le sucre.',
      it: 'Qui ci sono le condutture: il legno per l’acqua, il libro per lo zucchero.',
      en: 'The pipes are here: xylem for water and phloem for sugar.',
      es: 'Aquí están las conducciones: el xilema para el agua y el floema para el azúcar.'
    },
    my_zyl_m: {
      de: 'Rundum liegt die Endodermis. Was aus der Rinde kommt, muss durch ihre Zellen.',
      fr: 'Tout autour se trouve l’endoderme. Ce qui vient du cortex doit traverser ses cellules.',
      it: 'Attorno c’è l’endoderma. Ciò che viene dalla corteccia deve attraversarne le cellule.',
      en: 'The endodermis lies all around. Whatever comes from the cortex must pass through its cells.',
      es: 'Alrededor está la endodermis. Lo que llega de la corteza debe pasar por sus células.'
    },
    my_faden: { de: 'Pilzfaden im Boden', fr: 'Filament dans le sol', it: 'Ifa nel suolo', en: 'Thread in the soil', es: 'Filamento en el suelo' },
    my_faden_s: {
      de: 'Vom Mantel wachsen feine Fäden weit in den Boden. Sie sind dünner als Wurzelhaare und kommen in engere Poren.',
      fr: 'Du manteau partent de fins filaments loin dans le sol. Plus minces que les poils absorbants, ils pénètrent dans des pores plus étroits.',
      it: 'Dal mantello partono filamenti sottili che vanno lontano nel suolo. Più fini dei peli radicali, entrano in pori più stretti.',
      en: 'Fine threads grow from the mantle far into the soil. Thinner than root hairs, they reach narrower pores.',
      es: 'Del manto salen filamentos finos que se adentran en el suelo. Más delgados que los pelos radicales, entran en poros más estrechos.'
    },
    my_faden_m: {
      de: 'So erschliesst die Wurzel zusammen mit dem Pilz viel mehr Boden als allein.',
      fr: 'Avec le champignon, la racine exploite beaucoup plus de sol qu’à elle seule.',
      it: 'Con il fungo la radice raggiunge molto più suolo che da sola.',
      en: 'With the fungus, the root reaches far more soil than it could alone.',
      es: 'Con el hongo, la raíz llega a mucho más suelo que sola.'
    },
    my_tausch: { de: 'Der Tausch', fr: 'L’échange', it: 'Lo scambio', en: 'The trade', es: 'El intercambio' },
    my_tausch_s: {
      de: 'Die Pflanze gibt Zucker an den Pilz. Der Pilz liefert Wasser und Mineralstoffe, vor allem Stickstoff und Phosphor.',
      fr: 'La plante donne du sucre au champignon. Celui-ci fournit de l’eau et des minéraux, surtout de l’azote et du phosphore.',
      it: 'La pianta dà zucchero al fungo. Il fungo fornisce acqua e minerali, soprattutto azoto e fosforo.',
      en: 'The plant gives the fungus sugar. The fungus supplies water and minerals, above all nitrogen and phosphorus.',
      es: 'La planta da azúcar al hongo. El hongo aporta agua y minerales, sobre todo nitrógeno y fósforo.'
    },
    my_tausch_m: {
      de: 'Den Zucker stellt die Pflanze mit Licht in den Blättern her. Der Pilz kann das nicht.',
      fr: 'La plante fabrique ce sucre avec la lumière dans ses feuilles. Le champignon en est incapable.',
      it: 'La pianta produce questo zucchero con la luce nelle foglie. Il fungo non può farlo.',
      en: 'The plant makes this sugar with light in its leaves. The fungus cannot do that.',
      es: 'La planta fabrica ese azúcar con luz en sus hojas. El hongo no puede hacerlo.'
    },
    my_korn: { de: 'Bodenkorn', fr: 'Grain de sol', it: 'Granello di suolo', en: 'Soil grain', es: 'Grano de suelo' },
    my_korn_s: {
      de: 'Zwischen und an den Körnern liegen Wasser und Mineralstoffe. Die Pilzfäden legen sich dicht daran.',
      fr: 'Entre les grains et à leur surface se trouvent eau et minéraux. Les filaments s’y plaquent étroitement.',
      it: 'Tra i granelli e su di essi ci sono acqua e minerali. I filamenti vi aderiscono.',
      en: 'Water and minerals sit between and on the grains. The fungal threads press close against them.',
      es: 'Entre los granos y sobre ellos hay agua y minerales. Los filamentos se pegan a ellos.'
    },
    my_korn_m: {
      de: 'Phosphor haftet oft fest am Boden. Feine Fäden kommen näher heran als die Wurzel allein.',
      fr: 'Le phosphore reste souvent fixé au sol. Les filaments fins s’en approchent plus que la racine seule.',
      it: 'Il fosforo resta spesso legato al suolo. I filamenti sottili ci arrivano più vicino della radice sola.',
      en: 'Phosphorus often clings tightly to the soil. Fine threads get closer to it than the root alone.',
      es: 'El fósforo suele quedar muy unido al suelo. Los filamentos finos se acercan más que la raíz sola.'
    },
    my_r_pilz: { de: 'Pilz', fr: 'Champignon', it: 'Fungo', en: 'Fungus', es: 'Hongo' },
    my_mit: { de: 'mit', fr: 'avec', it: 'con', en: 'with', es: 'con' },
    my_ohne: { de: 'ohne', fr: 'sans', it: 'senza', en: 'without', es: 'sin' },
    my_sag_mit: {
      de: 'Mit Pilz: Die Fäden reichen weit in den Boden.', fr: 'Avec champignon : les filaments vont loin dans le sol.', it: 'Con il fungo: i filamenti vanno lontano nel suolo.',
      en: 'With fungus: the threads reach far into the soil.', es: 'Con hongo: los filamentos llegan lejos en el suelo.'
    },
    my_sag_ohne: {
      de: 'Ohne Pilz: Die Wurzelhaare reichen weniger weit.', fr: 'Sans champignon : les poils absorbants vont moins loin.', it: 'Senza fungo: i peli radicali arrivano meno lontano.',
      en: 'Without fungus: the root hairs reach less far.', es: 'Sin hongo: los pelos radicales llegan menos lejos.'
    },
    my_q1: {
      de: 'Ektomykorrhiza nach Smith und Read, Mycorrhizal Symbiosis (3. Auflage), und botanischen Lehrbüchern wie dem Strasburger.',
      fr: 'Ectomycorhize d’après Smith et Read, Mycorrhizal Symbiosis (3e édition), et les manuels de botanique (Strasburger).',
      it: 'Ectomicorriza secondo Smith e Read, Mycorrhizal Symbiosis (3ª edizione), e i manuali di botanica (Strasburger).',
      en: 'Ectomycorrhiza following Smith and Read, Mycorrhizal Symbiosis (3rd edition), and botany textbooks such as Strasburger.',
      es: 'Ectomicorriza según Smith y Read, Mycorrhizal Symbiosis (3.ª edición), y manuales de botánica como el Strasburger.'
    },
    my_q2: {
      de: 'Das Modell ist vereinfacht: Formen, Farben, Grössenverhältnisse und Teilchen sind zur Verdeutlichung gewählt.',
      fr: 'Le modèle est simplifié : formes, couleurs, proportions et particules sont choisies pour la clarté.',
      it: 'Il modello è semplificato: forme, colori, proporzioni e particelle sono scelti per chiarezza.',
      en: 'The model is simplified: shapes, colours, proportions and particles are chosen for clarity.',
      es: 'El modelo está simplificado: formas, colores, proporciones y partículas se han elegido para mayor claridad.'
    }
  });
})();
