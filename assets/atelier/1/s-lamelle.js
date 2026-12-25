/* GreenScan Atelier · Szene «lamelle» — eine Lamelle im Schnitt (Bildbreite 0,4 mm)
 *
 * Zwei Lamellen haengen nebeneinander, vorn quer durchgeschnitten. Innen das Hyphengeflecht (Trama), darauf das Subhymenium,
 * aussen die Fruchtschicht (Hymenium): Basidien jeder Reife mit je vier Sporen auf Stielchen (Sterigmen), dazwischen Zystiden.
 * Leben: An einer reifen Spore waechst der Bullersche Tropfen, er verschmilzt mit dem Wasserfilm auf der Spore, der Schwerpunkt
 * springt, die Spore fliegt waagrecht in den Spalt und faellt dann gerade nach unten.
 *
 * Bau: Die Lamellen sind Umrisse (Seiten und halbrunde Schneide), in die Tiefe gezogen. Nahe am Schnitt stehen einzelne Basidien
 * (instanziert), dahinter traegt eine Flaeche mit Zellmuster die Fruchtschicht. Einige Basidien «schiessen»: ihre Sporen, Tropfen
 * und Wasserteilchen werden je Bild gesetzt, ohne etwas anzulegen.
 *
 * Fachlich (Lehrbuch): Ballistosporen. Der Tropfen entsteht durch Kondensation an Zuckern am Sporenansatz (Hilaranhang); darum
 * braucht der Abschuss feuchte Luft. Vereinfacht: Zellen sind groesser und die Lamellen stehen enger als in Wirklichkeit; im
 * Modell reifen auf derselben Basidie immer neue Sporen.
 */
