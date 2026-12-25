/* GreenScan · Atelier · Szene „Die Wurzelspitze" (wurzelspitze)
 *
 * Eine junge Wurzel zwischen Bodenkruemeln, vorn laengs aufgeschnitten (rund 2 mm breit). Unten Wurzelhaube mit Schleim, darueber
 * Teilungs-, Streckungs- und Wurzelhaarzone; innen Rinde, Endodermis mit Casparischem Streifen, Holz- und Siebteil.
 *
 * Wachstum ist EINE Rechnung: Jede Zelle hat eine „Lebensnummer" u. Ihr Abstand zur Spitze ist F(u + K·s), wobei F aus der
 * Laenge je Abschnitt entsteht (kurz in der Teilungszone, lang oben). Die Spitze sinkt um D·s. Weil D = Lm·K gewaehlt ist,
 * bleiben die fertigen Zellen im Boden stehen, waehrend die Spitze weiterschiebt — so waechst eine Wurzel wirklich.
 */
(function () {
  'use strict';
  var A = window.GSAtelier;
  if (!A) return;

  A.szene({
    id: 'wurzelspitze', reihe: 'pflanze', breite: 2e-3, eltern: 'wurzel', flaechen: ['boden', 'gewebe'],
    titel: 'ws_titel', satz: 'ws_satz', mehr: 'ws_mehr', quellen: ['ws_q1', 'ws_q2'],

    baue: function (w) {
      var T = w.THREE, H = w.H, g = w.gruppe, rnd = w.rnd, q = w.q, st = q.stufe;
      var i, j, k;
      function V(x, y, z) { return new T.Vector3(x, y, z); }
      function klemm(a, b, c) { return H.klemm(a, b, c); }
      function weich(a, b, x) { var t = klemm((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }

      /* ---------- 1 · Masse (1 Einheit ≈ 0,6 mm; Laengen sind gerafft) ---------- */
      var M = {
        R: 0.62, d0: 0.42, spitze0: -1.3, weg: 0.8, oben: 2.25,       // Spitze sinkt beim Wachsen um „weg"
        Lk: 0.068, Lm: 0.3, teil: 0.95, gestreckt: 1.85,              // Zelllaenge in der Teilungszone / fertig
        haar: 1.75,                                                   // ab diesem Abstand zur Spitze wachsen Wurzelhaare
        z: 0.0
      };
      var K = M.weg / M.Lm;
      function rWurzel(d) { if (d <= 0.3) return 0.001; var t = Math.min(1, (d - 0.3) / 0.7); return M.R * Math.sqrt(1 - (1 - t) * (1 - t)); }
      function rHaube(d) { if (d <= 0) return 0.001; if (d < 0.7) { var t = d / 0.7; return 0.7 * Math.sqrt(1 - (1 - t) * (1 - t)); } return H.misch(0.7, rWurzel(d) + 0.004, klemm((d - 0.7) / 0.5, 0, 1)); }
      function lang(d) { return H.misch(M.Lk, M.Lm, weich(M.teil, M.gestreckt, d)); }

      /* Tabelle F(u): Abstand zur Spitze je Lebensnummer */
      var DU = 0.02, FT = [M.d0], d = M.d0;
      while (d < 5.2) { d += lang(d) * DU; FT.push(d); }
      function F(u) { if (u <= 0) return M.d0; var x = u / DU, n = Math.floor(x); if (n >= FT.length - 1) return FT[FT.length - 1] + (x - FT.length + 1) * DU * M.Lm; return FT[n] + (FT[n + 1] - FT[n]) * (x - n); }

      /* Dateien (Zellreihen) im Laengsschnitt: [Lage -1…1 (Anteil am Radius), halbe Breite, Gewebe] */
      var GEW = { epi: 0, rinde: 1, endo: 2, peri: 3, sieb: 4, holz: 5 };
      var dateien = [], lagen = [
        [0.00, 0.075, GEW.holz], [0.17, 0.072, GEW.sieb], [0.29, 0.06, GEW.peri], [0.40, 0.072, GEW.endo],
        [0.525, 0.075, GEW.rinde], [0.66, 0.075, GEW.rinde], [0.785, 0.07, GEW.rinde], [0.915, 0.08, GEW.epi]
      ];
      for (i = 0; i < lagen.length; i++) {
        dateien.push({ x: lagen[i][0], b: lagen[i][1], gew: lagen[i][2], phase: rnd() });
        if (i) dateien.push({ x: -lagen[i][0], b: lagen[i][1], gew: lagen[i][2], phase: rnd() });
      }
      /* Spalten je Seite (fuer die Wasserwege): x in Welt bei vollem Radius */
      function xw(anteil) { return anteil * M.R; }

      /* ---------- 2 · Zellkachel: abgerundetes Rechteck mit gewoelbter Vorderseite ---------- */
      function kachel(ecke, ring, seiten, z1, z2) {
        var pk = [], c, a, mx, my, r = 0.24, n;
        var zentren = [[0.5 - r, 0.5 - r, 0], [-0.5 + r, 0.5 - r, 1], [-0.5 + r, -0.5 + r, 2], [0.5 - r, -0.5 + r, 3]];
        for (c = 0; c < 4; c++) for (n = 0; n <= ecke; n++) {
          a = (zentren[c][2] + n / ecke) * Math.PI / 2;
          pk.push([zentren[c][0] + Math.cos(a) * r, zentren[c][1] + Math.sin(a) * r]);
        }
        var N = pk.length, pos = [], idx = [], nor = [], uv = [];
        function punkt(x, y, z, nx, ny, nz) { pos.push(x, y, z); var l = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1; nor.push(nx / l, ny / l, nz / l); uv.push(x + 0.5, y + 0.5); return pos.length / 3 - 1; }
        var mitte = punkt(0, 0, z2, 0, 0, 1), aussen = [], innen = [];
        for (n = 0; n < N; n++) aussen.push(punkt(pk[n][0], pk[n][1], z1, pk[n][0] * 1.6, pk[n][1] * 1.6, 1));
        if (ring) {
          for (n = 0; n < N; n++) innen.push(punkt(pk[n][0] * 0.74, pk[n][1] * 0.74, z2 * 0.98, pk[n][0] * 0.5, pk[n][1] * 0.5, 1));
          for (n = 0; n < N; n++) { var m = (n + 1) % N; idx.push(mitte, innen[n], innen[m], innen[n], aussen[n], aussen[m], innen[n], aussen[m], innen[m]); }
        } else for (n = 0; n < N; n++) idx.push(mitte, aussen[n], aussen[(n + 1) % N]);
        if (seiten) {
          var o = [], u = [];
          for (n = 0; n < N; n++) { o.push(punkt(pk[n][0], pk[n][1], z1, pk[n][0], pk[n][1], 0)); u.push(punkt(pk[n][0], pk[n][1], -0.02, pk[n][0], pk[n][1], 0)); }
          for (n = 0; n < N; n++) { var m2 = (n + 1) % N; idx.push(o[n], u[n], u[m2], o[n], u[m2], o[m2]); }
        }
        var geo = new T.BufferGeometry();
        geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
        geo.setAttribute('normal', new T.Float32BufferAttribute(nor, 3));
        geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
        geo.setIndex(idx);
        return geo;
      }
      var kGross = st === 2 ? kachel(2, true, true, 0.028, 0.046) : (st === 1 ? kachel(1, false, true, 0.028, 0.044) : kachel(1, false, false, 0.028, 0.036));
      var kFlach = kachel(st === 2 ? 2 : 1, false, false, 0.0, 0.004);

      /* ---------- 3 · Instanzen der Zellen (Laengsschnitt und Aussenflaeche der hinteren Haelfte) ---------- */
      var zellMat = H.haut({ art: null, farbe: '#ffffff', rau: 0.6, glanz: 0.18, leuchten: '#2a1a0a', leuchtkraft: 0.18 });
      var vakMat = H.haut({ art: null, farbe: '#ffffff', rau: 0.35, glanz: 0.45, leuchten: '#1e3a40', leuchtkraft: 0.2 });
      var kernMat = H.haut({ art: null, farbe: '#ffffff', rau: 0.5, leuchten: '#4a2430', leuchtkraft: 0.2 });
      var casMat = H.haut({ art: null, farbe: '#ffffff', rau: 0.45, leuchten: '#6a2a00', leuchtkraft: 0.5 });
      var siebMat = H.haut({ art: null, farbe: '#ffffff', rau: 0.6 });
      function inst(geo, mat, n) { var m = new T.InstancedMesh(geo, mat, n); m.frustumCulled = false; var c = new T.Color(1, 1, 1); for (var a = 0; a < n; a++) m.setColorAt(a, c); g.add(m); return m; }
      var zMesh = inst(kGross, zellMat, 620), vMesh = inst(kFlach, vakMat, 420), nMesh = inst(new T.CircleGeometry(0.5, st === 2 ? 9 : 6), kernMat, 420);
      var cMesh = inst(kachel(1, false, true, 0.02, 0.03), casMat, 40), sMesh = inst(kFlach, siebMat, 70);
      var eMesh = inst(kGross.clone(), H.haut({ art: null, farbe: '#ffffff', rau: 0.7, glanz: 0.25, leuchten: '#4a3a24', leuchtkraft: 0.1 }), 480);

      var FARBE = {
        epi: new T.Color('#c99a5c'), rinde: new T.Color('#dcbd80'), endo: new T.Color('#d8792c'), peri: new T.Color('#b98f55'),
        sieb: new T.Color('#e99a2a'), holz: new T.Color('#5aa3d6'), jung: new T.Color('#d8816a'), vak: new T.Color('#c9c9a4'),
        kern: new T.Color('#8a4a48'), cas: new T.Color('#8c2c06'), platte: new T.Color('#8a5212'), haut: new T.Color('#b98e55')
      };
      for (var fk in FARBE) FARBE[fk].convertSRGBToLinear();            // Farben sind als sRGB gewaehlt
      var NAMEN = ['epi', 'rinde', 'endo', 'peri', 'sieb', 'holz'];
      /* Zufallswerte je Zellnummer vorab (bild() darf nichts anlegen) */
      var Z1 = [], rz = H.zufall(31); for (i = 0; i < 997; i++) Z1.push(rz());
      var dm = new T.Object3D(), fc = new T.Color();
      var zN = 0, vN = 0, nN = 0, cN = 0, sN = 0, eN = 0;
      function setze(m, n, x, y, z, sx, sy, sz, rz_, ry, farbe, hell) {
        dm.position.set(x, y, z); dm.rotation.set(0, ry || 0, rz_ || 0); dm.scale.set(sx, sy, sz); dm.updateMatrix();
        m.setMatrixAt(n, dm.matrix);
        fc.copy(farbe).multiplyScalar(hell || 1); m.setColorAt(n, fc);
      }

      /* Die Hinterwand: Wandfarbe zwischen den Zellen (Laengsschnitt) und unter den Aussenzellen */
      var NB = 44;
      var wandGeo = new T.BufferGeometry(), wandPos = new Float32Array((NB + 1) * 2 * 3), wandIdx = [], wandNor = new Float32Array((NB + 1) * 2 * 3);
      for (i = 0; i <= NB; i++) { for (j = 0; j < 2; j++) wandNor[(i * 2 + j) * 3 + 2] = 1; if (i < NB) { var a0 = i * 2; wandIdx.push(a0, a0 + 1, a0 + 3, a0, a0 + 3, a0 + 2); } }
      wandGeo.setAttribute('position', new T.BufferAttribute(wandPos, 3)); wandGeo.setAttribute('normal', new T.BufferAttribute(wandNor, 3)); wandGeo.setIndex(wandIdx);
      var wandMat = H.haut({ art: null, farbe: '#5a4023', rau: 0.85, leuchten: '#1a1006', leuchtkraft: 0.35 });
      var wand = new T.Mesh(wandGeo, wandMat); wand.frustumCulled = false; g.add(wand);
      var NW = st === 0 ? 8 : 16;                                           // hintere Halbschale
      var schGeo = new T.BufferGeometry(), schPos = new Float32Array((NB + 1) * (NW + 1) * 3), schNor = new Float32Array((NB + 1) * (NW + 1) * 3), schIdx = [];
      for (i = 0; i < NB; i++) for (j = 0; j < NW; j++) { var a1 = i * (NW + 1) + j, b1 = a1 + NW + 1; schIdx.push(a1, a1 + 1, b1, a1 + 1, b1 + 1, b1); }
      for (i = 0; i <= NB; i++) for (j = 0; j <= NW; j++) { var th = j / NW * Math.PI; schNor[(i * (NW + 1) + j) * 3] = Math.cos(th); schNor[(i * (NW + 1) + j) * 3 + 2] = -Math.sin(th); }
      schGeo.setAttribute('position', new T.BufferAttribute(schPos, 3)); schGeo.setAttribute('normal', new T.BufferAttribute(schNor, 3)); schGeo.setIndex(schIdx);
      var schale = new T.Mesh(schGeo, H.haut({ art: null, farbe: '#6a5030', rau: 0.9 })); schale.frustumCulled = false; g.add(schale);

      var NT = st === 0 ? 9 : 13;                                            // Zellreihen der Aussenflaeche
      var aussenPhase = []; for (i = 0; i < NT; i++) aussenPhase.push(rnd());

      /* Gefaesse im Holzteil (fertig: tote Zellen ohne Inhalt, mit Verstaerkungsringen) */
      var gefMat = H.haut({ art: null, farbe: '#73b3dd', rau: 0.3, glanz: 0.9, leuchten: '#1d567c', leuchtkraft: 0.5 });
      var gefGeo = H.zusammen([H.lege(new T.CylinderGeometry(0.5, 0.5, 1, st === 0 ? 6 : 10, 1, true), 0, 0.5, 0)]);
      var gefaesse = [];
      for (i = 0; i < 2; i++) { var gm = new T.Mesh(gefGeo, gefMat); gm.position.set(i ? 0.022 : -0.022, 0, 0.022); gm.frustumCulled = false; g.add(gm); gefaesse.push(gm); }
      var ringMesh = new T.InstancedMesh(new T.TorusGeometry(1, 0.2, st === 2 ? 4 : 3, st === 2 ? 10 : 7), H.haut({ art: null, farbe: '#bfe3f7', rau: 0.4, leuchten: '#2f6f96', leuchtkraft: 0.4 }), 60);
      ringMesh.frustumCulled = false; g.add(ringMesh);

      /* ---------- 4 · Die Zellen setzen (Spitzenlage s: 0…1) ---------- */
      var lageY = M.spitze0;
      function setzeZellen(s) {
        var yT = M.spitze0 - M.weg * s, dTop = M.oben - yT, ks = K * s, n, f, a, b, da, db, dmitte, rr, x, y, h, hb, jung, farbe, hz, di;
        lageY = yT; zN = vN = nN = cN = sN = eN = 0;
        for (f = 0; f < dateien.length; f++) {
          di = dateien[f];
          for (n = -3; n < 46; n++) {
            a = n + di.phase + ks; b = a + 1;
            if (b <= 0.15) continue;
            da = F(a); db = F(b);
            if (da >= dTop - 0.03) break;
            if (db > dTop) db = dTop;
            dmitte = (da + db) / 2; rr = rWurzel(dmitte);
            h = db - da;
            x = di.x * rr; hb = di.b * M.R * (rr / M.R) * 2 * 0.93;
            if (rr < 0.05 || h < 0.01) continue;
            y = yT + dmitte;
            var nr = ((n + 60) * 17 + f * 31) % 997;
            jung = 1 - weich(M.teil, M.teil + 0.7, dmitte);
            /* Fertiges Holz: Gefaesse statt Zellen */
            if (di.gew === GEW.holz && dmitte > 1.75) continue;
            farbe = FARBE[NAMEN[di.gew]];
            fc.copy(farbe).lerp(FARBE.jung, jung * (di.gew === GEW.sieb || di.gew === GEW.holz ? 0.45 : 0.85));
            dm.position.set(x, y, 0); dm.rotation.set(0, 0, 0); dm.scale.set(hb, Math.max(0.02, h - 0.011), 1); dm.updateMatrix();
            if (zN < 620) { zMesh.setMatrixAt(zN, dm.matrix); fc.multiplyScalar(0.92 + Z1[nr] * 0.16); zMesh.setColorAt(zN, fc); zN++; }
            /* Zellsaftraum: waechst beim Strecken (das treibt die Streckung) */
            var voll = weich(M.teil - 0.1, M.gestreckt + 0.1, dmitte);
            if (voll > 0.08 && di.gew !== GEW.sieb && di.gew !== GEW.peri && vN < 420) {
              setze(vMesh, vN++, x + (Z1[(nr + 3) % 997] - 0.5) * 0.008, y, 0.049, hb * 0.66 * voll, Math.max(0.01, (h - 0.03) * (0.35 + 0.55 * voll)), 1, 0, 0, FARBE.vak, di.gew === GEW.endo ? 0.93 : 1);
            }
            /* Zellkern: gross in jungen Zellen, spaeter an den Rand gedrueckt; das fertige Holz hat keinen */
            if (di.gew !== GEW.holz && nN < 420) {
              var kg = H.misch(0.028, 0.038, jung) * (rr / M.R);
              setze(nMesh, nN++, x + voll * hb * 0.3 * (nr % 2 ? 1 : -1), y + (Z1[(nr + 7) % 997] - 0.5) * h * 0.25, 0.056, Math.min(hb * 0.7, kg + jung * 0.006), Math.min(h * 0.62, kg * 1.1), 1, 0, 0, FARBE.kern, 0.9 + Z1[nr] * 0.25);
            }
            /* Siebplatten im Siebteil */
            if (di.gew === GEW.sieb && dmitte > 1.1 && sN < 70 && db < dTop - 0.01) setze(sMesh, sN++, x, yT + db - 0.006, 0.054, hb * 0.86, 0.022, 1, 0, 0, FARBE.platte, 1);
            /* Casparischer Streifen: in den Querwaenden der fertigen Endodermis */
            if (di.gew === GEW.endo && db > 1.95 && db < dTop - 0.02 && cN < 40) setze(cMesh, cN++, x, yT + db - 0.0055, 0.035, hb * 0.66, 0.05, 1.3, 0, 0, FARBE.cas, 1);
          }
        }
        zMesh.count = zN; vMesh.count = vN; nMesh.count = nN; sMesh.count = sN; cMesh.count = cN;
        /* Aussenflaeche der hinteren Haelfte: Zellen der Oberhaut */
        for (f = 0; f < NT; f++) {
          var th = (f + 0.5) / NT * Math.PI;
          for (n = -3; n < 46; n++) {
            a = n + aussenPhase[f] + ks; b = a + 1;
            if (b <= 0.15) continue;
            da = F(a); db = F(b);
            if (da >= dTop - 0.03) break;
            if (db > dTop) db = dTop;
            dmitte = (da + db) / 2; rr = rWurzel(dmitte); h = db - da;
            if (rr < 0.06 || h < 0.01 || eN >= 480) continue;
            jung = 1 - weich(M.teil, M.teil + 0.7, dmitte);
            fc.copy(FARBE.haut).lerp(FARBE.jung, jung * 0.7).multiplyScalar(0.88 + Z1[((n + 60) * 13 + f * 41) % 997] * 0.22);
            dm.position.set(Math.cos(th) * (rr - 0.024), yT + dmitte, -Math.sin(th) * (rr - 0.024)); dm.rotation.set(0, Math.atan2(Math.cos(th), -Math.sin(th)), 0);
            dm.scale.set(Math.PI * rr / NT * 0.94, Math.max(0.02, h - 0.01), 0.7); dm.updateMatrix();
            eMesh.setMatrixAt(eN, dm.matrix); eMesh.setColorAt(eN, fc); eN++;
          }
        }
        eMesh.count = eN;
        var ms = [zMesh, vMesh, nMesh, sMesh, cMesh, eMesh];
        for (i = 0; i < ms.length; i++) { ms[i].instanceMatrix.needsUpdate = true; if (ms[i].instanceColor) ms[i].instanceColor.needsUpdate = true; }
        /* Wand und Schale */
        for (i = 0; i <= NB; i++) {
          var t = i / NB, dd = M.d0 - 0.04 + (dTop - M.d0 + 0.04) * (t * t * 0.45 + t * 0.55);
          rr = rWurzel(dd) * 0.985;
          y = yT + dd;
          wandPos[i * 6] = -rr; wandPos[i * 6 + 1] = y; wandPos[i * 6 + 2] = -0.012;
          wandPos[i * 6 + 3] = rr; wandPos[i * 6 + 4] = y; wandPos[i * 6 + 5] = -0.012;
          for (j = 0; j <= NW; j++) {
            var th2 = j / NW * Math.PI, o = (i * (NW + 1) + j) * 3;
            schPos[o] = Math.cos(th2) * (rr - 0.022); schPos[o + 1] = y; schPos[o + 2] = -Math.sin(th2) * (rr - 0.022) - 0.012;
          }
        }
        wandGeo.attributes.position.needsUpdate = true; schGeo.attributes.position.needsUpdate = true;
        /* Gefaesse ab d = 1,75 bis oben */
        var yu = yT + 1.72, yo = M.oben;
        for (i = 0; i < 2; i++) { gefaesse[i].position.y = yu; gefaesse[i].scale.set(0.042, yo - yu, 0.042); }
        hz = 0;
        for (i = 0; i < 2; i++) for (y = M.oben - 0.05; y > yu + 0.04 && hz < 60; y -= 0.078) { dm.position.set(i ? 0.022 : -0.022, y, 0.022); dm.rotation.set(Math.PI / 2, 0, 0); dm.scale.set(0.022, 0.022, 0.022); dm.updateMatrix(); ringMesh.setMatrixAt(hz++, dm.matrix); }
        ringMesh.count = hz; ringMesh.instanceMatrix.needsUpdate = true;
      }

      /* ---------- 5 · Querschnitt oben (nur die hintere Haelfte steht) ---------- */
      (function () {
        var teile = [], ringe = [
          [0.0, 0.082, 3, '#8cc6ea'], [0.082, 0.155, 6, '#e3a452'], [0.155, 0.215, 9, '#d8bb80'], [0.215, 0.29, 11, '#e2a85a'],
          [0.29, 0.38, 11, '#ecd9ac'], [0.38, 0.47, 14, '#e6d2a4'], [0.47, 0.54, 16, '#ecd9ac'], [0.54, 0.615, 18, '#ddc18c']
        ];
        var z = [], r, n, c;
        for (r = 0; r < ringe.length; r++) {
          var ri = ringe[r][0] + 0.004, ra = ringe[r][1] - 0.004, nn = ringe[r][2];
          for (n = 0; n < nn; n++) {
            var w0 = n / nn * Math.PI + 0.012, w1 = (n + 1) / nn * Math.PI - 0.012;
            var sh = new T.Shape();
            sh.absarc(0, 0, ra, w0, w1, false); sh.absarc(0, 0, Math.max(0.005, ri), w1, w0, true); sh.closePath();
            var sg = new T.ShapeGeometry(sh, 2); c = new T.Color(ringe[r][3]).convertSRGBToLinear().multiplyScalar(0.9 + rnd() * 0.18);
            H.faerbe(sg, c); H.lege(sg, 0, M.oben + 0.004, 0, 1, 1, 1, -Math.PI / 2); z.push(sg);
          }
        }
        var disk = new T.CircleGeometry(M.R, st === 0 ? 12 : 24, 0, Math.PI); H.faerbe(disk, new T.Color('#5a4023').convertSRGBToLinear()); H.lege(disk, 0, M.oben, 0, 1, 1, 1, -Math.PI / 2);
        z.push(disk);
        /* Casparischer Streifen als Ring im Querschnitt */
        for (n = 0; n < 11; n++) {
          var wm = (n + 0.0) / 11 * Math.PI, kl = new T.PlaneGeometry(0.075, 0.016); H.faerbe(kl, new T.Color('#8c2c06').convertSRGBToLinear());
          H.lege(kl, Math.cos(wm) * 0.2525, M.oben + 0.009, -Math.sin(wm) * 0.2525, 1, 1, 1, -Math.PI / 2, 0, wm); z.push(kl);
        }
        var m = new T.Mesh(H.zusammen(z), H.haut({ art: null, farbe: '#ffffff', ecken: true, rau: 0.65, doppelt: true, leuchten: '#4a3a20', leuchtkraft: 0.18 }));
        g.add(m);
      })();

      /* ---------- 6 · Wurzelhaube mit Schleim und losgeloesten Zellen ---------- */
      var haube = new T.Group(); g.add(haube);
      var haubeMat = H.haut({ art: null, farbe: '#ffffff', ecken: false, rau: 0.55, glanz: 0.25, leuchten: '#3a2a10', leuchtkraft: 0.1 });
      var haubeListe = [], stat = [];
      (function () {
        var reihen = 7, h0 = 0.08, n, m, x, dd;
        /* Columella: gerade Saeulen aus Zellen unter dem Teilungsgewebe, mit Staerkekoernern (Schwerkraftsinn) */
        for (n = 0; n < 4; n++) {
          dd = 0.1 + n * 0.082;
          var halb = Math.min(0.2, rHaube(dd) - 0.02), sp = Math.max(1, Math.round(halb * 2 / 0.09));
          for (m = 0; m < sp; m++) {
            x = -halb + (m + 0.5) * halb * 2 / sp;
            haubeListe.push([x, dd, halb * 2 / sp * 0.9, 0.074, 0, '#d6a057']);
            if (n > 0) { stat.push([x - 0.016, dd - 0.022], [x + 0.01, dd - 0.026], [x + 0.022, dd - 0.012]); }
          }
        }
        /* Seitliche Haube: gebogene Lagen */
        for (n = 0; n < 12; n++) {
          dd = 0.085 + n * 0.094;
          var innen = dd < 0.43 ? 0.2 : rWurzel(dd) + 0.006, aussen = rHaube(dd) - 0.004, br = aussen - innen;
          if (br < 0.02) continue;
          var anz = br > 0.2 ? 3 : (br > 0.09 ? 2 : 1), seite;
          for (seite = -1; seite <= 1; seite += 2) for (m = 0; m < anz; m++) {
            var off = m * br / anz, d2 = dd + (m % 2) * 0.035;
            var steil = (rHaube(d2 + 0.03) - rHaube(d2 - 0.03)) / 0.06;
            haubeListe.push([seite * (innen + off + br / anz / 2), d2, br / anz * 0.92, 0.1, -seite * Math.atan(klemm(steil, -1.2, 1.2)) * 0.7, m === anz - 1 ? '#a97a44' : '#c4935a']);
          }
        }
      })();
      var hm = new T.InstancedMesh(kGross, haubeMat, haubeListe.length);
      for (i = 0; i < haubeListe.length; i++) {
        var hl = haubeListe[i];
        dm.position.set(hl[0], hl[1], 0.004); dm.rotation.set(0, 0, hl[4]); dm.scale.set(hl[2], hl[3], 1.15); dm.updateMatrix(); hm.setMatrixAt(i, dm.matrix);
        fc.set(hl[5]).convertSRGBToLinear().multiplyScalar(0.92 + rnd() * 0.15); hm.setColorAt(i, fc);
      }
      haube.add(hm);
      var sm = new T.InstancedMesh(new T.CircleGeometry(0.5, 7), H.haut({ art: null, farbe: '#fff3d8', rau: 0.4, leuchten: '#c9a86a', leuchtkraft: 0.3 }), stat.length);
      for (i = 0; i < stat.length; i++) { dm.position.set(stat[i][0], stat[i][1], 0.062); dm.rotation.set(0, 0, 0); dm.scale.set(0.018, 0.018, 1); dm.updateMatrix(); sm.setMatrixAt(i, dm.matrix); }
      haube.add(sm);
      /* Haube hinten: halbe Drehflaeche; Untergrund im Schnitt */
      var hprof = [], n0;
      for (n0 = 0; n0 <= 18; n0++) { var dd0 = n0 / 18 * 1.18; hprof.push([rHaube(dd0), dd0]); }
      var hr = H.drehform(hprof, { seg: st === 0 ? 10 : 20, glatt: 0, winkel: Math.PI });
      H.lege(hr, 0, 0, -0.012, 1, 1, 1, 0, Math.PI / 2, 0);
      var hrMesh = new T.Mesh(hr, H.haut({ art: 'gewebe', farbe: '#8a6236', mass: [3, 3], rau: 0.75, doppelt: true, relief: 0.03 })); haube.add(hrMesh);
      (function () {
        var sh = new T.Shape(), n;
        sh.moveTo(0, 0);
        for (n = 1; n <= 20; n++) sh.lineTo(rHaube(n / 20 * 0.7), n / 20 * 0.7);
        for (n = 1; n <= 8; n++) sh.lineTo(rHaube(0.7 + n / 8 * 0.45), 0.7 + n / 8 * 0.45);
        for (n = 8; n >= 0; n--) sh.lineTo(rWurzel(0.44 + n / 8 * 0.71), 0.44 + n / 8 * 0.71);
        for (n = 0; n <= 8; n++) sh.lineTo(-rWurzel(0.44 + n / 8 * 0.71), 0.44 + n / 8 * 0.71);
        for (n = 8; n >= 0; n--) sh.lineTo(-rHaube(0.7 + n / 8 * 0.45), 0.7 + n / 8 * 0.45);
        for (n = 20; n >= 1; n--) sh.lineTo(-rHaube(n / 20 * 0.7), n / 20 * 0.7);
        var m = new T.Mesh(new T.ShapeGeometry(sh, 3), H.haut({ art: null, farbe: '#4e351c', rau: 0.9, leuchten: '#1a1006', leuchtkraft: 0.35 }));
        m.position.z = -0.01; haube.add(m);
      })();
      /* Schleim und abgeloeste Haubenzellen */
      var sprof = [];
      for (n0 = 0; n0 <= 16; n0++) { var dd1 = n0 / 16 * 1.0; sprof.push([rHaube(dd1) * (1 + 0.04 * Math.sin(n0 * 1.7)) + 0.1 * Math.sin(Math.PI * Math.min(1, n0 / 13)) + 0.02, dd1 - 0.13 + n0 * 0.006]); }
      sprof.unshift([0.001, -0.17]);
      var schleimGeo = H.drehform(sprof, { seg: st === 0 ? 12 : 24, glatt: 0 }); H.verforme(schleimGeo, 0.04, 3, 4);
      var schleimMat = H.glas({ farbe: '#e9e3c4', durchsicht: 0.93, rand: 0.42, rau: 0.08, glanz: 0.9, leuchten: '#8a7a40', leuchtkraft: 0.15 });
      var schleim = new T.Mesh(schleimGeo, schleimMat); schleim.renderOrder = 5; haube.add(schleim);
      var losN = st === 0 ? 12 : (st === 1 ? 20 : 30), losOrt = [];
      var losMesh = new T.InstancedMesh(H.verforme(new T.SphereGeometry(0.5, st === 0 ? 6 : 8, st === 0 ? 4 : 6), 0.08, 3, 3), H.haut({ art: null, farbe: '#8c6530', rau: 0.55, leuchten: '#2a1a06', leuchtkraft: 0.4 }), losN);
      losMesh.frustumCulled = false; haube.add(losMesh);
      for (i = 0; i < losN; i++) {
        var ld = -0.05 + Math.pow(rnd(), 1.4) * 0.8, lw = rnd() * Math.PI * 2, lr = rHaube(ld + 0.05) + 0.06 + rnd() * 0.12;
        losOrt.push([Math.cos(lw) * lr, ld - 0.04, Math.abs(Math.sin(lw)) * lr * 0.8 * (i % 3 ? 1 : -1), 0.045 + rnd() * 0.035, rnd() * 6, rnd() * 6]);
      }
      function losSetzen(t) {
        for (var n = 0; n < losN; n++) {
          var o = losOrt[n], a = Math.sin(t * 0.35 + o[4]);
          dm.position.set(o[0] * (1 + 0.05 * a), o[1] + 0.028 * Math.sin(t * 0.27 + o[5]), o[2] * (1 + 0.05 * a));
          dm.rotation.set(o[4], o[5] + t * 0.08, o[4] * 0.5); dm.scale.set(o[3] * 1.3, o[3] * 0.8, o[3]); dm.updateMatrix(); losMesh.setMatrixAt(n, dm.matrix);
        }
        losMesh.instanceMatrix.needsUpdate = true;
      }

      /* ---------- 7 · Boden: Koerner mit Wasserfilm, Kruemel, Pilzfaeden ---------- */
      var koerner = [];                                                     // [x, y, z, r, Film]
      /* die Koerner, an denen die Wasserwege beginnen (beidseits) */
      var ZIEL = [
        { s: 1, y: 0.86, x: 1.55, z: -0.17, r: 0.22 }, { s: -1, y: 0.95, x: 1.5, z: -0.16, r: 0.2 },
        { s: 1, y: 1.42, x: 1.45, z: -0.18, r: 0.23 }, { s: -1, y: 1.52, x: 1.66, z: -0.15, r: 0.24 },
        { s: 1, y: 1.95, x: 1.7, z: -0.14, r: 0.19 }, { s: -1, y: 2.0, x: 1.38, z: -0.17, r: 0.2 }
      ];
      for (i = 0; i < ZIEL.length; i++) koerner.push([ZIEL[i].s * ZIEL[i].x, ZIEL[i].y + 0.05, ZIEL[i].z, ZIEL[i].r, 1]);
      function frei(x, y, z, r) {
        if (y < 0.55 && Math.abs(x) < 0.9 + r && z > -1.1 - r) return false;               // der Weg der Spitze bleibt frei
        if (Math.sqrt(x * x + z * z) < M.R + r + 0.1) return false;
        for (var n = 0; n < koerner.length; n++) { var o = koerner[n], dx = o[0] - x, dy = o[1] - y, dz = o[2] - z; if (dx * dx + dy * dy + dz * dz < (o[3] + r) * (o[3] + r) * 0.92) return false; }
        return true;
      }
      var versuche = 0, soll = st === 0 ? 44 : (st === 1 ? 54 : 62);
      while (koerner.length < soll && versuche++ < 3000) {
        var side = rnd() < 0.5 ? -1 : 1, kx = side * (0.85 + rnd() * 1.55), ky = -2.55 + rnd() * 5.1, kz = -1.6 + rnd() * 1.75, kr = 0.1 + rnd() * rnd() * 0.3;
        if (rnd() < 0.2) { kx = (rnd() - 0.5) * 3.2; kz = -1.3 - rnd() * 0.8; }
        if (kz > -0.15) kr *= 0.75;
        if (frei(kx, ky, kz, kr)) koerner.push([kx, ky, kz, kr, rnd() < 0.3 ? 1 : 0]);
      }
      var bodenMat = H.haut({ art: 'boden', farbe: '#ffffff', mass: 2, rau: 0.92, relief: 0.045 });
      var bodenTon = ['#74502f', '#543822', '#8a6236', '#432c1c', '#7c5c42', '#634127'];
      var kornGeos = [];
      for (i = 0; i < 3; i++) {
        var kg2 = new T.IcosahedronGeometry(1, st === 2 ? 2 : 1); H.verforme(kg2, 0.34, 1.6, i * 3 + 1); kg2.computeVertexNormals(); kornGeos.push(kg2);
      }
      var kornMesh = [];
      for (i = 0; i < 3; i++) {
        var nI = 0; for (j = 0; j < koerner.length; j++) if (j % 3 === i) nI++;
        var km = new T.InstancedMesh(kornGeos[i], bodenMat, nI), c = 0;
        for (j = 0; j < koerner.length; j++) if (j % 3 === i) {
          var o1 = koerner[j]; dm.position.set(o1[0], o1[1], o1[2]); dm.rotation.set(rnd() * 6, rnd() * 6, rnd() * 6);
          dm.scale.set(o1[3] * (1.0 + rnd() * 0.15), o1[3] * (0.82 + rnd() * 0.2), o1[3] * (0.9 + rnd() * 0.15)); dm.updateMatrix(); km.setMatrixAt(c, dm.matrix);
          fc.set(bodenTon[(j * 5) % bodenTon.length]).convertSRGBToLinear().multiplyScalar(1.15 + rnd() * 0.5); km.setColorAt(c, fc); c++;
        }
        km.frustumCulled = false; g.add(km); kornMesh.push(km);
      }
      var kruN = st === 0 ? 70 : (st === 1 ? 150 : 230), kruG = new T.IcosahedronGeometry(1, 0), kru = new T.InstancedMesh(kruG, bodenMat, kruN), kn0 = 0;
      for (i = 0; i < kruN * 3 && kn0 < kruN; i++) {
        var cx = (rnd() - 0.5) * 5, cy = -2.7 + rnd() * 5.4, cz = -1.7 + rnd() * 1.75, cr = 0.02 + rnd() * rnd() * 0.07;
        if (rnd() < 0.55 && koerner.length) { var ko = koerner[Math.floor(rnd() * koerner.length)]; var u1 = rnd() * 6.28, u2 = rnd() * 3 - 1.5; cx = ko[0] + Math.cos(u1) * Math.cos(u2) * ko[3]; cy = ko[1] + Math.sin(u2) * ko[3]; cz = ko[2] + Math.sin(u1) * Math.cos(u2) * ko[3]; }
        if (cz > -0.02 && Math.abs(cx) < 1.7) continue;
        if (Math.sqrt(cx * cx + cz * cz) < M.R + cr + 0.06 || (cy < 0.55 && Math.abs(cx) < 0.85 && cz > -1)) continue;
        dm.position.set(cx, cy, cz); dm.rotation.set(rnd() * 6, rnd() * 6, rnd() * 6); dm.scale.set(cr * 1.2, cr * 0.85, cr); dm.updateMatrix(); kru.setMatrixAt(kn0, dm.matrix);
        fc.set(bodenTon[i % bodenTon.length]).convertSRGBToLinear().multiplyScalar(1.1 + rnd() * 0.6); kru.setColorAt(kn0, fc); kn0++;
      }
      kru.count = kn0; kru.frustumCulled = false; g.add(kru);
      /* Wasserfilm um die Koerner */
      var filme = [];
      for (i = 0; i < koerner.length; i++) if (koerner[i][4]) filme.push(koerner[i]);
      var filmMat = H.glas({ farbe: '#5ab4ee', durchsicht: 0.93, rand: 0.4, rau: 0.02, glanz: 1.8, leuchten: '#1c6c9c', leuchtkraft: 0.3 });
      var filmG = new T.IcosahedronGeometry(1, st === 2 ? 2 : 1); H.verforme(filmG, 0.12, 1.8, 5); filmG.computeVertexNormals();
      var film = new T.InstancedMesh(filmG, filmMat, filme.length);
      for (i = 0; i < filme.length; i++) { var f1 = filme[i]; dm.position.set(f1[0], f1[1], f1[2]); dm.rotation.set(rnd() * 6, rnd() * 6, rnd() * 6); dm.scale.setScalar(f1[3] * 1.2); dm.updateMatrix(); film.setMatrixAt(i, dm.matrix); }
      film.renderOrder = 3; film.frustumCulled = false; g.add(film);

      /* Pilzfaeden: fein, verzweigt, an die Wurzel angelehnt (links unten hinten) */
      var pilzGeos = [];
      function faden(p, n, r) {
        var pts = [p], x = p.x, y = p.y, z = p.z, dx = -0.8 - rnd() * 0.4, dy = rnd() - 0.5, dz = (rnd() - 0.5) * 0.7, i1;
        for (i1 = 0; i1 < n; i1++) {
          dx += (rnd() - 0.5) * 0.8; dy += (rnd() - 0.5) * 0.9; dz += (rnd() - 0.5) * 0.6; var l = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1; dx /= l; dy /= l; dz /= l; if (dx > 0.2) dx = -0.3;
          x += dx * 0.17; y += dy * 0.17; z = klemm(z + dz * 0.14, -0.9, -0.03);
          pts.push(V(x, y, z));
        }
        var kurve = H.bahn(pts);
        pilzGeos.push(H.rohr(kurve, function (u) { return r * (1 - u * 0.55); }, { lang: st === 0 ? n * 2 : n * 4, rund: st === 0 ? 3 : 5, kappen: true }));
        return pts;
      }
      var pilzStart = [V(-0.6, 1.75, -0.2), V(-0.62, 1.15, -0.12), V(-0.58, 0.6, -0.25), V(-0.55, 1.55, -0.34), V(-0.57, 0.9, -0.4)];
      for (i = 0; i < pilzStart.length; i++) {
        var pf = faden(pilzStart[i], 9, 0.014);
        faden(pf[3].clone(), 5, 0.009); if (st) faden(pf[6].clone(), 4, 0.008);
      }
      var pilzMat = H.haut({ art: null, farbe: '#f4f0e6', rau: 0.6, leuchten: '#9a95a8', leuchtkraft: 0.28 });
      var pilze = new T.Mesh(H.zusammen(pilzGeos), pilzMat); g.add(pilze);

      /* ---------- 8 · Wurzelhaare: je eine Ausstuelpung einer Oberhautzelle ---------- */
      var haarListe = [];                                                 // {pts, y}
      function weg_aus_korn(p, rh) {
        for (var n = 0; n < koerner.length; n++) {
          var o = koerner[n], dx = p.x - o[0], dy = p.y - o[1], dz = p.z - o[2], l = Math.sqrt(dx * dx + dy * dy + dz * dz), min = o[3] * 1.05 + rh;
          if (l < min) { l = l || 1e-3; p.x = o[0] + dx / l * min; p.y = o[1] + dy / l * min; p.z = o[2] + dz / l * min; }
        }
      }
      var HAARPFAD = [];                                                  // die Haare, durch die das Wasser gezeigt wird
      for (i = 0; i < ZIEL.length; i++) {
        var z0 = ZIEL[i], s0 = z0.s, y0 = z0.y - 0.06;
        var ende = V(s0 * (z0.x - z0.r * 0.62), z0.y + 0.0, z0.z + z0.r * 1.05);
        var pts = [V(s0 * (M.R - 0.05), y0, 0.02), V(s0 * (M.R + 0.16), y0 + 0.015, 0.035), V(s0 * (M.R + (z0.x - M.R) * 0.42), y0 + 0.07, 0.05), V(s0 * (z0.x - z0.r * 1.3), z0.y + 0.015, 0.045), ende, V(s0 * (z0.x - z0.r * 0.05), z0.y + z0.r * 0.55, z0.z + z0.r * 0.9)];
        HAARPFAD.push(pts);
        haarListe.push({ pts: pts, y: y0, r: 0.028 });
      }
      var nHaar = st === 0 ? 48 : (st === 1 ? 78 : 112);
      for (i = 0; i < nHaar; i++) {
        var th3 = (i * 0.61803398875 % 1) * Math.PI, hy = -0.2 + ((i * 0.7548776662) % 1) * 2.38;
        if (i % 4 === 0) th3 = rnd() < 0.5 ? 0.12 + rnd() * 0.3 : Math.PI - 0.12 - rnd() * 0.3;
        var cs = Math.cos(th3), sn = -Math.sin(th3), len = 0.45 + rnd() * 0.75, hp = [V(cs * (M.R - 0.05), hy, sn * (M.R - 0.05))], kk, dyy = (rnd() - 0.4) * 0.5, dth = 0;
        for (kk = 1; kk <= 5; kk++) {
          dth += (rnd() - 0.5) * 0.12;
          var rr3 = M.R - 0.05 + len * kk / 5, a3 = th3 + dth * kk * 0.5;
          var p3 = V(Math.cos(a3) * rr3 + (rnd() - 0.5) * 0.07, hy + dyy * len * kk / 5 + (rnd() - 0.5) * 0.09 + Math.sin(kk * 1.3 + i) * 0.03, -Math.sin(a3) * rr3 + (rnd() - 0.5) * 0.07);
          p3.z = Math.min(p3.z, 0.03);
          weg_aus_korn(p3, 0.03);
          p3.z = Math.min(p3.z, 0.06);
          hp.push(p3);
        }
        haarListe.push({ pts: hp, y: hy, r: 0.02 + rnd() * 0.006 });
      }
      var haarGeos = [], haarMeta = [], haarV = 0;
      for (i = 0; i < haarListe.length; i++) {
        var ha = haarListe[i], hk = H.bahn(ha.pts);
        var hg = H.rohr(hk, (function (r0) { return function (u) { return r0 * (u > 0.93 ? Math.sqrt(Math.max(0.05, 1 - (u - 0.93) / 0.07 * 0.8)) : (1 - u * 0.25)); }; })(ha.r), { lang: st === 0 ? 7 : (st === 1 ? 10 : 16), rund: st === 0 ? 3 : (st === 1 ? 4 : 6), kappen: st > 0 });
        haarMeta.push({ von: haarV, n: hg.attributes.position.count, y: ha.y, x: ha.pts[0].x, yy: ha.pts[0].y, z: ha.pts[0].z, g: -1 });
        haarV += hg.attributes.position.count; haarGeos.push(hg);
      }
      var haarGeo = H.zusammen(haarGeos), haarBasis = new Float32Array(haarGeo.attributes.position.array);
      var haarMat = H.haut({ art: null, farbe: '#cbab6e', rau: 0.42, glanz: 0.45, leuchten: '#4a3410', leuchtkraft: 0.3 });
      var haare = new T.Mesh(haarGeo, haarMat); haare.frustumCulled = false; g.add(haare);
      function setzeHaare(yT) {
        var p = haarGeo.attributes.position.array, n, v, geaendert = false;
        for (n = 0; n < haarMeta.length; n++) {
          var m = haarMeta[n], gr = klemm((m.y - (yT + M.haar)) / 0.45, 0, 1);
          gr = gr * gr * (3 - 2 * gr);
          if (Math.abs(gr - m.g) < 0.004) continue;
          m.g = gr; geaendert = true;
          for (v = m.von; v < m.von + m.n; v++) {
            var k3 = v * 3;
            p[k3] = m.x + (haarBasis[k3] - m.x) * gr; p[k3 + 1] = m.yy + (haarBasis[k3 + 1] - m.yy) * gr; p[k3 + 2] = m.z + (haarBasis[k3 + 2] - m.z) * gr;
          }
        }
        if (geaendert) haarGeo.attributes.position.needsUpdate = true;
      }

      /* ---------- 9 · Wasserwege ---------- */
      /* Querwaende der fertigen Reihen bei s = 0 (sie bleiben im Boden stehen) */
      function querwand(di, yWunsch) {
        var n, best = yWunsch, ab = 9;
        for (n = -3; n < 46; n++) { var y = M.spitze0 + F(n + di.phase); if (Math.abs(y - yWunsch) < ab) { ab = Math.abs(y - yWunsch); best = y; } }
        return best;
      }
      function datei(anteil) { var n, b = null, a = 9; for (n = 0; n < dateien.length; n++) if (Math.abs(dateien[n].x - anteil) < a) { a = Math.abs(dateien[n].x - anteil); b = dateien[n]; } return b; }
      var WZ = 0.075, apoWege = [], symWege = [], apoPunkte = [], symPunkte = [];
      for (i = 0; i < ZIEL.length; i++) {
        var z1 = ZIEL[i], s1 = z1.s, hpf = HAARPFAD[i];
        var yy = z1.y - 0.04;
        var tip = [], n1;
        for (n1 = 4; n1 >= 1; n1--) tip.push(V(hpf[n1].x, hpf[n1].y, hpf[n1].z + 0.025));
        /* apoplastisch: in den Waenden, am Casparischen Streifen durch die Endodermiszelle */
        var wx = [0.99, 0.853, 0.723, 0.594, 0.465];                      // Laengswaende (Anteil am Radius), von aussen nach innen
        var ap = [V(s1 * (z1.x - 0.04), z1.y + z1.r * 0.45, z1.z + z1.r * 1.1), V(s1 * (z1.x - z1.r * 0.6), z1.y + 0.03, z1.z + z1.r * 1.15)].concat(tip).concat([V(s1 * xw(1.0), yy, WZ)]);
        var yAlt = yy;
        for (n1 = 1; n1 < wx.length; n1++) {
          var di2 = datei(s1 * (wx[n1 - 1] + wx[n1]) / 2), yq = querwand(di2, yAlt + 0.06);
          ap.push(V(s1 * xw(wx[n1 - 1]), (yAlt + yq) / 2, WZ), V(s1 * xw(wx[n1 - 1] - 0.012), yq, WZ), V(s1 * xw(wx[n1] + 0.012), yq, WZ)); yAlt = yq;
        }
        var de = datei(s1 * 0.40), ye = querwand(de, yAlt + 0.12) - 0.15;
        ap.push(V(s1 * xw(0.465), ye, WZ), V(s1 * xw(0.40), ye + 0.015, 0.09), V(s1 * xw(0.335), ye + 0.02, WZ),
          V(s1 * xw(0.29), ye + 0.08, WZ), V(s1 * xw(0.17), ye + 0.12, WZ), V(s1 * xw(0.04), ye + 0.18, 0.08), V(s1 * 0.022, ye + 0.3, 0.085));
        apoWege.push(H.bahn(ap, { spannung: 0.12 })); apoPunkte.push(ap);
        /* symplastisch: durch die Zellmitten, von Zelle zu Zelle durch Plasmodesmen */
        var sp2 = [V(s1 * (z1.x - 0.04), z1.y + z1.r * 0.45, z1.z + z1.r * 1.1), V(s1 * (z1.x - z1.r * 0.55), z1.y + 0.02, z1.z + z1.r * 1.1)].concat(tip).concat([V(s1 * xw(0.93), yy, WZ)]);
        var mitten = [0.915, 0.785, 0.66, 0.525, 0.40, 0.29, 0.17], y3 = yy;
        for (n1 = 0; n1 < mitten.length; n1++) { y3 = yy + n1 * 0.022 + Math.sin(n1 * 2.4 + i) * 0.035; sp2.push(V(s1 * xw(mitten[n1]), y3, WZ + 0.004)); }
        sp2.push(V(s1 * xw(0.05), y3 + 0.07, 0.085), V(s1 * 0.022, y3 + 0.2, 0.085));
        symWege.push(H.bahn(sp2, { spannung: 0.3 })); symPunkte.push(sp2);
      }
      function fuehrung(wege, farbe) {
        var z = [], n;
        for (n = 0; n < wege.length; n++) z.push(H.rohr(wege[n], 0.014, { lang: st === 0 ? 40 : 90, rund: st === 0 ? 3 : 4, kappen: false }));
        var m = new T.Mesh(H.zusammen(z), new T.MeshBasicMaterial({ color: new T.Color(farbe), transparent: true, opacity: 0, depthWrite: false }));
        m.renderOrder = 5; g.add(m); return m;
      }
      var fApo = fuehrung(apoWege, '#2f9df0'), fSym = fuehrung(symWege, '#1667d0');
      var xylemWege = [];
      for (i = 0; i < 2; i++) xylemWege.push(new T.LineCurve3(V(i ? 0.022 : -0.022, 0.9, 0.078), V(i ? 0.022 : -0.022, M.oben - 0.02, 0.078)));
      var sApo = H.strom({ stoff: 'wasser', bahn: apoWege, n: 88, tempo: 0.34, streuung: 0.006, groesse: 0.055, ende: 0.06, samen: 41, dreh: 0.7 });
      var sSym = H.strom({ stoff: 'wasser', bahn: symWege, n: 88, tempo: 0.27, streuung: 0.006, groesse: 0.055, ende: 0.06, samen: 43, dreh: 0.7, staerke: 0 });
      var sXyl = H.strom({ stoff: 'wasser', bahn: xylemWege, n: 26, tempo: 0.42, streuung: 0.006, groesse: 0.045, ende: 0.04, samen: 47 });
      /* Zucker kommt aus den Blaettern im Siebteil herab zur wachsenden Spitze (Bahnen folgen der Spitze beim Wachsen nicht: sie enden in der Teilungszone) */
      var zw = [];
      for (i = -1; i <= 1; i += 2) zw.push(H.bahn([V(i * xw(0.17), M.oben, 0.078), V(i * xw(0.17), 0.5, 0.078), V(i * xw(0.17), M.spitze0 + 1.3, 0.078), V(i * xw(0.15), M.spitze0 + 0.95, 0.078), V(i * xw(0.3), M.spitze0 + 0.62, 0.078)]));
      var sZuck = H.strom({ stoff: 'zucker', bahn: zw, n: 22, tempo: 0.27, streuung: 0.008, groesse: 0.04, ende: 0.06, samen: 53 });
      var stroeme = [sApo, sSym, sXyl, sZuck];
      var zuckerGruppe = new T.Group(); g.add(zuckerGruppe); zuckerGruppe.add(sZuck.objekt);
      g.add(sApo.objekt, sSym.objekt, sXyl.objekt);

      /* Die Kontrollstelle: ein ruhiger Ring um die Endodermiszellen, durch die das Wasser muss */
      var tore = [];
      for (i = 0; i < apoWege.length; i++) { var pl = apoPunkte[i]; tore.push(pl[pl.length - 6]); }
      var torMesh = new T.InstancedMesh(new T.TorusGeometry(0.044, 0.007, 4, st === 0 ? 14 : 22), new T.MeshBasicMaterial({ color: '#ffc04a', transparent: true, opacity: 0.8, depthWrite: false }), tore.length);
      for (i = 0; i < tore.length; i++) { dm.position.set(tore[i].x, tore[i].y, 0.082); dm.rotation.set(0, 0, 0); dm.scale.set(1, 1.35, 1); dm.updateMatrix(); torMesh.setMatrixAt(i, dm.matrix); }
      torMesh.renderOrder = 5; torMesh.frustumCulled = false; g.add(torMesh);

      /* ---------- 10 · Zustand ---------- */
      var Zs = { s: -1, sZiel: 0.3, weg: 0, wegZiel: 0, gesetzt: -1, erst: true };
      function setze_(s) { setzeZellen(s); haube.position.y = lageY; setzeHaare(lageY); Zs.gesetzt = s; }
      function lage(was) {
        var sym = w.regler.weg === 'symplast';
        Zs.wegZiel = sym ? 1 : 0;
        sApo.staerke = sym ? 0 : 1; sSym.staerke = sym ? 1 : 0;
        Zs.sZiel = klemm(Number(w.regler.wachstum) || 0, 0, 100) / 100;
        if (was) w.sag(was === 'weg' ? (sym ? 'ws_sag_sym' : 'ws_sag_apo') : 'ws_sag_wachs');
      }

      /* ---------- 11 · Rueckgabe ---------- */
      function yS() { return lageY; }
      function ortTipp(dd, x) { return function (v) { return v.set(x, yS() + dd, 0.08); }; }
      function blickTipp(dd, x, abstand, winkel, hoehe) { return { get auf() { return [x, yS() + dd, 0]; }, abstand: abstand, winkel: winkel, hoehe: hoehe }; }
      var yEndo = 1.45;
      return {
        kamera: { auf: [0, 0.02, 0], abstand: 5.5, winkel: -5, hoehe: 14, min: 1.0, max: 9, hoeheMin: -30, hoeheMax: 55, schwenk: 2.0 },
        stoffe: ['wasser', 'zucker'],
        teile: [
          { id: 'haube', titel: 'ws_haube', satz: 'ws_haube_s', mehr: 'ws_haube_m', ort: ortTipp(0.17, -0.3), rang: 1, hell: [hm, hrMesh],
            blick: blickTipp(0.34, 0, 2.3, 4, 4) },
          { id: 'haar', titel: 'ws_haar', satz: 'ws_haar_s', mehr: 'ws_haar_m', ort: V(1.05, 1.47, 0.06), rang: 1, hell: [haare],
            blick: { auf: [1.02, 1.42, 0], abstand: 2.1, winkel: -10, hoehe: 8 } },
          { id: 'endodermis', titel: 'ws_endo', satz: 'ws_endo_s', mehr: 'ws_endo_m', ort: V(-xw(0.40), 1.25, 0.09), rang: 1,
            blick: { auf: [-0.28, 1.45, 0], abstand: 1.5, winkel: -6, hoehe: 5 } },
          { id: 'holz', titel: 'ws_holz', satz: 'ws_holz_s', mehr: 'ws_holz_m', ort: V(0.0, 1.78, 0.09), rang: 1, hell: gefaesse.concat([ringMesh]),
            blick: { auf: [0, 1.75, 0], abstand: 1.5, winkel: 14, hoehe: 8 } },
          { id: 'casparisch', titel: 'ws_casp', satz: 'ws_casp_s', mehr: 'ws_casp_m', ort: V(xw(0.40), 1.68, 0.09), rang: 2, hell: [cMesh],
            blick: { auf: [0.26, yEndo + 0.15, 0], abstand: 1.15, winkel: 8, hoehe: 4 } },
          { id: 'sieb', titel: 'ws_sieb', satz: 'ws_sieb_s', ort: V(-xw(0.17), 0.45, 0.09), rang: 2, hell: [sMesh],
            blick: { auf: [-0.1, 0.55, 0], abstand: 1.6, winkel: -12, hoehe: 6 } },
          { id: 'rinde', titel: 'ws_rinde', satz: 'ws_rinde_s', ort: V(xw(0.66), 0.95, 0.07), rang: 2,
            blick: { auf: [0.4, 0.95, 0], abstand: 1.6, winkel: 6, hoehe: 4 } },
          { id: 'oberhaut', titel: 'ws_epi', satz: 'ws_epi_s', ort: V(-xw(0.93), 0.72, 0.07), rang: 2, seite: [-0.8, 0.1, -0.5],
            blick: { auf: [-0.56, 0.9, 0], abstand: 1.7, winkel: -24, hoehe: 6 } },
          { id: 'strecken', titel: 'ws_streck', satz: 'ws_streck_s', mehr: 'ws_streck_m', ort: ortTipp(1.4, 0.3), rang: 2,
            blick: blickTipp(1.4, 0.05, 1.9, 0, 4) },
          { id: 'teilung', titel: 'ws_teilung', satz: 'ws_teilung_s', mehr: 'ws_teilung_m', ort: ortTipp(0.68, -0.16), rang: 2,
            blick: blickTipp(0.7, 0, 1.45, 0, 4) },
          { id: 'korn', titel: 'ws_korn', satz: 'ws_korn_s', mehr: 'ws_korn_m', ort: V(ZIEL[3].s * ZIEL[3].x, ZIEL[3].y + 0.05, ZIEL[3].z + ZIEL[3].r + 0.06), rang: 2, hell: [film],
            blick: { auf: [-1.55, 1.55, 0], abstand: 1.8, winkel: 12, hoehe: 8 } },
          { id: 'pilz', titel: 'ws_pilz', satz: 'ws_pilz_s', ort: V(-1.3, 0.7, -0.2), rang: 2, tiefer: 'mykorrhiza', hell: [pilze],
            blick: { auf: [-1.15, 1.0, -0.2], abstand: 2.4, winkel: -26, hoehe: 8 } }
        ],
        regler: [
          { id: 'weg', titel: 'ws_r_weg', art: 'wahl', werte: [{ id: 'apoplast', titel: 'ws_apo' }, { id: 'symplast', titel: 'ws_sym' }], start: 'apoplast', wechsel: function () { lage(Zs.erst ? null : 'weg'); } },
          { id: 'wachstum', titel: 'ws_r_wachs', art: 'schieber', min: 0, max: 100, schritt: 1, start: 25, wechsel: function () { lage(null); } }
        ],
        bild: function (dt, t) {
          if (Zs.erst) { Zs.erst = false; Zs.s = Zs.sZiel; Zs.weg = Zs.wegZiel; setze_(Zs.s); }
          Zs.s = w.ruhig ? Zs.sZiel : H.geh(Zs.s, Zs.sZiel, 2.4, dt);
          if (Math.abs(Zs.s - Zs.gesetzt) > 0.0015) setze_(Zs.s);
          Zs.weg = H.geh(Zs.weg, Zs.wegZiel, 3, dt);
          fApo.material.opacity = 0.85 * (1 - Zs.weg); fSym.material.opacity = 0.9 * Zs.weg;
          fApo.visible = Zs.weg < 0.98; fSym.visible = Zs.weg > 0.02;
          torMesh.material.opacity = (0.45 + 0.3 * Math.sin(t * 2.2)) * (1 - 0.3 * Zs.weg);
          zuckerGruppe.position.y = 0;
          losSetzen(t);
          for (var n = 0; n < stroeme.length; n++) stroeme[n].takt(dt);
        },
        folge: function (stoff) { H.folge(stroeme, stoff); fApo.visible = fSym.visible = !stoff || stoff === 'wasser'; torMesh.visible = !stoff || stoff === 'wasser'; }
      };
    }
  });

  /* ================================================================ Texte (de · fr · it · en · es) */
  A.texte({
    ws_titel: { de: 'Die Wurzelspitze', fr: 'La pointe de la racine', it: 'La punta della radice', en: 'The root tip', es: 'La punta de la raíz' },
    ws_satz: {
      de: 'Vorne aufgeschnitten: So wächst eine Wurzel in die Erde, und so kommt das Wasser in die Pflanze.',
      fr: 'Coupée à l’avant : voici comment une racine s’enfonce dans la terre et comment l’eau entre dans la plante.',
      it: 'Tagliata davanti: così una radice cresce nella terra e così l’acqua entra nella pianta.',
      en: 'Cut open at the front: this is how a root grows into the soil and how water gets into the plant.',
      es: 'Abierta por delante: así crece una raíz en la tierra y así entra el agua en la planta.'
    },
    ws_mehr: {
      de: 'Das Modell ist vereinfacht: Die Zonen sind in der Länge gerafft, es zeigt weit weniger Zellen als in Wirklichkeit, und die Wasserteilchen sind stark vergrössert.',
      fr: 'Le modèle est simplifié : les zones sont raccourcies, il montre bien moins de cellules qu’en réalité et les particules d’eau sont fortement agrandies.',
      it: 'Il modello è semplificato: le zone sono accorciate, mostra molte meno cellule che nella realtà e le particelle d’acqua sono fortemente ingrandite.',
      en: 'The model is simplified: the zones are shortened lengthwise, it shows far fewer cells than in reality, and the water particles are greatly enlarged.',
      es: 'El modelo está simplificado: las zonas están acortadas, muestra muchas menos células que en la realidad y las partículas de agua están muy ampliadas.'
    },
    ws_haube: { de: 'Wurzelhaube', fr: 'Coiffe', it: 'Cuffia radicale', en: 'Root cap', es: 'Cofia' },
    ws_haube_s: {
      de: 'Eine Kappe aus Zellen schützt die Spitze beim Vordringen. Sie scheidet Schleim aus, und aussen lösen sich Zellen ab.',
      fr: 'Un capuchon de cellules protège la pointe qui avance. Il sécrète un mucilage et des cellules se détachent à sa surface.',
      it: 'Un cappuccio di cellule protegge la punta che avanza. Produce una mucillagine e all’esterno le cellule si staccano.',
      en: 'A cap of cells protects the advancing tip. It releases mucilage, and cells peel off from its surface.',
      es: 'Un capuchón de células protege la punta al avanzar. Segrega mucílago y en su superficie se desprenden células.'
    },
    ws_haube_m: {
      de: 'Die Zellen in der Mitte enthalten Stärkekörner, die nach unten sinken. Daran erkennt die Wurzel, wo unten ist.',
      fr: 'Les cellules du centre contiennent des grains d’amidon qui tombent vers le bas. La racine sait ainsi où est le bas.',
      it: 'Le cellule al centro contengono granuli di amido che si depositano in basso. Così la radice capisce dov’è il basso.',
      en: 'The central cells hold starch grains that settle downwards. This is how the root senses which way is down.',
      es: 'Las células del centro tienen granos de almidón que caen hacia abajo. Así la raíz percibe dónde está abajo.'
    },
    ws_teilung: { de: 'Teilungszone', fr: 'Zone de division', it: 'Zona di divisione', en: 'Division zone', es: 'Zona de división' },
    ws_teilung_s: {
      de: 'Kleine, dicht gefüllte Zellen mit grossem Zellkern. Hier teilen sie sich immer wieder (Meristem).',
      fr: 'De petites cellules bien remplies, au gros noyau. Ici elles se divisent sans cesse (méristème).',
      it: 'Piccole cellule piene, con un grosso nucleo. Qui si dividono di continuo (meristema).',
      en: 'Small, densely filled cells with large nuclei. Here they divide again and again (meristem).',
      es: 'Células pequeñas y densas, con un núcleo grande. Aquí se dividen una y otra vez (meristemo).'
    },
    ws_teilung_m: {
      de: 'Aus ihnen entstehen nach oben neue Wurzelzellen und nach unten neue Zellen der Haube.',
      fr: 'Elles produisent vers le haut de nouvelles cellules de racine et vers le bas de nouvelles cellules de la coiffe.',
      it: 'Verso l’alto producono nuove cellule della radice, verso il basso nuove cellule della cuffia.',
      en: 'They make new root cells towards the top and new cap cells towards the bottom.',
      es: 'Hacia arriba forman nuevas células de la raíz y hacia abajo nuevas células de la cofia.'
    },
    ws_streck: { de: 'Streckungszone', fr: 'Zone d’élongation', it: 'Zona di distensione', en: 'Elongation zone', es: 'Zona de elongación' },
    ws_streck_s: {
      de: 'Die Zellen nehmen Wasser in ihren Zellsaftraum auf und werden um ein Vielfaches länger. Das schiebt die Spitze voran.',
      fr: 'Les cellules remplissent leur vacuole d’eau et deviennent plusieurs fois plus longues. Cela pousse la pointe en avant.',
      it: 'Le cellule accumulano acqua nel vacuolo e diventano molte volte più lunghe. Così la punta viene spinta avanti.',
      en: 'The cells draw water into their vacuole and grow many times longer. This pushes the tip forward.',
      es: 'Las células acumulan agua en su vacuola y se alargan muchas veces. Eso empuja la punta hacia delante.'
    },
    ws_streck_m: {
      de: 'Darüber reifen die Zellen aus und bleiben im Boden an ihrem Platz. Schieb den Regler „Wachstum“, um es zu sehen.',
      fr: 'Au-dessus, les cellules arrivent à maturité et restent en place dans le sol. Déplace le curseur « Croissance » pour le voir.',
      it: 'Più in alto le cellule maturano e restano al loro posto nel terreno. Sposta il cursore «Crescita» per vederlo.',
      en: 'Higher up the cells mature and stay where they are in the soil. Move the “Growth” slider to see it.',
      es: 'Más arriba las células maduran y se quedan en su sitio en el suelo. Mueve el control «Crecimiento» para verlo.'
    },
    ws_haar: { de: 'Wurzelhaar', fr: 'Poil absorbant', it: 'Pelo radicale', en: 'Root hair', es: 'Pelo radical' },
    ws_haar_s: {
      de: 'Ein dünner Fortsatz einer einzigen Oberhautzelle. Er schmiegt sich an Bodenkörner und vergrössert die Oberfläche der Wurzel stark.',
      fr: 'Un fin prolongement d’une seule cellule de l’épiderme. Il épouse les grains du sol et augmente beaucoup la surface de la racine.',
      it: 'Un sottile prolungamento di una sola cellula dell’epidermide. Aderisce ai granelli e aumenta molto la superficie della radice.',
      en: 'A thin outgrowth of a single surface cell. It hugs the soil particles and greatly increases the root’s surface.',
      es: 'Una fina prolongación de una sola célula de la epidermis. Se adhiere a los granos del suelo y aumenta mucho la superficie de la raíz.'
    },
    ws_haar_m: {
      de: 'Wurzelhaare leben kurz. Nahe der wachsenden Spitze entstehen ständig neue.',
      fr: 'Les poils absorbants vivent peu de temps. Il s’en forme sans cesse de nouveaux près de la pointe en croissance.',
      it: 'I peli radicali hanno vita breve. Ne nascono continuamente di nuovi vicino alla punta in crescita.',
      en: 'Root hairs are short-lived. New ones keep forming near the growing tip.',
      es: 'Los pelos radicales viven poco. Cerca de la punta en crecimiento surgen continuamente otros nuevos.'
    },
    ws_epi: { de: 'Oberhaut (Rhizodermis)', fr: 'Épiderme (rhizoderme)', it: 'Epidermide (rizoderma)', en: 'Root epidermis', es: 'Epidermis (rizodermis)' },
    ws_epi_s: {
      de: 'Die äusserste Zellschicht der jungen Wurzel. Sie nimmt Wasser und Mineralstoffe auf und bildet die Wurzelhaare.',
      fr: 'La couche externe de la jeune racine. Elle absorbe l’eau et les minéraux et forme les poils absorbants.',
      it: 'Lo strato più esterno della radice giovane. Assorbe acqua e minerali e forma i peli radicali.',
      en: 'The outermost layer of cells of the young root. It takes up water and minerals and forms the root hairs.',
      es: 'La capa más externa de la raíz joven. Absorbe agua y minerales y forma los pelos radicales.'
    },
    ws_rinde: { de: 'Rinde', fr: 'Cortex', it: 'Corteccia', en: 'Cortex', es: 'Córtex' },
    ws_rinde_s: {
      de: 'Mehrere Lagen lockerer Zellen. Sie leiten Wasser nach innen und speichern Stärke.',
      fr: 'Plusieurs couches de cellules lâches. Elles conduisent l’eau vers l’intérieur et stockent de l’amidon.',
      it: 'Diversi strati di cellule lasse. Conducono l’acqua verso l’interno e immagazzinano amido.',
      en: 'Several layers of loose cells. They pass water inwards and store starch.',
      es: 'Varias capas de células laxas. Conducen el agua hacia dentro y almacenan almidón.'
    },
    ws_endo: { de: 'Endodermis', fr: 'Endoderme', it: 'Endoderma', en: 'Endodermis', es: 'Endodermis' },
    ws_endo_s: {
      de: 'Eine Zellschicht rund um den inneren Strang. Alles Wasser muss hier durch eine Zelle hindurch: die Kontrollstelle.',
      fr: 'Une couche de cellules autour du cylindre central. Toute l’eau doit ici traverser une cellule : c’est le poste de contrôle.',
      it: 'Uno strato di cellule attorno al cilindro centrale. Tutta l’acqua deve attraversare una cellula: è il posto di controllo.',
      en: 'A layer of cells around the central strand. All water has to pass through a cell here: the checkpoint.',
      es: 'Una capa de células alrededor del cilindro central. Toda el agua debe pasar aquí por una célula: el puesto de control.'
    },
    ws_endo_m: {
      de: 'Die Membran dieser Zellen wählt aus, welche Stoffe in den Zentralzylinder gelangen.',
      fr: 'La membrane de ces cellules choisit quelles substances entrent dans le cylindre central.',
      it: 'La membrana di queste cellule sceglie quali sostanze entrano nel cilindro centrale.',
      en: 'The membrane of these cells selects which substances reach the central strand.',
      es: 'La membrana de estas células elige qué sustancias pasan al cilindro central.'
    },
    ws_casp: { de: 'Casparischer Streifen', fr: 'Bande de Caspary', it: 'Banda del Caspary', en: 'Casparian strip', es: 'Banda de Caspary' },
    ws_casp_s: {
      de: 'Ein wasserdichtes Band in den Wänden der Endodermis. Es sperrt den Weg durch die Zellwände.',
      fr: 'Une bande imperméable dans les parois de l’endoderme. Elle ferme le passage par les parois.',
      it: 'Una fascia impermeabile nelle pareti dell’endoderma. Sbarra la via attraverso le pareti.',
      en: 'A waterproof band in the walls of the endodermis. It blocks the route through the cell walls.',
      es: 'Una banda impermeable en las paredes de la endodermis. Cierra el camino por las paredes.'
    },
    ws_casp_m: {
      de: 'Er besteht vor allem aus Holzstoff (Lignin). Später kommt bei vielen Wurzeln eine Korkschicht (Suberin) dazu.',
      fr: 'Elle est faite surtout de lignine. Plus tard, chez beaucoup de racines, une couche de subérine s’y ajoute.',
      it: 'È fatta soprattutto di lignina. Più tardi, in molte radici, si aggiunge uno strato di suberina.',
      en: 'It is made mainly of lignin. Later, many roots add a layer of suberin as well.',
      es: 'Está hecha sobre todo de lignina. Más tarde, en muchas raíces se añade una capa de suberina.'
    },
    ws_holz: { de: 'Holzteil (Xylem)', fr: 'Bois (xylème)', it: 'Legno (xilema)', en: 'Xylem', es: 'Xilema' },
    ws_holz_s: {
      de: 'Gefässe aus toten, verstärkten Zellen. In ihnen steigt das Wasser mit den Mineralstoffen zum Spross hinauf.',
      fr: 'Des vaisseaux faits de cellules mortes et renforcées. L’eau et les minéraux y montent vers la tige.',
      it: 'Vasi fatti di cellule morte e rinforzate. Vi salgono acqua e minerali verso il fusto.',
      en: 'Vessels made of dead, reinforced cells. Water and minerals rise through them towards the shoot.',
      es: 'Vasos formados por células muertas y reforzadas. Por ellos suben el agua y los minerales hacia el tallo.'
    },
    ws_holz_m: {
      de: 'Erst oberhalb der Streckung sind die Gefässe fertig und hohl.',
      fr: 'Ce n’est qu’au-dessus de la zone d’élongation que les vaisseaux sont terminés et creux.',
      it: 'Solo al di sopra della zona di distensione i vasi sono completi e cavi.',
      en: 'Only above the elongation zone are the vessels finished and hollow.',
      es: 'Solo por encima de la zona de elongación los vasos están terminados y huecos.'
    },
    ws_sieb: { de: 'Siebteil (Phloem)', fr: 'Liber (phloème)', it: 'Libro (floema)', en: 'Phloem', es: 'Floema' },
    ws_sieb_s: {
      de: 'Lebende Siebröhren bringen Zucker aus den Blättern herab. Die wachsende Spitze lebt davon.',
      fr: 'Des tubes criblés vivants apportent le sucre des feuilles. La pointe en croissance s’en nourrit.',
      it: 'Tubi cribrosi vivi portano giù lo zucchero dalle foglie. La punta in crescita se ne nutre.',
      en: 'Living sieve tubes bring sugar down from the leaves. The growing tip lives on it.',
      es: 'Tubos cribosos vivos traen el azúcar de las hojas. La punta en crecimiento se alimenta de él.'
    },
    ws_korn: { de: 'Bodenkorn mit Wasserfilm', fr: 'Grain de sol et film d’eau', it: 'Granello con velo d’acqua', en: 'Soil grain with water film', es: 'Grano de suelo con agua' },
    ws_korn_s: {
      de: 'Bodenkörner halten einen dünnen Wasserfilm mit gelösten Mineralstoffen fest. Von dort nimmt die Wurzel ihr Wasser.',
      fr: 'Les grains du sol retiennent un mince film d’eau avec des minéraux dissous. La racine y puise son eau.',
      it: 'I granelli del suolo trattengono un sottile velo d’acqua con minerali disciolti. Da lì la radice prende l’acqua.',
      en: 'Soil grains hold a thin film of water with dissolved minerals. That is where the root gets its water.',
      es: 'Los granos del suelo retienen una fina película de agua con minerales disueltos. De ahí toma la raíz su agua.'
    },
    ws_korn_m: {
      de: 'Zwischen den Körnern liegt Luft. Auch die Wurzel braucht Sauerstoff aus diesen Poren.',
      fr: 'Entre les grains se trouve de l’air. La racine aussi a besoin de l’oxygène de ces pores.',
      it: 'Tra i granelli c’è aria. Anche la radice ha bisogno dell’ossigeno di questi pori.',
      en: 'There is air between the grains. The root too needs oxygen from these pores.',
      es: 'Entre los granos hay aire. La raíz también necesita el oxígeno de esos poros.'
    },
    ws_pilz: { de: 'Pilzfäden', fr: 'Filaments de champignon', it: 'Filamenti di fungo', en: 'Fungal threads', es: 'Filamentos de hongo' },
    ws_pilz_s: {
      de: 'Die meisten Landpflanzen leben mit Pilzen zusammen. Schau, wie eng sich Pilz und Wurzel verbinden.',
      fr: 'La plupart des plantes terrestres vivent avec des champignons. Regarde comme champignon et racine sont étroitement liés.',
      it: 'La maggior parte delle piante terrestri vive con i funghi. Guarda quanto sono uniti fungo e radice.',
      en: 'Most land plants live together with fungi. See how closely fungus and root are linked.',
      es: 'La mayoría de las plantas terrestres viven con hongos. Mira lo estrechamente que se unen hongo y raíz.'
    },
    ws_r_weg: { de: 'Wasser durch', fr: 'Eau par', it: 'Acqua per', en: 'Water via', es: 'Agua por' },
    ws_apo: { de: 'Wände', fr: 'Parois', it: 'Pareti', en: 'Walls', es: 'Paredes' },
    ws_sym: { de: 'Zellen', fr: 'Cellules', it: 'Cellule', en: 'Cells', es: 'Células' },
    ws_r_wachs: { de: 'Wachstum', fr: 'Croissance', it: 'Crescita', en: 'Growth', es: 'Crecimiento' },
    ws_sag_apo: {
      de: 'Durch die Zellwände (apoplastisch). An der Endodermis ist Schluss: Hier geht es durch eine Zelle.',
      fr: 'Par les parois (voie apoplasmique). À l’endoderme, c’est fermé : il faut traverser une cellule.',
      it: 'Lungo le pareti (via apoplastica). All’endoderma si ferma: bisogna attraversare una cellula.',
      en: 'Through the cell walls (apoplast). At the endodermis it ends: water must enter a cell.',
      es: 'Por las paredes (vía apoplástica). En la endodermis se corta: hay que pasar por una célula.'
    },
    ws_sag_sym: {
      de: 'Durch die Zellen (symplastisch): von Zelle zu Zelle durch feine Kanäle.',
      fr: 'Par les cellules (voie symplasmique) : de cellule en cellule par de fins canaux.',
      it: 'Attraverso le cellule (via simplastica): da una cellula all’altra per canali sottili.',
      en: 'Through the cells (symplast): from cell to cell via fine channels.',
      es: 'Por las células (vía simplástica): de célula a célula por canales finos.'
    },
    ws_sag_wachs: { de: 'Die Spitze schiebt sich vor.', fr: 'La pointe avance.', it: 'La punta avanza.', en: 'The tip pushes on.', es: 'La punta avanza.' },
    ws_q1: {
      de: 'Aufbau der Wurzel und Wasseraufnahme nach botanischen Lehrbüchern (Strasburger, Lehrbuch der Pflanzenwissenschaften; Taiz und Zeiger, Physiologie der Pflanzen).',
      fr: 'Structure de la racine et absorption de l’eau d’après les manuels de botanique (Strasburger ; Taiz et Zeiger, Plant Physiology).',
      it: 'Struttura della radice e assorbimento dell’acqua secondo i manuali di botanica (Strasburger; Taiz e Zeiger, Plant Physiology).',
      en: 'Root structure and water uptake following botany textbooks (Strasburger; Taiz and Zeiger, Plant Physiology).',
      es: 'Estructura de la raíz y absorción de agua según manuales de botánica (Strasburger; Taiz y Zeiger, Plant Physiology).'
    },
    ws_q2: {
      de: 'Das Modell ist vereinfacht: Formen, Farben, Zahl der Zellen und Grösse der Teilchen sind zur Verdeutlichung gewählt.',
      fr: 'Le modèle est simplifié : formes, couleurs, nombre de cellules et taille des particules sont choisis pour la clarté.',
      it: 'Il modello è semplificato: forme, colori, numero di cellule e dimensione delle particelle sono scelti per chiarezza.',
      en: 'The model is simplified: shapes, colours, number of cells and size of the particles are chosen for clarity.',
      es: 'El modelo está simplificado: formas, colores, número de células y tamaño de las partículas se han elegido para mayor claridad.'
    }
  });
})();