(function () {
  'use strict';
  var A = window.GSAtelier;
  if (!A) return;

  A.szene({
    id: 'lamelle', reihe: 'pilz', breite: 4e-4, eltern: 'pilz', flaechen: ['faser', 'zellen'],
    titel: 'la_titel', satz: 'la_satz', mehr: 'la_mehr', quellen: ['la_q1', 'la_q2', 'la_q3'],

    baue: function (w) {
      var T = w.THREE, H = w.H, g = w.gruppe, q = w.q, st = q.stufe;
      var PI = Math.PI, i, j, k, n;
      function V(x, y, z) { return new T.Vector3(x, y, z); }
      function sm(a, b, x) { x = (x - a) / (b - a); x = x < 0 ? 0 : x > 1 ? 1 : x; return x * x * (3 - 2 * x); }
      function pick(a) { return a[st]; }
      function hash(a, b) { var s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); }

      /* ---------- 1 · Masse (1 Einheit ≈ 0,1 mm) ---------- */
      var M = {
        ax: -0.78, bx: 1.9,          // Mitte der beiden Lamellen
        hT: 0.42,                    // halbe Dicke von Trama + Subhymenium
        Lb: 0.2,                     // Laenge einer Basidie
        yE: -1.25, yTop: 4.1,        // Mitte der Schneidenrundung, oberes Ende (im Dunst)
        D: 2.6,                      // Tiefe der Lamelle nach hinten
        flug: 0.52                   // so weit traegt der Abschuss
      };
      var DS = pick([0.118, 0.114, 0.097]), REIHEN = pick([2, 3, 3]), DZ = 0.088, ZN = 0.05 + REIHEN * DZ;
      var hA = M.hT + M.Lb * 0.94;   // Aussenflaeche der Fruchtschicht

      /* ---------- 2 · Umriss einer Lamelle: links hinab, um die Schneide, rechts hinauf ---------- */
      function umriss(cx, h, ds, nurLinks) {
        var u = [], y, f, m;
        m = Math.round((M.yTop - M.yE) / ds);
        for (i = 0; i <= m; i++) u.push({ x: cx - h, y: M.yTop - (M.yTop - M.yE) * i / m, nx: -1, ny: 0, bogen: 0 });
        m = Math.max(4, Math.round(PI * h / ds));
        for (i = 1; i < m; i++) { f = PI * i / m; if (nurLinks && f > PI * 0.62) break; u.push({ x: cx - h * Math.cos(f), y: M.yE - h * Math.sin(f), nx: -Math.cos(f), ny: -Math.sin(f), bogen: 1 }); }
        if (nurLinks) return u;
        m = Math.round((M.yTop - M.yE) / ds);
        for (i = 0; i <= m; i++) u.push({ x: cx + h, y: M.yE + (M.yTop - M.yE) * i / m, nx: 1, ny: 0, bogen: 0 });
        return u;
      }

      /* Kleines Netz zum Sammeln von Flaechen */
      function Netz() { return { p: [], n: [], u: [], c: [], i: [], z: 0 }; }
      function ecke(N, x, y, z, nx, ny, nz, uu, vv, f) { N.p.push(x, y, z); N.n.push(nx, ny, nz); N.u.push(uu, vv); N.c.push(f.r, f.g, f.b); return N.z++; }
      function viereck(N, a, b, c, d) { N.i.push(a, b, c, a, c, d); }
      function geoAus(N) {
        var ge = new T.BufferGeometry();
        ge.setAttribute('position', new T.Float32BufferAttribute(N.p, 3)); ge.setAttribute('normal', new T.Float32BufferAttribute(N.n, 3));
        ge.setAttribute('uv', new T.Float32BufferAttribute(N.u, 2)); ge.setAttribute('color', new T.Float32BufferAttribute(N.c, 3)); ge.setIndex(N.i);
        return ge;
      }
      var cTrama = new T.Color('#2a2014'), cSub = new T.Color('#150d07'), cKern = new T.Color('#1c140c'), cFern = new T.Color('#2b2113'), cTmp = new T.Color();

      function ziehe(N, U, z0, z1, f, mass) {
        var a0, b0, a1, b1, s = 0;
        for (i = 0; i < U.length; i++) {
          if (i) s += Math.hypot(U[i].x - U[i - 1].x, U[i].y - U[i - 1].y);
          a1 = ecke(N, U[i].x, U[i].y, z0, U[i].nx, U[i].ny, 0, s * mass, z0 * mass, f);
          b1 = ecke(N, U[i].x, U[i].y, z1, U[i].nx, U[i].ny, 0, s * mass, z1 * mass, f);
          if (i) viereck(N, a0, b0, b1, a1);
          a0 = a1; b0 = b1;
        }
      }
      /* Schnittflaeche: Reihen aus (y, halbe Breite), quer von Subhymenium ueber Trama zu Subhymenium */
      var QUER = [-1, -0.86, -0.7, -0.3, 0.3, 0.7, 0.86, 1];
      function schnittflaeche(N, cx, h, z, links) {
        var reihen = [], m = Math.round((M.yTop - M.yE) / 0.3), r, c, vor = null, jetzt, f, t;
        for (r = 0; r <= m; r++) reihen.push([M.yTop - (M.yTop - M.yE) * r / m, h]);
        for (r = 1; r <= 7; r++) { f = PI / 2 * r / 7; reihen.push([M.yE - h * Math.sin(f), Math.max(0.004, h * Math.cos(f))]); }
        for (r = 0; r < reihen.length; r++) {
          jetzt = [];
          for (c = 0; c < QUER.length; c++) {
            t = QUER[c]; if (links && t > 0.3) break;
            cTmp.copy(cTrama).lerp(cSub, sm(0.62, 0.9, Math.abs(t))); if (reihen[r][1] < h * 0.5) cTmp.lerp(cSub, 0.5);
            jetzt.push(ecke(N, cx + t * reihen[r][1], reihen[r][0], z, 0, 0, 1, (cx + t * reihen[r][1]) * 1.4, reihen[r][0] * 0.5, cTmp));
          }
          if (vor) for (c = 0; c + 1 < jetzt.length; c++) viereck(N, vor[c], jetzt[c], jetzt[c + 1], vor[c + 1]);
          vor = jetzt;
        }
      }
      /* Stufe zwischen Kern und Aussenflaeche (dort beginnt hinten die geschlossene Fruchtschicht) */
      function stufeZ(N, U0, U1, z, f) {
        var a0, b0, a1, b1, m = Math.min(U0.length, U1.length);
        for (i = 0; i < m; i++) {
          a1 = ecke(N, U0[i].x, U0[i].y, z, 0, 0, 1, 0, 0, f); b1 = ecke(N, U0[i].x + U0[i].nx * (hA - M.hT), U0[i].y + U0[i].ny * (hA - M.hT), z, 0, 0, 1, 0, 0, f);
          if (i) viereck(N, a0, b0, b1, a1);
          a0 = a1; b0 = b1;
        }
      }

      var schnittMat = H.haut({ art: 'faser', farbe: '#ffffff', ecken: true, rau: 0.9, mass: [1, 1], relief: 0.01, doppelt: true, glanz: 0.1 });
      var fernMat = H.haut({ art: 'zellen', farbe: '#ffffff', ecken: true, rau: 0.8, mass: [9, 9], relief: 0.03, doppelt: true, glanz: 0.2 });
      var lamGrp = new T.Group(); g.add(lamGrp);
      function lamelle(cx, links) {
        var Uk = umriss(cx, M.hT, 0.12, links), Ua = umriss(cx, hA, 0.12, links), N1 = Netz(), N2 = Netz();
        schnittflaeche(N1, cx, M.hT, 0, links); ziehe(N1, Uk, 0, -ZN, cKern, 1.2); stufeZ(N1, Uk, Ua, -ZN, cSub);
        ziehe(N2, Ua, -ZN, -M.D, cFern, 1);
        var m1 = new T.Mesh(geoAus(N1), schnittMat), m2 = new T.Mesh(geoAus(N2), fernMat);
        lamGrp.add(m1); lamGrp.add(m2); return [m1, m2];
      }
      var lamA = lamelle(M.ax, false), lamB = lamelle(M.bx, false);

      /* ---------- 3 · Trama: Hyphen laufen von oben zur Schneide, manche biegen zur Fruchtschicht ab ---------- */
      var hyphMat = H.haut({ art: null, farbe: '#4e3c20', rau: 0.55, glanz: 0.35, leuchten: '#1a130a', leuchtkraft: 0.2 });
      var hyphen = (function () {
        var teile = [], z = H.zufall(41), NH = pick([11, 15, 19]), RU = pick([4, 5, 6]), LG = pick([16, 22, 28]);
        function eine(cx, t, links) {
          if (links && t > 0.2) return;
          var pts = [], ph = z() * 9, ph2 = z() * 9, y, x, grenz, yEnd = M.yE - M.hT * 0.7 * Math.sqrt(1 - t * t), dick = 0.02 + z() * 0.012;
          for (y = M.yTop; y > yEnd; y -= 0.34) {
            x = cx + t * M.hT * 0.74 + 0.04 * Math.sin(y * 2.6 + ph) + 0.02 * Math.sin(y * 6.1 + ph2);
            if (y < M.yE) { grenz = Math.sqrt(Math.max(0, M.hT * M.hT - (M.yE - y) * (M.yE - y))) * 0.8; x = cx + H.klemm(x - cx, -grenz, grenz); }
            pts.push([x, y, 0.016 + 0.014 * Math.sin(y * 3.3 + ph2) + (t * 7 % 1) * 0.004]);
          }
          teile.push(H.rohr(H.bahn(pts), dick, { lang: LG, rund: RU }));
          /* Seitenast: biegt ins Subhymenium */
          var ya = M.yE + 0.4 + z() * (M.yTop - M.yE - 1.4), seite = t < 0 ? -1 : 1; if (links) seite = -1;
          x = cx + t * M.hT * 0.74 + 0.04 * Math.sin(ya * 2.6 + ph);
          teile.push(H.rohr(H.bahn([[x, ya, 0.02], [x + seite * 0.08, ya - 0.16, 0.03], [cx + seite * (M.hT - 0.07), ya - 0.3, 0.022]]), dick * 0.85, { lang: 6, rund: RU }));
        }
        for (k = 0; k < NH; k++) eine(M.ax, -0.94 + 1.88 * (k + 0.5) / NH, false);
        for (k = 0; k < NH; k++) eine(M.bx, -0.94 + 1.88 * (k + 0.5) / NH, true);
        var m = new T.Mesh(H.zusammen(teile), hyphMat); lamGrp.add(m); return m;
      })();

      /* ---------- 4 · Subhymenium: kurze, rundliche Zellen unter der Fruchtschicht ---------- */
      var dummy = new T.Object3D(), farbe = new T.Color();
      var subMat = H.haut({ art: null, farbe: '#ffffff', rau: 0.6, glanz: 0.3 });
      var subZ = (function () {
        var ge = new T.SphereGeometry(0.5, pick([5, 5, 7]), pick([3, 3, 4])), liste = [], z = H.zufall(77), U, r;
        function saum(cx, links) {
          U = umriss(cx, M.hT, pick([0.085, 0.078, 0.08]), links);
          for (i = 0; i < U.length; i++) for (r = 0; r < 2; r++) {
            if (st === 0 && r === 1 && i % 2) continue;
            liste.push(U[i].x - U[i].nx * (0.035 + r * 0.058 + z() * 0.012), U[i].y - U[i].ny * (0.035 + r * 0.058) + (z() - 0.5) * 0.02, 0.012 + z() * 0.012, 0.05 + z() * 0.022, z() * 3);
          }
        }
        saum(M.ax, false); saum(M.bx, true);
        var m = new T.InstancedMesh(ge, subMat, liste.length / 5);
        for (i = 0; i < liste.length / 5; i++) {
          dummy.position.set(liste[i * 5], liste[i * 5 + 1], liste[i * 5 + 2]); dummy.rotation.set(0, 0, liste[i * 5 + 4]);
          dummy.scale.set(liste[i * 5 + 3] * 1.25, liste[i * 5 + 3] * 0.9, liste[i * 5 + 3] * 0.8); dummy.updateMatrix(); m.setMatrixAt(i, dummy.matrix);
          m.setColorAt(i, farbe.set('#221606').lerp(cTmp.set('#36240c'), hash(i, 3)));
        }
        m.frustumCulled = false; lamGrp.add(m); return m;
      })();

      /* ---------- 5 · Fruchtschicht: Basidien jeder Reife, Stielchen, Sporen, Zystiden ---------- */
      var SEG = pick([5, 6, 6]);
      var BASP = [[0.09, 0], [0.11, 0.25], [0.17, 0.55], [0.225, 0.8], [0.2, 0.93], [0.1, 1]];
      var basGeo = H.drehform(BASP, { seg: SEG, glatt: 0 }), basGeoV = st === 0 ? basGeo : H.drehform(BASP, { seg: pick([5, 7, 10]), glatt: pick([0, 1, 2]) });
      var zysGeo = H.drehform([[0.1, 0], [0.19, 0.22], [0.23, 0.45], [0.16, 0.68], [0.11, 0.88], [0.06, 1]], { seg: SEG, glatt: 0 });
      var steGeo = new T.ConeGeometry(0.5, 1, pick([3, 4, 5]), 1, true); steGeo.translate(0, 0.5, 0);
      var spoGeo = new T.SphereGeometry(0.5, pick([4, 5, 6]), pick([2, 3, 3])); H.lege(spoGeo, 0, 0, 0, 0.7, 1.05, 0.7); spoGeo.computeVertexNormals();
      var spoGeoV = st === 0 ? spoGeo : H.lege(new T.SphereGeometry(0.5, pick([4, 6, 9]), pick([2, 3, 6])), 0, 0, 0, 0.7, 1.05, 0.7); spoGeoV.computeVertexNormals();
      var basMat = H.haut({ art: null, farbe: '#ffffff', rau: 0.5, glanz: 0.4, leuchten: '#1a140a', leuchtkraft: 0.25 });
      var steMat = H.haut({ art: null, farbe: '#2a2010', rau: 0.5, glanz: 0.3 });
      var spoMat = H.haut({ art: null, farbe: '#ffffff', rau: 0.35, glanz: 0.6, leuchten: '#2a2012', leuchtkraft: 0.25 });
      var zysMat = H.glas({ farbe: '#8a9a6a', durchsicht: 0.5, rau: 0.15, glanz: 0.7, rand: 0.45 });

      /* Plaetze sammeln: [x, y, z, nx, ny, art, zufall]; art 0 jung · 1 Sporen wachsen · 2 reif · 3 leer · 4 Zystide · 5 Schuetze */
      var plaetze = [], schuetzen = [];
      var SCHUSS = [[0, 2.35], [0, 1.25], [0, 0.3], [0, -0.55], [1, 1.8], [1, 0.75], [1, -0.2], [0, 3.3], [1, 2.9]];
      if (st === 0) SCHUSS.length = 6;
      (function () {
        function seite(cx, links, welche) {
          var U = umriss(cx, M.hT, DS, links), r, p, z0, a, art, zz;
          for (r = 0; r < REIHEN; r++) for (p = 0; p < U.length; p++) {
            if (r % 2 && p + 1 < U.length) a = { x: (U[p].x + U[p + 1].x) / 2, y: (U[p].y + U[p + 1].y) / 2, nx: U[p].nx + U[p + 1].nx, ny: U[p].ny + U[p + 1].ny, bogen: U[p].bogen };
            else a = U[p];
            z0 = -0.05 - r * DZ; zz = hash(p + cx * 7, r * 3 + 1);
            art = zz < 0.26 ? 0 : (zz < 0.46 ? 1 : (zz < 0.78 ? 2 : 3));
            if (hash(p * 3 + 1, r + cx) < (a.bogen ? 0.26 : 0.06)) art = 4;
            plaetze.push([a.x, a.y, z0, a.nx, a.ny, art, zz]);
          }
          /* Schuetzen: vorderste Reihe, zur Luecke hin */
          for (k = 0; k < SCHUSS.length; k++) if (SCHUSS[k][0] === welche) {
            var best = -1, d = 9;
            for (p = plaetze.length - REIHEN * U.length; p < plaetze.length; p++) {
              var P = plaetze[p]; if (P[2] !== -0.05 || P[3] * (welche ? -1 : 1) < 0.9) continue;
              if (Math.abs(P[1] - SCHUSS[k][1]) < d) { d = Math.abs(P[1] - SCHUSS[k][1]); best = p; }
            }
            if (best >= 0) { plaetze[best][5] = 5; schuetzen.push(best); }
          }
        }
        seite(M.ax, false, 0); seite(M.bx, true, 1);
      })();
      var NP = plaetze.length, NB = 0, NBV = 0, NZ = 0, NST = 0, NSPO = 0, NSPOV = 0, vorn;
      for (i = 0; i < NP; i++) { k = plaetze[i][5]; vorn = plaetze[i][2] === -0.05; if (k === 4) NZ++; else if (vorn) NBV++; else NB++; if (k === 1 || k === 2 || k === 3 || k === 5) NST += 4; if (k === 1 || k === 2) { if (vorn) NSPOV += 4; else NSPO += 4; } }
      var basidien = new T.InstancedMesh(basGeo, basMat, Math.max(1, NB)), basidienV = new T.InstancedMesh(basGeoV, basMat, NBV), zystiden = new T.InstancedMesh(zysGeo, zysMat, Math.max(1, NZ));
      var stielchen = new T.InstancedMesh(steGeo, steMat, NST), sporenFest = new T.InstancedMesh(spoGeo, spoMat, Math.max(1, NSPO)), sporenV = new T.InstancedMesh(spoGeoV, spoMat, Math.max(1, NSPOV));
      basidienV.frustumCulled = sporenV.frustumCulled = basidien.frustumCulled = zystiden.frustumCulled = stielchen.frustumCulled = sporenFest.frustumCulled = false; zystiden.renderOrder = 4;
      lamGrp.add(basidien); lamGrp.add(basidienV); lamGrp.add(sporenV); lamGrp.add(stielchen); lamGrp.add(sporenFest); lamGrp.add(zystiden);
      var vY = V(0, 1, 0), vA = V(), vD = V(), vP = V(), qA = new T.Quaternion();
      /* Geruest eines Platzes: Achse a (nach aussen), quer c (in der Schnittebene) und b (in die Tiefe) */
      function stielOrt(P, kk, aus) {            // aus: [Fuss xyz, Spitze xyz, Spore xyz, quer xyz]
        var l = Math.hypot(P[3], P[4]), ax = P[3] / l, ay = P[4] / l, th = PI / 4 + kk * PI / 2, cq = Math.cos(th), sq = Math.sin(th);
        var dx = cq * ay, dy = -cq * ax, dz = sq, L = M.Lb * (P[5] === 5 ? 1 : 0.86 + P[6] * 0.2);
        aus[0] = P[0] + ax * L * 0.95 + dx * 0.024; aus[1] = P[1] + ay * L * 0.95 + dy * 0.024; aus[2] = P[2] + dz * 0.024;
        aus[3] = aus[0] + ax * 0.042 + dx * 0.016; aus[4] = aus[1] + ay * 0.042 + dy * 0.016; aus[5] = aus[2] + dz * 0.016;
        aus[6] = aus[3] + ax * 0.026 + dx * 0.012; aus[7] = aus[4] + ay * 0.026 + dy * 0.012; aus[8] = aus[5] + dz * 0.012;
        aus[9] = dx; aus[10] = dy; aus[11] = dz; aus[12] = ax; aus[13] = ay;
      }
      var tmp = new Float32Array(14);
      var SP_L = 0.058;                            // Laenge einer Spore
      (function () {
        var ib = 0, ibv = 0, iz = 0, is = 0, ip = 0, ipv = 0, P, l, L, gr, vo;
        for (i = 0; i < NP; i++) {
          P = plaetze[i]; vo = P[2] === -0.05; l = Math.hypot(P[3], P[4]); vA.set(P[3] / l, P[4] / l, 0); qA.setFromUnitVectors(vY, vA);
          dummy.position.set(P[0] - vA.x * 0.02, P[1] - vA.y * 0.02, P[2]); dummy.quaternion.copy(qA);
          if (P[5] === 4) {
            L = M.Lb * (1.5 + P[6] * 0.35); dummy.scale.set(L * 0.6, L, L * 0.6); dummy.updateMatrix(); zystiden.setMatrixAt(iz++, dummy.matrix); continue;
          }
          L = M.Lb * (P[5] === 0 ? 0.72 + P[6] * 0.5 : (P[5] === 5 ? 1 : 0.86 + P[6] * 0.2)) + 0.02;
          gr = P[5] === 0 ? 0.82 : (P[5] === 3 ? 0.88 : 1);
          dummy.scale.set(M.Lb * gr * 0.98, L, M.Lb * gr * 0.98); dummy.updateMatrix(); (vo ? basidienV : basidien).setMatrixAt(vo ? ibv : ib, dummy.matrix);
          if (P[5] === 0) farbe.set('#26280e'); else if (P[5] === 3) farbe.set('#1a140c'); else if (P[5] === 5) farbe.set('#3c280c'); else farbe.set('#2e1f0c');
          farbe.lerp(cTmp.set('#221a0c'), hash(i, 9) * 0.5); if (vo) basidienV.setColorAt(ibv++, farbe); else basidien.setColorAt(ib++, farbe);
          if (P[5] === 0) continue;
          for (k = 0; k < 4; k++) {
            stielOrt(P, k, tmp);
            vD.set(tmp[3] - tmp[0], tmp[4] - tmp[1], tmp[5] - tmp[2]); l = vD.length(); vD.multiplyScalar(1 / l);
            dummy.position.set(tmp[0], tmp[1], tmp[2]); dummy.quaternion.setFromUnitVectors(vY, vD); dummy.scale.set(0.017, l * (P[5] === 3 ? 0.8 : 1), 0.017); dummy.updateMatrix(); stielchen.setMatrixAt(is++, dummy.matrix);
            if (P[5] === 1 || P[5] === 2) {
              gr = SP_L * (P[5] === 1 ? 0.3 + P[6] * 0.9 : 1);
              vD.set(tmp[12] + tmp[9] * 0.35, tmp[13] + tmp[10] * 0.35, tmp[11] * 0.35).normalize();
              dummy.position.set(tmp[3] + (tmp[6] - tmp[3]) * gr / SP_L, tmp[4] + (tmp[7] - tmp[4]) * gr / SP_L, tmp[5] + (tmp[8] - tmp[5]) * gr / SP_L);
              dummy.quaternion.setFromUnitVectors(vY, vD); dummy.scale.set(gr, gr, gr); dummy.updateMatrix(); farbe.set(P[5] === 1 ? '#5a6034' : '#a89868').lerp(cTmp.set('#8a7a4c'), hash(i, k) * 0.6);
              if (vo) { sporenV.setMatrixAt(ipv, dummy.matrix); sporenV.setColorAt(ipv++, farbe); } else { sporenFest.setMatrixAt(ip, dummy.matrix); sporenFest.setColorAt(ip++, farbe); }
            }
          }
        }
      })();

      /* ---------- 6 · Schuetzen: Sporen, Tropfen, Wasserfilm und Wasserteilchen werden je Bild gesetzt ---------- */
      var NS = schuetzen.length, TG = 2.3;                      // TG: so lange waechst ein Tropfen (Sekunden)
      var sOrt = new Float32Array(NS * 4 * 14);                 // Geruest je Spore (siehe stielOrt)
      var sH = new Float32Array(NS * 4), sF = new Float32Array(NS * 4), sG = new Float32Array(NS * 4);   // Flug 0…, Fall, Groesse
      var sIdx = new Int8Array(NS), sC = new Float32Array(NS), sPause = new Float32Array(NS);
      for (n = 0; n < NS; n++) {
        for (k = 0; k < 4; k++) { stielOrt(plaetze[schuetzen[n]], k, tmp); for (j = 0; j < 14; j++) sOrt[(n * 4 + k) * 14 + j] = tmp[j]; }
        sIdx[n] = n % 4; sC[n] = TG * hash(n, 5) * 0.9;
        if (n === 1) { sIdx[n] = 0; sC[n] = TG * 0.72; }       // dieser ist beim Oeffnen kurz vor dem Schuss
        for (k = 0; k < 4; k++) { sH[n * 4 + k] = k < sIdx[n] ? 99 : -1; sG[n * 4 + k] = 1; sF[n * 4 + k] = 0; }
      }
      var NREG = Math.max(8, Math.round(44 * q.teilchen));      // Sporen, die von weiter oben durch den Spalt fallen
      var flug = H.teilchen('spore', NREG, { groesse: SP_L / 1.35 }); g.add(flug);
      var schuss = new T.InstancedMesh(spoGeoV, spoMat, NS * 4); schuss.frustumCulled = false; schuss.instanceMatrix.setUsage(T.DynamicDrawUsage); g.add(schuss);
      for (i = 0; i < NS * 4; i++) schuss.setColorAt(i, farbe.set('#b4a470'));
      function setzeSpore(e, x, y, z, gr, rx, ry, rz) {
        vD.set(rx, ry, rz).normalize(); dummy.position.set(x, y, z); dummy.quaternion.setFromUnitVectors(vY, vD); gr *= SP_L; dummy.scale.set(gr, gr, gr); dummy.updateMatrix(); schuss.setMatrixAt(e, dummy.matrix);
      }
      var regX = new Float32Array(NREG), regZ = new Float32Array(NREG), regP = new Float32Array(NREG), zR = H.zufall(19), fall = 0;
      var LUECKE_L = M.ax + hA, LUECKE_R = M.bx - hA, HOEHE = 8.2, UNTEN = -3.4;
      for (i = 0; i < NREG; i++) {
        k = i % 5; regX[i] = (k < 2 ? LUECKE_L + M.flug : (k < 4 ? LUECKE_R - M.flug : M.ax - hA - M.flug)) + (zR() - 0.5) * 0.16;
        regZ[i] = -0.12 - zR() * 1.7; regP[i] = zR();
      }
      var tropfMat = H.glas({ farbe: '#6cc4ff', durchsicht: 0.06, rau: 0.05, glanz: 1.4, rand: 0.9, leuchten: '#1d6aa6', leuchtkraft: 0.9 });
      var tropfen = new T.InstancedMesh(new T.SphereGeometry(1, pick([7, 9, 12]), pick([5, 6, 8])), tropfMat, NS * 3);
      tropfen.frustumCulled = false; tropfen.renderOrder = 7; tropfen.instanceMatrix.setUsage(T.DynamicDrawUsage); g.add(tropfen);
      var NDJ = 3, NDA = Math.max(6, Math.round(40 * q.teilchen));
      var dampf = H.teilchen('wasser', NS * NDJ + NDA, { groesse: 0.024 }); g.add(dampf);
      var daX = new Float32Array(NDA), daY = new Float32Array(NDA), daZ = new Float32Array(NDA), daP = new Float32Array(NDA);
      for (i = 0; i < NDA; i++) { daX[i] = LUECKE_L + 0.12 + zR() * (LUECKE_R - LUECKE_L - 0.24); if (i % 4 === 3) daX[i] = M.ax - hA - 0.15 - zR() * 0.6; daY[i] = -2.2 + zR() * 5.6; daZ[i] = -0.1 - zR() * 1.3; daP[i] = zR() * 40; }
      var stroeme = [
        { stoff: 'spore', daempfe: function (kk) { flug.daempfe(kk); }, betone: function (an) { flug.betone(an); } },
        { stoff: 'wasser', daempfe: function (kk) { dampf.daempfe(kk); tropfMat.opacity = 0.85 * (0.25 + 0.75 * kk); }, betone: function (an) { dampf.betone(an); } }
      ];

      /* Licht von unten: dort oeffnet sich der Spalt ins Freie */
      var tag = H.schein({ farbe: '#ffe9c0', groesse: 6.5, kraft: 0.22 }); tag.position.set(0.56, -3.4, -0.9); g.add(tag);
      var unten = new T.DirectionalLight(0xffe2b8, 0.5); unten.position.set(0.6, -4, 2.5); g.add(unten); g.add(unten.target); unten.target.position.set(0.5, 0.5, -0.3);

      /* ---------- 7 · Zustand und Orte ---------- */
      var Z = { lupe: true, feucht: 1, feuchtZ: 1, erstZ: true, erstL: true };
      var HELD = Math.min(1, NS - 1);                           // an ihm haengen die Orte «Tropfen» und «Spore»
      function sp(nn, kk, o) { return sOrt[(nn * 4 + kk) * 14 + o]; }
      var pH = plaetze[schuetzen[HELD]], pZ = null, pJ = null;
      for (i = 0; i < NP; i++) { var P0 = plaetze[i]; if (P0[2] !== -0.05 || P0[3] < 0.9 || P0[0] > 0) continue; if (P0[5] === 4 && (!pZ || Math.abs(P0[1] - 0.9) < Math.abs(pZ[1] - 0.9))) pZ = P0; if (P0[5] === 2 && (!pJ || Math.abs(P0[1] - 1.7) < Math.abs(pJ[1] - 1.7))) pJ = P0; }
      if (!pZ) pZ = pH; if (!pJ) pJ = pH;
      var O = {
        trama: V(M.ax, 1.05, 0.05), sub: V(M.ax + M.hT - 0.06, 0.55, 0.04), hym: V(M.ax + M.hT + 0.1, 2.75, -0.06),
        basidie: V(pJ[0] + M.Lb * 0.5, pJ[1], pJ[2] + 0.03), stielchen: V(sp(HELD, 3, 0), sp(HELD, 3, 1), sp(HELD, 3, 2)),
        spore: V(sp(HELD, 3, 6), sp(HELD, 3, 7), sp(HELD, 3, 8)), tropfen: V(sp(HELD, 0, 3), sp(HELD, 0, 4), sp(HELD, 0, 5)),
        zystide: V(pZ[0] + M.Lb * 1.4, pZ[1], pZ[2] + 0.02), schneide: V(M.ax, M.yE - hA + 0.03, -0.05), spalt: V((LUECKE_L + LUECKE_R) / 2, 1.5, -0.3)
      };
      var aufHeld = [pH[0] + 0.28, pH[1], pH[2]];

      return {
        kamera: { auf: [0.5, 0.85, -0.1], abstand: 6, winkel: 14, hoehe: -3, min: 0.9, max: 11, hoeheMin: -40, hoeheMax: 40, schwenk: 2.4, nebel: [0.5, 1.7] },
        stoffe: ['spore', 'wasser'],
        teile: [
          { id: 'hymenium', titel: 'la_hym', satz: 'la_hym_s', mehr: 'la_hym_m', ort: O.hym, rang: 1, hell: [basidien, basidienV], blick: { abstand: 2.4, winkel: 28, hoehe: 4 } },
          { id: 'basidie', titel: 'la_bas', satz: 'la_bas_s', mehr: 'la_bas_m', ort: O.basidie, rang: 1, hell: [basidienV], blick: { abstand: 1.3, winkel: 16, hoehe: 4 } },
          { id: 'spore', titel: 'la_spo', satz: 'la_spo_s', mehr: 'la_spo_m', ort: O.spore, rang: 1, hell: [sporenV, sporenFest], blick: { auf: aufHeld, abstand: 1.05, winkel: 14, hoehe: 6 } },
          { id: 'trama', titel: 'la_tra', satz: 'la_tra_s', mehr: 'la_tra_m', ort: O.trama, rang: 1, hell: [hyphen], blick: { abstand: 2.3, winkel: 4, hoehe: 2 } },
          { id: 'tropfen', titel: 'la_tro', satz: 'la_tro_s', mehr: 'la_tro_m', ort: O.tropfen, rang: 2, blick: { auf: aufHeld, abstand: 0.95, winkel: 10, hoehe: 4 } },
          { id: 'stielchen', titel: 'la_ste', satz: 'la_ste_s', mehr: 'la_ste_m', ort: O.stielchen, rang: 2, hell: [stielchen], blick: { auf: aufHeld, abstand: 0.95, winkel: 24, hoehe: 10 } },
          { id: 'zystide', titel: 'la_zys', satz: 'la_zys_s', mehr: 'la_zys_m', ort: O.zystide, rang: 2, hell: [zystiden], blick: { abstand: 1.3, winkel: 18, hoehe: 4 } },
          { id: 'subhymenium', titel: 'la_sub', satz: 'la_sub_s', mehr: 'la_sub_m', ort: O.sub, rang: 2, hell: [subZ], blick: { abstand: 1.3, winkel: 4, hoehe: 2 } },
          { id: 'schneide', titel: 'la_sch', satz: 'la_sch_s', mehr: 'la_sch_m', ort: O.schneide, rang: 3, blick: { abstand: 2.4, winkel: 14, hoehe: -12 } },
          { id: 'spalt', titel: 'la_spa', satz: 'la_spa_s', mehr: 'la_spa_m', ort: O.spalt, rang: 3, blick: { abstand: 4.2, winkel: 6, hoehe: -8 } }
        ],
        regler: [
          { id: 'zeit', titel: 'la_r_zeit', art: 'wahl', start: 'lupe', werte: [{ id: 'lupe', titel: 'la_z_lupe' }, { id: 'echt', titel: 'la_z_echt' }],
            wechsel: function (wert) { Z.lupe = wert !== 'echt'; if (!Z.erstZ) w.sag(Z.lupe ? 'la_sag_lupe' : 'la_sag_echt'); Z.erstZ = false; } },
          { id: 'luft', titel: 'la_r_luft', art: 'wahl', start: 'feucht', werte: [{ id: 'feucht', titel: 'la_l_feucht' }, { id: 'trocken', titel: 'la_l_trocken' }],
            wechsel: function (wert) { Z.feuchtZ = wert === 'trocken' ? 0 : 1; if (Z.erstL) Z.feucht = Z.feuchtZ; else w.sag(Z.feuchtZ ? 'la_sag_feucht' : 'la_sag_trocken'); Z.erstL = false; } }
        ],

        bild: function (dt, t) {
          var tf = H.tempoFaktor, d = dt * tf, nass, o, e, h, x, y, z, ax, ay, dx, dy, dz, r, f, gr, alle, weg, kk, c, wachs, it = 0;
          Z.feucht = H.geh(Z.feucht, Z.feuchtZ, 2.2, dt); nass = Z.feuchtZ > 0.5;
          fall += d * (Z.lupe ? 0.42 : 4.6);
          for (n = 0; n < NS; n++) {
            /* Ablauf eines Schuetzen */
            alle = true; weg = true;
            for (k = 0; k < 4; k++) { e = n * 4 + k; if (sG[e] < 1) { sG[e] = Math.min(1, sG[e] + d / 3.2); alle = false; } if (sH[e] < 90) weg = false; }
            if (sIdx[n] < 4) {
              if (alle) { sC[n] += nass ? d : -d * 1.4; if (sC[n] < 0) sC[n] = 0; }
              if (sC[n] >= TG) { e = n * 4 + sIdx[n]; sH[e] = 0; sF[e] = 0; sIdx[n]++; sC[n] = 0; }
            } else if (weg) { sPause[n] += d; if (sPause[n] > 1.6) { sPause[n] = 0; sIdx[n] = 0; sC[n] = 0; for (k = 0; k < 4; k++) { sH[n * 4 + k] = -1; sG[n * 4 + k] = 0.02; sF[n * 4 + k] = 0; } } }
            /* Sporen */
            for (k = 0; k < 4; k++) {
              e = n * 4 + k; o = e * 14; h = sH[e];
              ax = sOrt[o + 12]; ay = sOrt[o + 13]; dx = sOrt[o + 9]; dy = sOrt[o + 10]; dz = sOrt[o + 11];
              if (h < 0) {                                      // sitzt auf dem Stielchen
                gr = sG[e]; x = sOrt[o + 3] + (sOrt[o + 6] - sOrt[o + 3]) * gr; y = sOrt[o + 4] + (sOrt[o + 7] - sOrt[o + 4]) * gr; z = sOrt[o + 5] + (sOrt[o + 8] - sOrt[o + 5]) * gr;
                setzeSpore(e, x, y, z, gr, ax + dx * 0.35, ay + dy * 0.35, dz * 0.35);
              } else if (h < 90) {                              // fliegt waagrecht, bremst, faellt
                h += d * (Z.lupe ? 1.5 : 60); if (h > 80) h = 80; sH[e] = h;
                f = 1 - Math.exp(-3.2 * h); r = sm(0.45, 1.5, h);
                sF[e] += d * (Z.lupe ? 0.42 : 4.6) * r;
                x = sOrt[o + 6] + ax * M.flug * f; y = sOrt[o + 7] + ay * M.flug * f - sF[e]; z = sOrt[o + 8] + dz * 0.03 * f;
                if (y < UNTEN) { sH[e] = 99; setzeSpore(e, 0, 0, 0, 0, 0, 1, 0); }
                else setzeSpore(e, x, y, z, y < UNTEN + 0.5 ? (y - UNTEN) * 2 : 1, ax * (1 - r) + dx * 0.3, ay * (1 - r) - r + dy * 0.3, dz * 0.3 + r * 0.2);
                if (h < 1.2) {                                  // der Tropfen reist als Film mit und verdunstet
                  gr = 0.02 * (1 - h / 1.2); dummy.position.set(x - dx * 0.012, y - dy * 0.012, z - dz * 0.012); dummy.quaternion.identity(); dummy.scale.set(gr * 1.3, gr * 1.3, gr * 1.3);
                } else { dummy.position.set(0, 0, 0); dummy.scale.set(0, 0, 0); }
                if (k === (sIdx[n] + 3) % 4 || h < 1.2) { dummy.updateMatrix(); tropfen.setMatrixAt(n * 3 + 1, dummy.matrix); }
              } else setzeSpore(e, 0, 0, 0, 0, 0, 1, 0);
            }
            /* Tropfen am Sporenansatz und Wasserfilm auf der Spore */
            kk = sIdx[n]; c = kk < 4 ? sC[n] / TG : 0; wachs = sm(0, 1, c);
            if (kk < 4) {
              o = (n * 4 + kk) * 14; ax = sOrt[o + 12]; ay = sOrt[o + 13]; dx = sOrt[o + 9]; dy = sOrt[o + 10]; dz = sOrt[o + 11];
              r = 0.026 * wachs; f = sm(0.93, 1, c);          // kurz vor dem Schuss rutscht der Tropfen auf die Spore
              x = sOrt[o + 3] + ax * (0.006 + f * 0.02) - dx * (0.012 + r * 0.55); y = sOrt[o + 4] + ay * (0.006 + f * 0.02) - dy * (0.012 + r * 0.55); z = sOrt[o + 5] - dz * (0.012 + r * 0.55);
              dummy.position.set(x, y, z); dummy.quaternion.identity(); dummy.scale.set(r, r, r); dummy.updateMatrix(); tropfen.setMatrixAt(n * 3, dummy.matrix);
              if (n === HELD) O.tropfen.set(x, y + 0.045, z);
              vD.set(dx, dy, dz); dummy.quaternion.setFromUnitVectors(vY, vD);
              dummy.position.set(sOrt[o + 6] - dx * 0.021, sOrt[o + 7] - dy * 0.021, sOrt[o + 8] - dz * 0.021); dummy.scale.set(0.02 * wachs, 0.006 * wachs, 0.027 * wachs); dummy.updateMatrix(); tropfen.setMatrixAt(n * 3 + 2, dummy.matrix);
              /* Wasser aus der feuchten Luft schlaegt sich am Tropfen nieder */
              for (j = 0; j < NDJ; j++) {
                f = (c * 2.4 + j / NDJ) % 1; e = 0.34 * (1 - f) * (1 - f) + r;
                h = j * 2.1 + n; gr = (c > 0.02 && c < 0.97 && nass) ? Math.min(1, f * 5) * (1 - f * 0.55) * Z.feucht : 0;
                dampf.setze(n * NDJ + j, x + (ax * 0.75 - dx * 0.4 + Math.cos(h) * 0.5 * ay) * e, y + (ay * 0.75 - dy * 0.4 - Math.cos(h) * 0.5 * ax + 0.25) * e, z + (Math.sin(h) * 0.5 + 0.35) * e, gr, t * 1.3 + h);
              }
            } else {
              dummy.position.set(0, 0, 0); dummy.scale.set(0, 0, 0); dummy.updateMatrix(); tropfen.setMatrixAt(n * 3, dummy.matrix); tropfen.setMatrixAt(n * 3 + 2, dummy.matrix);
              for (j = 0; j < NDJ; j++) dampf.setze(n * NDJ + j, 0, 0, 0, 0, 0);
            }
          }
          tropfen.instanceMatrix.needsUpdate = true; schuss.instanceMatrix.needsUpdate = true;
          /* Sporen von weiter oben */
          for (it = 0; it < NREG; it++) {
            f = (fall / HOEHE + regP[it]) % 1; y = M.yTop - 0.4 - f * HOEHE;
            gr = f < 0.05 ? f * 20 : (y < UNTEN + 0.5 ? Math.max(0, (y - UNTEN) * 2) : 1);
            flug.richte(it, regX[it] + Math.sin(regP[it] * 50 + t * 0.3) * 0.012, y, regZ[it], gr, 0.3, -1, 0.2);
          }
          flug.fertig();
          /* feuchte Luft: Wasserteilchen treiben im Spalt */
          for (it = 0; it < NDA; it++) {
            h = daP[it];
            dampf.setze(NS * NDJ + it, daX[it] + Math.sin(t * 0.21 * tf + h) * 0.09, daY[it] + Math.sin(t * 0.17 * tf + h * 1.7) * 0.14, daZ[it] + Math.cos(t * 0.19 * tf + h * 0.6) * 0.08, Z.feucht * (0.75 + 0.25 * Math.sin(h)), t * 0.5 + h);
          }
          dampf.fertig();
          tag.material.opacity = 0.2 + 0.03 * Math.sin(t * 0.35);
        },
        folge: function (stoff) { H.folge(stroeme, stoff); }
      };
    }
  });

  /* ================================================================ Texte (de · fr · it · en · es) */
  A.texte({
    la_titel: { de: 'Die Lamelle', fr: 'La lame', it: 'La lamella', en: 'The gill', es: 'La lámina' },
    la_satz: {
      de: 'Hier werden Sporen abgeschossen.', fr: 'Ici, les spores sont projetées.', it: 'Qui vengono lanciate le spore.',
      en: 'This is where spores are launched.', es: 'Aquí se lanzan las esporas.'
    },
    la_mehr: {
      de: 'Zwei Lamellen im Querschnitt: innen das Geflecht, aussen die Fruchtschicht. Jede reife Spore wird von einem Wassertropfen weggeschleudert und fällt dann durch den Spalt. Im Modell sind die Zellen grösser und die Lamellen stehen enger als in Wirklichkeit; auf derselben Basidie reifen hier immer neue Sporen.',
      fr: 'Deux lames en coupe transversale : au centre la trame, à l’extérieur la couche fertile. Chaque spore mûre est projetée par une goutte d’eau, puis tombe dans l’interstice. Dans le modèle, les cellules sont plus grandes et les lames plus serrées qu’en réalité ; de nouvelles spores mûrissent sans cesse sur la même baside.',
      it: 'Due lamelle in sezione trasversale: all’interno la trama, all’esterno lo strato fertile. Ogni spora matura viene lanciata da una goccia d’acqua e poi cade nello spazio tra le lamelle. Nel modello le cellule sono più grandi e le lamelle più vicine che in realtà; sullo stesso basidio maturano sempre nuove spore.',
      en: 'Two gills in cross-section: the weave inside, the fertile layer outside. Each ripe spore is flung off by a drop of water and then falls through the gap. In the model the cells are larger and the gills closer together than in reality; new spores keep ripening on the same basidium.',
      es: 'Dos láminas en corte transversal: dentro la trama, fuera la capa fértil. Cada espora madura sale lanzada por una gota de agua y luego cae por el espacio entre láminas. En el modelo las células son más grandes y las láminas están más juntas que en la realidad; en el mismo basidio maduran una y otra vez esporas nuevas.'
    },
    la_hym: { de: 'Fruchtschicht (Hymenium)', fr: 'Hyménium', it: 'Imenio', en: 'Hymenium', es: 'Himenio' },
    la_hym_s: {
      de: 'Ein dichter Rasen aufrechter Zellen überzieht beide Seiten der Lamelle. Hier entstehen die Sporen.',
      fr: 'Un tapis serré de cellules dressées recouvre les deux faces de la lame. C’est ici que naissent les spores.',
      it: 'Un fitto tappeto di cellule erette riveste entrambe le facce della lamella. Qui nascono le spore.',
      en: 'A dense lawn of upright cells covers both faces of the gill. This is where the spores form.',
      es: 'Un denso césped de células erguidas recubre las dos caras de la lámina. Aquí se forman las esporas.'
    },
    la_hym_m: {
      de: 'Die Schicht besteht aus Basidien in jedem Reifestadium und aus Zystiden dazwischen. Lamellen vergrössern die Fläche dieser Schicht um ein Vielfaches.',
      fr: 'La couche est faite de basides à tous les stades de maturité, avec des cystides entre elles. Les lames multiplient la surface de cette couche.',
      it: 'Lo strato è formato da basidi in ogni stadio di maturazione, con cistidi in mezzo. Le lamelle moltiplicano la superficie di questo strato.',
      en: 'The layer consists of basidia at every stage of ripeness, with cystidia in between. Gills multiply the area of this layer many times over.',
      es: 'La capa está formada por basidios en todas las fases de madurez, con cistidios entre ellos. Las láminas multiplican la superficie de esta capa.'
    },
    la_bas: { de: 'Basidie', fr: 'Baside', it: 'Basidio', en: 'Basidium', es: 'Basidio' },
    la_bas_s: {
      de: 'Eine keulenförmige Zelle. An ihrer Spitze wachsen meist vier Sporen, jede auf einem eigenen Stielchen.',
      fr: 'Une cellule en forme de massue. À son sommet poussent le plus souvent quatre spores, chacune sur son propre stérigmate.',
      it: 'Una cellula a forma di clava. Alla sua sommità crescono per lo più quattro spore, ciascuna sul proprio sterigma.',
      en: 'A club-shaped cell. At its tip usually four spores grow, each on its own little stalk.',
      es: 'Una célula en forma de maza. En su extremo crecen casi siempre cuatro esporas, cada una sobre su propio esterigma.'
    },
    la_bas_m: {
      de: 'In der Basidie verschmelzen zwei Zellkerne und teilen sich gleich wieder (Meiose). Je ein Kern wandert in jede Spore. Junge Basidien tragen noch keine Sporen, alte haben sie schon abgeschossen.',
      fr: 'Dans la baside, deux noyaux fusionnent puis se divisent aussitôt (méiose). Un noyau migre dans chaque spore. Les jeunes basides ne portent pas encore de spores, les vieilles les ont déjà projetées.',
      it: 'Nel basidio due nuclei si fondono e subito si dividono di nuovo (meiosi). Un nucleo migra in ogni spora. I basidi giovani non portano ancora spore, quelli vecchi le hanno già lanciate.',
      en: 'Inside the basidium two nuclei fuse and at once divide again (meiosis). One nucleus moves into each spore. Young basidia carry no spores yet; old ones have already shot theirs off.',
      es: 'En el basidio dos núcleos se fusionan y enseguida se dividen de nuevo (meiosis). Un núcleo pasa a cada espora. Los basidios jóvenes aún no llevan esporas; los viejos ya las han lanzado.'
    },
    la_spo: { de: 'Spore', fr: 'Spore', it: 'Spora', en: 'Spore', es: 'Espora' },
    la_spo_s: {
      de: 'Eine einzelne Zelle, aus der ein neues Myzel wachsen kann. Sie sitzt schräg auf der Spitze ihres Stielchens.',
      fr: 'Une cellule unique dont peut naître un nouveau mycélium. Elle est posée de biais à la pointe de son stérigmate.',
      it: 'Una singola cellula da cui può crescere un nuovo micelio. Poggia obliqua sulla punta del suo sterigma.',
      en: 'A single cell from which a new mycelium can grow. It sits at a slant on the tip of its stalk.',
      es: 'Una sola célula de la que puede crecer un nuevo micelio. Se apoya inclinada en la punta de su esterigma.'
    },
    la_spo_m: {
      de: 'Eine Spore misst nur wenige Tausendstelmillimeter. Ein grosser Fruchtkörper kann davon Milliarden freisetzen. Form, Grösse und Farbe der Sporen sind Merkmale unter dem Mikroskop.',
      fr: 'Une spore ne mesure que quelques millièmes de millimètre. Un grand champignon peut en libérer des milliards. La forme, la taille et la couleur des spores sont des caractères au microscope.',
      it: 'Una spora misura solo pochi millesimi di millimetro. Un grande corpo fruttifero può liberarne miliardi. Forma, dimensione e colore delle spore sono caratteri al microscopio.',
      en: 'A spore measures only a few thousandths of a millimetre. A large fruiting body can release billions of them. Shape, size and colour of the spores are features under the microscope.',
      es: 'Una espora mide solo unas milésimas de milímetro. Una seta grande puede liberar miles de millones. La forma, el tamaño y el color de las esporas son caracteres al microscopio.'
    },
    la_tra: { de: 'Trama (Lamellengeflecht)', fr: 'Trame de la lame', it: 'Trama della lamella', en: 'Trama (gill weave)', es: 'Trama de la lámina' },
    la_tra_s: {
      de: 'Das Innere der Lamelle: Pilzfäden (Hyphen), die vom Hutfleisch zur Schneide laufen und die Lamelle tragen.',
      fr: 'L’intérieur de la lame : des filaments (hyphes) qui vont de la chair du chapeau à l’arête et soutiennent la lame.',
      it: 'L’interno della lamella: filamenti (ife) che vanno dalla carne del cappello al filo e sostengono la lamella.',
      en: 'The inside of the gill: fungal threads (hyphae) that run from the cap flesh to the edge and support the gill.',
      es: 'El interior de la lámina: filamentos (hifas) que van de la carne del sombrero a la arista y sostienen la lámina.'
    },
    la_tra_m: {
      de: 'Durch diese Hyphen gelangen Wasser und Nährstoffe zur Fruchtschicht. Wie sie angeordnet sind, etwa parallel oder verflochten, ist ein Merkmal unter dem Mikroskop.',
      fr: 'Par ces hyphes, l’eau et les nutriments arrivent à la couche fertile. Leur disposition, parallèle ou entrelacée par exemple, est un caractère au microscope.',
      it: 'Attraverso queste ife acqua e nutrienti arrivano allo strato fertile. La loro disposizione, ad esempio parallela o intrecciata, è un carattere al microscopio.',
      en: 'Through these hyphae water and nutrients reach the fertile layer. How they are arranged, parallel or interwoven for example, is a feature under the microscope.',
      es: 'Por estas hifas llegan el agua y los nutrientes a la capa fértil. Su disposición, por ejemplo paralela o entrelazada, es un carácter al microscopio.'
    },
    la_tro: { de: 'Bullerscher Tropfen', fr: 'Goutte de Buller', it: 'Goccia di Buller', en: 'Buller’s drop', es: 'Gota de Buller' },
    la_tro_s: {
      de: 'Am Ansatz der reifen Spore wächst ein Wassertropfen. Verschmilzt er mit dem Wasserfilm auf der Spore, schleudert der Ruck sie weg.',
      fr: 'À la base de la spore mûre grossit une goutte d’eau. Quand elle fusionne avec le film d’eau sur la spore, la secousse la projette.',
      it: 'Alla base della spora matura cresce una goccia d’acqua. Quando si fonde con il velo d’acqua sulla spora, lo scatto la lancia via.',
      en: 'A drop of water grows at the base of the ripe spore. When it merges with the water film on the spore, the jolt flings the spore away.',
      es: 'En la base de la espora madura crece una gota de agua. Cuando se funde con la película de agua de la espora, la sacudida la lanza.'
    },
    la_tro_m: {
      de: 'Das Wasser stammt aus der feuchten Luft: Es schlägt sich an Zuckern nieder, die die Spore an ihrem Ansatz ausscheidet. Beim Verschmelzen springt der Schwerpunkt, die Oberflächenspannung liefert die Energie. Der Abschuss dauert weit weniger als eine Tausendstelsekunde.',
      fr: 'L’eau vient de l’air humide : elle se condense sur des sucres que la spore sécrète à sa base. À la fusion, le centre de gravité se déplace d’un coup ; la tension superficielle fournit l’énergie. Le tir dure bien moins d’un millième de seconde.',
      it: 'L’acqua viene dall’aria umida: condensa su zuccheri che la spora secerne alla base. Alla fusione il baricentro si sposta di colpo; la tensione superficiale fornisce l’energia. Il lancio dura molto meno di un millesimo di secondo.',
      en: 'The water comes from the humid air: it condenses on sugars that the spore secretes at its base. On merging, the centre of mass jumps; surface tension supplies the energy. The launch takes far less than a thousandth of a second.',
      es: 'El agua procede del aire húmedo: se condensa sobre azúcares que la espora segrega en su base. Al fundirse, el centro de masas se desplaza de golpe; la tensión superficial aporta la energía. El disparo dura mucho menos de una milésima de segundo.'
    },
    la_ste: { de: 'Stielchen (Sterigma)', fr: 'Stérigmate', it: 'Sterigma', en: 'Sterigma (stalk)', es: 'Esterigma' },
    la_ste_s: {
      de: 'Ein feiner, gebogener Auswuchs der Basidie. Auf seiner Spitze wächst die Spore heran.',
      fr: 'Une fine excroissance courbée de la baside. La spore se développe à sa pointe.',
      it: 'Una sottile escrescenza ricurva del basidio. Sulla sua punta si sviluppa la spora.',
      en: 'A fine, curved outgrowth of the basidium. The spore develops on its tip.',
      es: 'Una fina prolongación curva del basidio. En su punta se desarrolla la espora.'
    },
    la_ste_m: {
      de: 'Durch das Stielchen wandern Zellinhalt und ein Zellkern in die wachsende Spore. Nach dem Abschuss bleibt es leer zurück.',
      fr: 'Par le stérigmate, le contenu cellulaire et un noyau passent dans la spore en croissance. Après le tir, il reste vide.',
      it: 'Attraverso lo sterigma il contenuto cellulare e un nucleo passano nella spora in crescita. Dopo il lancio resta vuoto.',
      en: 'Through the sterigma, cell contents and a nucleus move into the growing spore. After the launch it is left empty.',
      es: 'Por el esterigma pasan el contenido celular y un núcleo a la espora en crecimiento. Tras el disparo queda vacío.'
    },
    la_zys: { de: 'Zystide', fr: 'Cystide', it: 'Cistidio', en: 'Cystidium', es: 'Cistidio' },
    la_zys_s: {
      de: 'Eine unfruchtbare Zelle zwischen den Basidien, oft grösser als sie. Sie bildet keine Sporen.',
      fr: 'Une cellule stérile entre les basides, souvent plus grande qu’elles. Elle ne forme pas de spores.',
      it: 'Una cellula sterile tra i basidi, spesso più grande di loro. Non forma spore.',
      en: 'A sterile cell between the basidia, often larger than they are. It forms no spores.',
      es: 'Una célula estéril entre los basidios, a menudo mayor que ellos. No forma esporas.'
    },
    la_zys_m: {
      de: 'Nicht alle Pilze haben Zystiden. Wo sie vorkommen, sind ihre Form und ihr Sitz ein wichtiges Merkmal unter dem Mikroskop.',
      fr: 'Tous les champignons n’ont pas de cystides. Quand elles existent, leur forme et leur emplacement sont un caractère important au microscope.',
      it: 'Non tutti i funghi hanno cistidi. Dove sono presenti, la loro forma e posizione sono un carattere importante al microscopio.',
      en: 'Not all fungi have cystidia. Where they occur, their shape and position are an important feature under the microscope.',
      es: 'No todos los hongos tienen cistidios. Donde aparecen, su forma y su posición son un carácter importante al microscopio.'
    },
    la_sub: { de: 'Subhymenium', fr: 'Sous-hyménium', it: 'Subimenio', en: 'Subhymenium', es: 'Subhimenio' },
    la_sub_s: {
      de: 'Eine dünne Schicht kurzer, verzweigter Zellen zwischen Trama und Fruchtschicht. Aus ihr wachsen die Basidien.',
      fr: 'Une mince couche de cellules courtes et ramifiées entre la trame et l’hyménium. Les basides en naissent.',
      it: 'Un sottile strato di cellule corte e ramificate tra la trama e l’imenio. Da esso crescono i basidi.',
      en: 'A thin layer of short, branched cells between the trama and the hymenium. The basidia grow out of it.',
      es: 'Una fina capa de células cortas y ramificadas entre la trama y el himenio. De ella crecen los basidios.'
    },
    la_sub_m: {
      de: 'Im Modell sind diese Zellen als rundliche Körper gezeichnet; in Wirklichkeit sind es kurze Hyphenstücke.',
      fr: 'Dans le modèle, ces cellules sont dessinées comme des corps arrondis ; en réalité, ce sont de courts segments d’hyphes.',
      it: 'Nel modello queste cellule sono disegnate come corpi arrotondati; in realtà sono brevi tratti di ife.',
      en: 'In the model these cells are drawn as rounded bodies; in reality they are short segments of hyphae.',
      es: 'En el modelo estas células están dibujadas como cuerpos redondeados; en realidad son tramos cortos de hifas.'
    },
    la_sch: { de: 'Lamellenschneide', fr: 'Arête de la lame', it: 'Filo della lamella', en: 'Gill edge', es: 'Arista de la lámina' },
    la_sch_s: {
      de: 'Die freie untere Kante der Lamelle. Hier stehen oft besonders viele Zystiden.',
      fr: 'Le bord inférieur libre de la lame. Les cystides y sont souvent particulièrement nombreuses.',
      it: 'Il bordo inferiore libero della lamella. Qui i cistidi sono spesso particolarmente numerosi.',
      en: 'The free lower edge of the gill. Cystidia are often especially numerous here.',
      es: 'El borde inferior libre de la lámina. Aquí los cistidios suelen ser especialmente numerosos.'
    },
    la_sch_m: {
      de: 'Die Schneide kann glatt, gesägt, bewimpert oder anders gefärbt sein als die Fläche. Das sieht man schon mit der Lupe.',
      fr: 'L’arête peut être lisse, dentée, ciliée ou d’une autre couleur que la face. Cela se voit déjà à la loupe.',
      it: 'Il filo può essere liscio, seghettato, ciliato o di colore diverso dalla faccia. Lo si vede già con la lente.',
      en: 'The edge can be smooth, saw-toothed, fringed or coloured differently from the face. A hand lens is enough to see it.',
      es: 'La arista puede ser lisa, serrada, ciliada o de otro color que la cara. Se ve ya con una lupa.'
    },
    la_spa: { de: 'Zwischenraum', fr: 'Interstice', it: 'Spazio tra le lamelle', en: 'Gap between gills', es: 'Espacio entre láminas' },
    la_spa_s: {
      de: 'Die Spore fliegt waagrecht in den Spalt, die Luft bremst sie sofort, dann fällt sie gerade nach unten ins Freie.',
      fr: 'La spore part à l’horizontale dans l’interstice, l’air la freine aussitôt, puis elle tombe tout droit vers l’air libre.',
      it: 'La spora parte in orizzontale nello spazio libero, l’aria la frena subito, poi cade dritta verso l’esterno.',
      en: 'The spore flies horizontally into the gap, the air brakes it at once, then it falls straight down into the open.',
      es: 'La espora sale en horizontal hacia el hueco, el aire la frena enseguida y luego cae recta hacia el exterior.'
    },
    la_spa_m: {
      de: 'Der Schuss trägt nur Bruchteile eines Millimeters: weit genug, um von der Fruchtschicht freizukommen, und zu kurz, um die Nachbarlamelle zu treffen. Darum hängen Lamellen genau senkrecht.',
      fr: 'Le tir ne porte que des fractions de millimètre : assez pour se dégager de l’hyménium, trop peu pour toucher la lame voisine. C’est pourquoi les lames pendent exactement à la verticale.',
      it: 'Il lancio copre solo frazioni di millimetro: abbastanza per staccarsi dall’imenio, troppo poco per colpire la lamella vicina. Per questo le lamelle pendono esattamente in verticale.',
      en: 'The shot carries only fractions of a millimetre: far enough to clear the hymenium, too short to hit the neighbouring gill. That is why gills hang exactly vertical.',
      es: 'El disparo alcanza solo fracciones de milímetro: lo bastante para separarse del himenio y demasiado poco para chocar con la lámina vecina. Por eso las láminas cuelgan exactamente en vertical.'
    },
    la_r_zeit: { de: 'Zeit', fr: 'Temps', it: 'Tempo', en: 'Time', es: 'Tiempo' },
    la_z_lupe: { de: 'Zeitlupe', fr: 'ralenti', it: 'rallentatore', en: 'slow motion', es: 'cámara lenta' },
    la_z_echt: { de: 'normal', fr: 'normal', it: 'normale', en: 'normal', es: 'normal' },
    la_r_luft: { de: 'Luft', fr: 'Air', it: 'Aria', en: 'Air', es: 'Aire' },
    la_l_feucht: { de: 'feucht', fr: 'humide', it: 'umida', en: 'humid', es: 'húmedo' },
    la_l_trocken: { de: 'trocken', fr: 'sec', it: 'secca', en: 'dry', es: 'seco' },
    la_sag_lupe: {
      de: 'Zeitlupe: Der Flug ist stark verlangsamt, damit man ihn sieht.', fr: 'Ralenti : le vol est fortement ralenti pour qu’on le voie.',
      it: 'Rallentatore: il volo è molto rallentato per poterlo vedere.', en: 'Slow motion: the flight is slowed right down so that it can be seen.',
      es: 'Cámara lenta: el vuelo está muy ralentizado para poder verlo.'
    },
    la_sag_echt: {
      de: 'Normal: Der Tropfen wächst sekundenlang, der Abschuss ist zu schnell für das Auge.', fr: 'Normal : la goutte grossit pendant des secondes, le tir est trop rapide pour l’œil.',
      it: 'Normale: la goccia cresce per secondi, il lancio è troppo rapido per l’occhio.', en: 'Normal: the drop grows for seconds; the launch is too fast for the eye.',
      es: 'Normal: la gota crece durante segundos; el disparo es demasiado rápido para el ojo.'
    },
    la_sag_feucht: {
      de: 'Feuchte Luft: Wasser schlägt sich nieder, die Tropfen wachsen.', fr: 'Air humide : l’eau se condense, les gouttes grossissent.',
      it: 'Aria umida: l’acqua condensa, le gocce crescono.', en: 'Humid air: water condenses and the drops grow.',
      es: 'Aire húmedo: el agua se condensa y las gotas crecen.'
    },
    la_sag_trocken: {
      de: 'Trockene Luft: Es bildet sich kein Tropfen, die Sporen bleiben sitzen.', fr: 'Air sec : aucune goutte ne se forme, les spores restent en place.',
      it: 'Aria secca: non si forma nessuna goccia, le spore restano al loro posto.', en: 'Dry air: no drop forms and the spores stay where they are.',
      es: 'Aire seco: no se forma ninguna gota y las esporas se quedan en su sitio.'
    },
    la_q1: {
      de: 'Bau der Lamelle und der Basidie: Webster & Weber, Introduction to Fungi, 3. Aufl. (Cambridge University Press 2007), Kapitel zu den Basidiomyceten.',
      fr: 'Structure de la lame et de la baside : Webster & Weber, Introduction to Fungi, 3e éd. (Cambridge University Press 2007), chapitres sur les basidiomycètes.',
      it: 'Struttura della lamella e del basidio: Webster & Weber, Introduction to Fungi, 3ª ed. (Cambridge University Press 2007), capitoli sui basidiomiceti.',
      en: 'Structure of gill and basidium: Webster & Weber, Introduction to Fungi, 3rd ed. (Cambridge University Press 2007), chapters on the Basidiomycota.',
      es: 'Estructura de la lámina y del basidio: Webster & Weber, Introduction to Fungi, 3.ª ed. (Cambridge University Press 2007), capítulos sobre los basidiomicetos.'
    },
    la_q2: {
      de: 'Sporenabschuss: Noblin, Yang & Dumais, „Surface tension propulsion of fungal spores“, Journal of Experimental Biology 212 (2009); Money, Mycologia 90 (1998).',
      fr: 'Projection des spores : Noblin, Yang & Dumais, « Surface tension propulsion of fungal spores », Journal of Experimental Biology 212 (2009) ; Money, Mycologia 90 (1998).',
      it: 'Lancio delle spore: Noblin, Yang & Dumais, «Surface tension propulsion of fungal spores», Journal of Experimental Biology 212 (2009); Money, Mycologia 90 (1998).',
      en: 'Spore discharge: Noblin, Yang & Dumais, “Surface tension propulsion of fungal spores”, Journal of Experimental Biology 212 (2009); Money, Mycologia 90 (1998).',
      es: 'Disparo de esporas: Noblin, Yang & Dumais, «Surface tension propulsion of fungal spores», Journal of Experimental Biology 212 (2009); Money, Mycologia 90 (1998).'
    },
    la_q3: {
      de: 'Das Modell gleicht keiner Art. Zellen, Sporen und Wasserteilchen sind vergrössert, die Zeit ist gedehnt.',
      fr: 'Le modèle ne ressemble à aucune espèce. Cellules, spores et particules d’eau sont agrandies, le temps est étiré.',
      it: 'Il modello non somiglia a nessuna specie. Cellule, spore e particelle d’acqua sono ingrandite, il tempo è dilatato.',
      en: 'The model matches no species. Cells, spores and water particles are enlarged and time is stretched.',
      es: 'El modelo no se parece a ninguna especie. Células, esporas y partículas de agua están ampliadas y el tiempo está dilatado.'
    }
  });
})();
