/* GreenScan · Atelier · Szene „Blattgruenkoerper" (chloroplast)
 *
 * Ein Chloroplast, rund 5 µm lang, schraeg aufgeschnitten: Die Huelle bleibt als Schale stehen, der Inhalt ist ganz.
 * Man sieht die beiden Huellmembranen an der Schnittflaeche, das Stroma, die Thylakoide als Stapel (Grana) mit den
 * Stromathylakoiden dazwischen, ein Staerkekorn, die ringfoermige DNA, Ribosomen und Fetttroepfchen (Plastoglobuli).
 * In einer Lichtung im Stroma laeuft der Calvin-Zyklus als ruhiger Kreis.
 *
 * Aufbau wie in s-blatt-innen.js: Masse zuerst, Abschnitte, Bewegung nur in bild(), Ziele in EINER Funktion (lage).
 *
 * Fachlich (Lehrbuch): Lichtreaktion in den Thylakoiden (Wasser → Sauerstoff, dazu ATP und NADPH); im Stroma baut der
 * Calvin-Zyklus aus CO₂ Zucker: (1) Rubisco bindet CO₂ an einen Zucker mit fuenf C-Atomen, (2) mit ATP und NADPH entsteht
 * daraus Zucker mit drei C-Atomen, (3) der groessere Teil baut mit ATP den Zucker mit fuenf C-Atomen neu auf. Am Tag
 * wird Zucker als Staerke im Chloroplasten gelagert, nachts abgebaut und ausgefuehrt.
 *
 * Vereinfacht (steht in `ch_mehr`): Thylakoide und Huellmembranen dicker, der Spalt zwischen den Huellmembranen weiter,
 * weniger Stapel als in Wirklichkeit, Teilchen viel zu gross; der Calvin-Zyklus ist kein fester Ort, seine Enzyme sind
 * im ganzen Stroma geloest.
 */
(function () {
  'use strict';
  var A = window.GSAtelier;
  if (!A) return;

  A.szene({
    id: 'chloroplast', reihe: 'pflanze', breite: 6e-6, eltern: 'zelle', flaechen: ['glatt'],
    titel: 'ch_titel', satz: 'ch_satz', mehr: 'ch_mehr', quellen: ['ch_q1', 'ch_q2'],

    baue: function (w) {
      var T = w.THREE, H = w.H, q = w.q, rnd = w.rnd, i, j, k;
      var g = new T.Group(); w.gruppe.add(g);                  // der Chloroplast liegt leicht schraeg im Bild
      g.rotation.set(0.0, -0.08, 0.86);

      /* ---------- 1 · Masse (1 Einheit ≈ 1,1 µm) ---------- */
      var M = {
        a: 2.5, b: 1.06, c: 1.56,                               // Halbachsen der aeusseren Huellmembran
        aussen: 0.034, spalt: 0.05, innen: 0.034,              // Dicke aeussere Membran · Zwischenraum · innere Membran
        ny: 0.79, nz: 0.613, c0: 0.1,                           // Schnittebene: ny·y + nz·z = c0; alles darueber fehlt
        rasta: 0.68, scheibe: 0.25, dick: 0.044, stufe: [0.074, 0.066, 0.06][q.stufe],
        calvin: { x: -1.08, z: 0.52, r: 0.36 }, staerke: { x: 1.05, z: 0.28 }, staerke2: { x: -0.2, z: -0.72 }, dna: { x: 0.12, z: 0.82 }
      };
      var Ei = { a: M.a - 0.22, b: M.b - 0.17, c: M.c - 0.22 };   // in diesem Raum liegen die Thylakoide
      function V(x, y, z) { return new T.Vector3(x, y, z); }
      function ebeneY(z) { return (M.c0 - M.nz * z) / M.ny; }   // Hoehe der Schnittebene ueber einem Punkt
      function ueber(x, y, z) { return M.ny * y + M.nz * z - M.c0; }   // > 0: jenseits der Schnittebene
      function hoch(x, z) { var s = 1 - (x * x) / (Ei.a * Ei.a) - (z * z) / (Ei.c * Ei.c); return s > 0 ? Ei.b * Math.sqrt(s) : 0; }

      /* ---------- 2 · Die Huelle: zwei Membranen, an der Schnittflaeche als Ringe zu sehen ---------- */
      /** Punkt auf dem Schnittrand eines Ellipsoids (Halbachsen a, b, c) zum Winkel phi in der Ebene. */
      function randPunkt(a, b, c, phi, ziel) {
        var ox = 0, oy = M.c0 * M.ny, oz = M.c0 * M.nz, dx = Math.cos(phi), dy = -M.nz * Math.sin(phi), dz = M.ny * Math.sin(phi);
        var qa = dx * dx / (a * a) + dy * dy / (b * b) + dz * dz / (c * c), qb = 2 * (ox * dx / (a * a) + oy * dy / (b * b) + oz * dz / (c * c)), qc = oy * oy / (b * b) + oz * oz / (c * c) - 1;
        var r = (-qb + Math.sqrt(Math.max(0, qb * qb - 4 * qa * qc))) / (2 * qa);
        return ziel.set(ox + dx * r, oy + dy * r, oz + dz * r);
      }
      /** Schale eines Ellipsoids, an der Ebene sauber abgeschnitten (die Randecken liegen genau auf dem Schnittrand). */
      function schale(a, b, c, segB, segH) {
        var geo = new T.SphereGeometry(1, segB, segH), p = geo.attributes.position, nn = geo.attributes.normal, idx = geo.index.array, weg = new Uint8Array(p.count), neu = [], v = new T.Vector3(), n, x, y, z, l;
        for (n = 0; n < p.count; n++) { x = p.getX(n) * a; y = p.getY(n) * b; z = p.getZ(n) * c; p.setXYZ(n, x, y, z); weg[n] = ueber(x, y, z) > 0 ? 1 : 0; }
        for (n = 0; n < idx.length; n += 3) if (!(weg[idx[n]] && weg[idx[n + 1]] && weg[idx[n + 2]])) neu.push(idx[n], idx[n + 1], idx[n + 2]);
        for (n = 0; n < p.count; n++) {
          x = p.getX(n); y = p.getY(n); z = p.getZ(n);
          if (weg[n]) { randPunkt(a, b, c, Math.atan2(-M.nz * (y - M.c0 * M.ny) + M.ny * (z - M.c0 * M.nz), x), v); x = v.x; y = v.y; z = v.z; p.setXYZ(n, x, y, z); }
          l = Math.sqrt(x * x / (a * a * a * a) + y * y / (b * b * b * b) + z * z / (c * c * c * c)) || 1;
          nn.setXYZ(n, x / (a * a) / l, y / (b * b) / l, z / (c * c) / l);
        }
        geo.setIndex(neu);
        return geo;
      }
      /** Band in der Schnittebene zwischen zwei Ellipsoiden (innen 0 = volle Scheibe); `hub` hebt es ein Haar ueber die Ebene. */
      function schnittband(aussenAb, innenAb, farbe, hub) {
        var N = q.seg(96), pos = [], idx = [], va = new T.Vector3(), vi = new T.Vector3(), n, phi;
        for (n = 0; n <= N; n++) {
          phi = n / N * Math.PI * 2;
          randPunkt(M.a - aussenAb, M.b - aussenAb, M.c - aussenAb, phi, va);
          if (innenAb === null) vi.set(0, M.c0 * M.ny, M.c0 * M.nz); else randPunkt(M.a - innenAb, M.b - innenAb, M.c - innenAb, phi, vi);
          pos.push(va.x, va.y + hub * M.ny, va.z + hub * M.nz, vi.x, vi.y + hub * M.ny, vi.z + hub * M.nz);
          if (n < N) idx.push(n * 2, n * 2 + 2, n * 2 + 1, n * 2 + 1, n * 2 + 2, n * 2 + 3);
        }
        var geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
        var nor = new Float32Array(pos.length); for (n = 0; n < nor.length; n += 3) { nor[n + 1] = M.ny; nor[n + 2] = M.nz; }
        geo.setAttribute('normal', new T.BufferAttribute(nor, 3)); geo.setIndex(idx);
        if (farbe) H.faerbe(geo, farbe);
        return geo;
      }
      var sb = q.seg(56), sh = q.seg(36), d1 = M.aussen, d2 = M.aussen + M.spalt, d3 = d2 + M.innen;
      var matAussen = H.haut({ art: 'glatt', farbe: '#3f7a2c', rau: 0.42, relief: 0.004, glanz: 0.6 });
      var aussen = new T.Mesh(schale(M.a, M.b, M.c, sb, sh), matAussen); g.add(aussen);
      var matInnen = H.haut({ art: 'glatt', farbe: '#3a6424', rau: 0.75, relief: 0.004, doppelt: true, glanz: 0.15, leuchten: '#1c3a10', leuchtkraft: 0.2 });
      var innen = new T.Mesh(schale(M.a - d3, M.b - d3, M.c - d3, sb, sh), matInnen); g.add(innen);
      /* Schnittflaeche: aeussere Membran · heller Zwischenraum · innere Membran (jede mit eigenem Material, damit sie einzeln aufleuchten kann) */
      var matRandA = H.haut({ art: null, farbe: '#2c5e20', rau: 0.5 }), matRandS = H.haut({ art: null, farbe: '#d6e2a4', rau: 0.7 }), matRandI = H.haut({ art: null, farbe: '#4a7e28', rau: 0.5 });
      var randA = new T.Mesh(schnittband(0, d1, null, 0), matRandA), randS = new T.Mesh(schnittband(d1, d2, null, 0), matRandS), randI = new T.Mesh(schnittband(d2, d3, null, 0), matRandI);
      g.add(randA); g.add(randS); g.add(randI);
      /* Stroma: ein zarter Spiegel in der Schnittebene — darunter liegt alles wie in klarem Gel */
      var matStroma = H.glas({ farbe: '#dcecA0', durchsicht: 0.965, rand: 0.1, rau: 0.2, doppelt: true, glanz: 0.5 });
      var stroma = new T.Mesh(schnittband(d3, null, null, -0.004), matStroma); stroma.renderOrder = 4; void stroma;                    // der Spiegel bleibt weg: die Stapel ragen frei aus der Schale

      /* ---------- 3 · Thylakoide: Stapel (Grana) als gestapelte Scheiben, EIN InstancedMesh ---------- */
      var lichtung = [[M.calvin.x, M.calvin.z, 0.56], [M.staerke.x, M.staerke.z, 0.5], [M.staerke2.x, M.staerke2.z, 0.36], [M.dna.x, M.dna.z, 0.3]];
      function inLichtung(x, z) { for (var n = 0; n < lichtung.length; n++) { var dx = x - lichtung[n][0], dz = z - lichtung[n][1]; if (dx * dx + dz * dz < lichtung[n][2] * lichtung[n][2]) return true; } return false; }
      var saeulen = [], stapel = [], gz = H.zufall(7), reihe = 0, x, z;
      for (z = -Ei.c; z < Ei.c; z += M.rasta * 0.866, reihe++) for (x = -Ei.a + (reihe % 2) * M.rasta * 0.5; x < Ei.a; x += M.rasta) {
        var sx = x + (gz() - 0.5) * 0.14, sz = z + (gz() - 0.5) * 0.14, h = hoch(sx, sz) - 0.06, r = M.scheibe * (0.86 + gz() * 0.3);
        if (h < 0.1 || inLichtung(sx, sz) || hoch(sx + (sx > 0 ? r : -r), sz + (sz > 0 ? r : -r)) < 0.08) { gz(); gz(); continue; }
        var grenze = 9 + gz(), sl = { x: sx, z: sz, r: r, teile: [] };
        var bereiche = h > 0.44 ? [[-h, -0.05 - gz() * 0.08], [0.05 + gz() * 0.08, h]] : [[-h * (0.6 + gz() * 0.4), h * (0.6 + gz() * 0.4)]];
        for (j = 0; j < bereiche.length; j++) {
          var unten = bereiche[j][0] + gz() * 0.06, oben = Math.min(bereiche[j][1] - gz() * 0.06, grenze);
          if (oben - unten < M.stufe * 2.5) continue;
          var st = { x: sx, z: sz, r: r, unten: unten, oben: oben, n: Math.floor((oben - unten) / M.stufe) };
          stapel.push(st); sl.teile.push(st);
        }
        if (sl.teile.length) saeulen.push(sl);
      }
      var scheibenN = 0; for (i = 0; i < stapel.length; i++) scheibenN += stapel[i].n;
      var t2 = M.dick / 2, profil = q.stufe === 0 ? [[0.001, t2], [0.9, t2], [1, 0], [0.9, -t2]] : [[0.001, t2], [0.88, t2], [1, 0], [0.88, -t2], [0.001, -t2]];
      var scheibeGeo = H.drehform(profil, { seg: [7, 10, 14][q.stufe], glatt: 0 });
      H.faerbe(scheibeGeo, function (px, py, pz, f) { var rr = Math.sqrt(px * px + pz * pz), s = py > 0 ? 0.86 - 0.16 * rr * rr : 0.6; if (rr > 0.95) s = 0.5; f.setRGB(s * 0.96, s, s * 0.9); });   // Rand dunkler: so liest man die einzelnen Scheiben
      var matGrana = H.haut({ art: null, farbe: '#2a8a1c', rau: 0.6, ecken: true, glanz: 0.25, leuchten: '#0f5a08', leuchtkraft: 0.2 });
      var grana = new T.InstancedMesh(scheibeGeo, matGrana, scheibenN), dummy = new T.Object3D(), fc = new T.Color(), gi = 0;
      for (i = 0; i < stapel.length; i++) {
        var sp = stapel[i], ton = 0.82 + gz() * 0.3;
        for (j = 0; j < sp.n; j++, gi++) {
          dummy.position.set(sp.x + (gz() - 0.5) * 0.016, sp.unten + (j + 0.5) * M.stufe, sp.z + (gz() - 0.5) * 0.016);
          var rr2 = sp.r * (0.94 + gz() * 0.1); dummy.scale.set(rr2, 1, rr2); dummy.rotation.set((gz() - 0.5) * 0.03, gz() * 6.28, (gz() - 0.5) * 0.03); dummy.updateMatrix(); grana.setMatrixAt(gi, dummy.matrix);
          var f2 = ton * (0.92 + gz() * 0.14); fc.setRGB(f2 * 0.95, f2, f2 * 0.88); grana.setColorAt(gi, fc);
        }
      }
      grana.frustumCulled = false; g.add(grana);

      /* Stromathylakoide: flache Baender, die die Stapel in verschiedenen Hoehen verbinden */
      var baender = [], bz = H.zufall(13);
      for (i = 0; i < stapel.length; i++) for (j = i + 1; j < stapel.length; j++) {
        var s1 = stapel[i], s2 = stapel[j], dx = s2.x - s1.x, dz = s2.z - s1.z, dist = Math.sqrt(dx * dx + dz * dz);
        if (dist < 0.2 || dist > M.rasta * 1.32) continue;
        var lo = Math.max(s1.unten, s2.unten) + 0.03, hi = Math.min(s1.oben, s2.oben) - 0.03, anz = hi - lo > 0.3 ? 3 : (hi - lo > 0.08 ? 2 : (hi > lo ? 1 : 0));
        for (k = 0; k < anz; k++) {
          var by = lo + (hi - lo) * (anz === 1 ? 0.5 : (k + 0.2 + bz() * 0.6) / anz), ux = dx / dist, uz = dz / dist, breit = 0.05 + bz() * 0.05;
          var bg = H.rohr(H.bahn([[s1.x + ux * s1.r * 0.7, by, s1.z + uz * s1.r * 0.7], [(s1.x + s2.x) / 2, by + (bz() - 0.5) * 0.03, (s1.z + s2.z) / 2], [s2.x - ux * s2.r * 0.7, by, s2.z - uz * s2.r * 0.7]]), breit, { lang: 3, rund: q.stufe === 0 ? 4 : 6, kappen: false });
          var bp = bg.attributes.position, bn = bg.attributes.normal, m;
          for (m = 0; m < bp.count; m++) { bp.setY(m, by + (bp.getY(m) - by) * 0.22); bn.setXYZ(m, bn.getX(m) * 0.3, bn.getY(m) > 0 ? 1 : -1, bn.getZ(m) * 0.3); }   // flach druecken
          baender.push(bg);
        }
      }
      var matBand = H.haut({ art: null, farbe: '#3f8a2a', rau: 0.6, glanz: 0.2, leuchten: '#145a0a', leuchtkraft: 0.2 });
      var lamellen = new T.Mesh(H.zusammen(baender), matBand); lamellen.geometry.computeVertexNormals(); g.add(lamellen);

      /* ---------- 4 · Staerke, DNA, Ribosomen, Fetttroepfchen ---------- */
      function kornGeo(samen) { var geo = new T.SphereGeometry(1, q.seg(20), q.seg(14)); H.verforme(geo, 0.07, 1.6, samen); return geo; }
      var matKorn = H.haut({ art: null, farbe: '#fbf6e6', rau: 0.3, glanz: 0.9, leuchten: '#8a7a5a', leuchtkraft: 0.35 });       // die Ringe erinnern an die Schichten, in denen Staerke waechst
      var kornOrt = V(M.staerke.x, ebeneY(M.staerke.z) - 0.1, M.staerke.z), korn2Ort = V(M.staerke2.x, 0.0, M.staerke2.z);
      var korn = new T.Mesh(kornGeo(3), matKorn); korn.position.copy(kornOrt); korn.rotation.set(0.2, 0.4, 0.3); g.add(korn);
      var korn2 = new T.Mesh(kornGeo(5), matKorn); korn2.position.copy(korn2Ort); korn2.rotation.set(0.1, 1.2, -0.2); g.add(korn2);
      /* DNA: ein geschlossener Ring, eng geknaeuelt */
      var dnaOrt = V(M.dna.x, ebeneY(M.dna.z) + 0.02, M.dna.z), dnaP = [], dz2 = H.zufall(29);
      for (i = 0; i < 26; i++) { var da = i / 26 * Math.PI * 2, dr = 0.13 + 0.07 * Math.sin(da * 5 + 1) + dz2() * 0.03; dnaP.push([dnaOrt.x + Math.cos(da) * dr * 1.25, dnaOrt.y + Math.sin(da * 3 + 0.5) * 0.045 + 0.02, dnaOrt.z + Math.sin(da) * dr]); }
      var matDna = H.haut({ art: null, farbe: '#e58ac8', rau: 0.4, leuchten: '#a8388a', leuchtkraft: 0.4 });
      var dna = new T.Mesh(H.rohr(H.bahn(dnaP, { zu: true }), 0.014, { lang: q.seg(150), rund: 5 }), matDna); g.add(dna);
      /* Ribosomen: sehr klein und sehr viele; hier rund 200 nahe der Schnittflaeche */
      var matRibo = H.haut({ art: null, farbe: '#8a5226', rau: 0.7 }), rz = H.zufall(41);
      var ribosomen = H.zellen({
        form: new T.IcosahedronGeometry(0.5, 0), n: [160, 300, 520][q.stufe], material: matRibo,
        setze: function (n, o) {
          var x2 = (rz() * 2 - 1) * Ei.a, z2 = (rz() * 2 - 1) * Ei.c, y2 = ebeneY(z2) - rz() * 0.16 - 0.01;
          if (Math.abs(y2) > hoch(x2, z2) - 0.03) return false;
          for (var n2 = 0; n2 < stapel.length; n2++) { var dx2 = x2 - stapel[n2].x, dz3 = z2 - stapel[n2].z; if (dx2 * dx2 + dz3 * dz3 < Math.pow(stapel[n2].r + 0.03, 2) && y2 < stapel[n2].oben + 0.03) return false; }
          if (Math.pow(x2 - kornOrt.x, 2) + Math.pow(z2 - kornOrt.z, 2) < 0.2) return false;
          o.position.set(x2, y2, z2); o.scale.setScalar(0.026 + rz() * 0.008); o.rotation.set(rz() * 6, rz() * 6, 0);
        }
      });
      g.add(ribosomen);
      /* Fetttroepfchen (Plastoglobuli): sitzen an den Thylakoiden */
      var matTropfen = H.haut({ art: null, farbe: '#d9a514', rau: 0.3, glanz: 0.7, leuchten: '#7a5600', leuchtkraft: 0.25 }), tz = H.zufall(53), tn = 0;
      var tropfen = H.zellen({
        form: new T.SphereGeometry(0.5, q.seg(10), q.seg(7)), n: 60, material: matTropfen,
        setze: function (n, o) {
          if (tn >= 18) return false;
          var s3 = stapel[Math.floor(tz() * stapel.length)], a3 = tz() * 6.28, gr = 0.07 + tz() * 0.06, y3 = s3.oben - tz() * 0.1;
          var x3 = s3.x + Math.cos(a3) * (s3.r + gr * 0.4), z3 = s3.z + Math.sin(a3) * (s3.r + gr * 0.4);
          if (ueber(0, y3, z3) < -0.14 || ueber(0, y3, z3) > 0.1 || z3 < -0.4 || Math.abs(y3) > hoch(x3, z3) - 0.05) return false;
          o.position.set(x3, y3, z3); o.scale.setScalar(gr); tn++;
        }
      });
      g.add(tropfen);

      /* ---------- 5 · Calvin-Zyklus: ein Kreis in der Lichtung, flach auf der Schnittebene ---------- */
      var C = M.calvin, cm = V(C.x, ebeneY(C.z) + 0.07, C.z), e1 = V(1, 0, 0), e2 = V(0, -M.nz, M.ny);
      function aufKreis(winkel, radius, hub) { return V(cm.x + Math.cos(winkel) * radius, cm.y + e2.y * Math.sin(winkel) * radius + (hub || 0) * M.ny, cm.z + e2.z * Math.sin(winkel) * radius + (hub || 0) * M.nz); }
      void e1;
      var kreisP = []; for (i = 0; i < 24; i++) kreisP.push(aufKreis(-i / 24 * Math.PI * 2 + Math.PI / 2, C.r));   // im Uhrzeigersinn, Beginn oben (dort bindet Rubisco das CO₂)
      var kreis = H.bahn(kreisP, { zu: true });
      var matKreis = H.haut({ art: null, farbe: '#e8a85a', rau: 0.5, leuchten: '#c9802a', leuchtkraft: 0.45 });
      var ringGeo = H.rohr(kreis, 0.022, { lang: q.seg(72), rund: 6 });
      var calvinRing = new T.Mesh(ringGeo, matKreis); calvinRing.renderOrder = 5; g.add(calvinRing);
      /* Rubisco: das Enzym, das CO₂ bindet — ein gedrungener Koerper oben auf dem Kreis */
      var rubiscoOrt = aufKreis(Math.PI / 2, C.r, 0.02), rubTeile = [];
      for (i = 0; i < 8; i++) { var ra = i / 8 * Math.PI * 2, rg = new T.SphereGeometry(0.062, q.seg(8), q.seg(6)); H.verforme(rg, 0.012, 9, i + 2); rubTeile.push(H.lege(rg, Math.cos(ra) * 0.062, (i % 2 ? 0.036 : -0.036), Math.sin(ra) * 0.062)); }
      var matRubisco = H.haut({ art: null, farbe: '#7fb8d8', rau: 0.6, leuchten: '#2a5a7a', leuchtkraft: 0.3 });
      var rubisco = new T.Mesh(H.zusammen(rubTeile), matRubisco); rubisco.position.copy(rubiscoOrt); rubisco.rotation.x = Math.atan2(M.nz, M.ny); g.add(rubisco);
      /* Die Zwischenstufen des Kreislaufs: kleine Ketten aus C-Atomen, die den Kreis entlangwandern */
      var KN = [6, 9, 12][q.stufe], perle = [];
      for (i = 0; i < 3; i++) { var pg = q.stufe === 0 ? new T.IcosahedronGeometry(0.5, 0) : new T.SphereGeometry(0.5, 6, 4); H.faerbe(pg, i === 1 ? '#ffffff' : '#d9d9d9'); perle.push(H.lege(pg, (i - 1) * 0.8, i === 1 ? 0.18 : 0, 0)); }
      var matKette = H.stoff('zucker', { ecken: true }); matKette.emissiveIntensity = 0.32;
      var ketten = new T.InstancedMesh(H.zusammen(perle), matKette, KN); ketten.frustumCulled = false; ketten.renderOrder = 6; ketten.instanceMatrix.setUsage(T.DynamicDrawUsage); g.add(ketten);
      var kreisTab = new Float32Array(97 * 3), kv = new T.Vector3();
      for (i = 0; i <= 96; i++) { kreis.getPointAt(i / 96, kv); kreisTab[i * 3] = kv.x; kreisTab[i * 3 + 1] = kv.y; kreisTab[i * 3 + 2] = kv.z; }
      var glutK = H.schein({ farbe: '#ffd27a', groesse: 0.55, kraft: 0 }); glutK.renderOrder = 7; g.add(glutK);

      /* ---------- 6 · Stroeme ---------- */
      /* Stapel, die frei an der Schnittflaeche stehen (Ziele fuer Licht, Quellen fuer ATP, NADPH und Sauerstoff) */
      var vorn = stapel.filter(function (s) { return ueber(0, s.oben, s.z) > -0.12 && s.z > -0.75; });
      function spitze(s) { return V(s.x, s.oben + 0.03, s.z); }
      function naechste(ort, n) { return vorn.slice().sort(function (p, q2) { return (Math.pow(p.x - ort.x, 2) + Math.pow(p.z - ort.z, 2)) - (Math.pow(q2.x - ort.x, 2) + Math.pow(q2.z - ort.z, 2)); }).slice(0, n); }
      var lichtWege = [], lw = H.zufall(61), lr = V(-0.32, 1, 0.42).normalize().applyQuaternion(g.quaternion.clone().invert());   // das Licht kommt im Bild von oben
      for (i = 0; i < 16; i++) { var ls = vorn[Math.floor(lw() * vorn.length)], lt = spitze(ls); lichtWege.push(new T.LineCurve3(V(lt.x + lr.x * 3.6 + lw() * 0.2, lt.y + lr.y * 3.6, lt.z + lr.z * 3.6), lt)); }
      var gr = 0.062;
      var sLicht = H.strom({ stoff: 'licht', bahn: lichtWege, n: 24, tempo: 2.2, streuung: 0.02, groesse: 0.34, ende: 0.1, samen: 3 });
      /* CO₂ von aussen durch die Huelle zum Rubisco; Wasser zu den Thylakoiden; Sauerstoff hinaus */
      var st1 = aufKreis(Math.PI / 2, C.r, 0.1), st2 = aufKreis(-Math.PI / 6, C.r, 0.06), st3 = aufKreis(-Math.PI * 5 / 6, C.r, 0.06);
      var sCO2 = H.strom({ stoff: 'co2', bahn: [H.bahn([[-3.4, 0.5, 1.5], [-2.5, 0.1, 1.2], [-1.7, st1.y + 0.1, 0.8], st1]), H.bahn([[-2.2, 1.9, 2.0], [-1.7, 0.9, 1.4], [-1.2, st1.y + 0.3, 0.7], st1])], n: 14, tempo: 0.34, streuung: 0.04, zittern: 0.03, groesse: gr * 0.9, samen: 7, ende: 0.12 });
      var o2Q = naechste(V(0.2, 0, 0.3), 3), o2Wege = [], wasserWege = [];
      for (i = 0; i < o2Q.length; i++) { var os = spitze(o2Q[i]); o2Wege.push(H.bahn([os, V(os.x + 0.2, os.y + 0.6, os.z + 0.5), V(os.x + 0.7 + i * 0.5, os.y + 1.5, os.z + 1.2), V(os.x + 1.4 + i * 0.6, os.y + 2.6, os.z + 1.9)])); }
      var sO2 = H.strom({ stoff: 'o2', bahn: o2Wege, n: 16, tempo: 0.32, streuung: 0.05, zittern: 0.035, groesse: gr * 1.05, samen: 11, ende: 0.12 });
      var wQ = naechste(V(1.9, 0, 0.2), 2);
      for (i = 0; i < wQ.length; i++) { var ws = spitze(wQ[i]); wasserWege.push(H.bahn([V(3.3 + i * 0.3, 0.9, 1.6), V(2.7, 0.3, 1.1), V(ws.x + 0.4, ws.y + 0.25, ws.z + 0.3), ws])); }
      var sWasser = H.strom({ stoff: 'wasser', bahn: wasserWege, n: 10, tempo: 0.3, streuung: 0.04, zittern: 0.025, groesse: gr * 0.8, samen: 13, ende: 0.12 });
      /* ATP und NADPH: aus den Thylakoiden zum Kreislauf */
      var eQ = naechste(cm, 4), atpWege = [], nadphWege = [];
      for (i = 0; i < eQ.length; i++) {
        var es = spitze(eQ[i]), zielA = i % 2 ? st3 : st2;
        atpWege.push(H.bahn([es, V((es.x + zielA.x) / 2, Math.max(es.y, zielA.y) + 0.22, (es.z + zielA.z) / 2 + 0.08), zielA]));
        nadphWege.push(H.bahn([V(es.x + 0.05, es.y, es.z + 0.05), V((es.x + st2.x) / 2 + 0.06, Math.max(es.y, st2.y) + 0.3, (es.z + st2.z) / 2 + 0.12), st2]));
      }
      var sAtp = H.strom({ stoff: 'atp', bahn: atpWege, n: 12, tempo: 0.26, streuung: 0.025, groesse: gr * 0.95, samen: 17, ende: 0.14 });
      var sNadph = H.strom({ stoff: 'nadph', bahn: nadphWege, n: 9, tempo: 0.24, streuung: 0.025, groesse: gr, samen: 19, ende: 0.14 });
      /* Zucker: vom Kreislauf ins Staerkekorn (Tag) und durch die Huelle hinaus; nachts aus dem Staerkekorn hinaus */
      var ab = aufKreis(-Math.PI / 2, C.r, 0.08), kornRand = V(kornOrt.x - 0.3, kornOrt.y + 0.2, kornOrt.z + 0.1), hinaus = V(1.2, -0.75, 2.3);
      var sZuckerKorn = H.strom({ stoff: 'zucker', bahn: H.bahn([ab, V(-0.5, ab.y + 0.16, ab.z + 0.2), V(0.2, kornRand.y + 0.24, kornRand.z + 0.25), kornRand]), n: 9, tempo: 0.26, streuung: 0.02, groesse: gr * 1.15, samen: 23, ende: 0.12 });
      var sZuckerAus = H.strom({ stoff: 'zucker', bahn: H.bahn([ab, V(ab.x - 0.1, ab.y - 0.1, ab.z + 0.5), V(-1.3, -0.9, 1.9), V(-1.6, -1.4, 2.6)]), n: 6, tempo: 0.24, streuung: 0.025, groesse: gr * 1.15, samen: 29, ende: 0.14 });
      var sZuckerNacht = H.strom({ stoff: 'zucker', bahn: [H.bahn([V(kornOrt.x + 0.1, kornOrt.y + 0.1, kornOrt.z + 0.3), V(1.2, -0.3, 1.1), V(1.3, -0.7, 1.8), hinaus]), H.bahn([V(kornOrt.x + 0.3, kornOrt.y + 0.15, kornOrt.z + 0.15), V(1.8, 0.0, 1.0), V(2.3, -0.3, 1.7), V(2.7, -0.6, 2.4)])], n: 10, tempo: 0.22, streuung: 0.03, groesse: gr * 1.15, samen: 31, ende: 0.14, staerke: 0 });
      var stroeme = [sLicht, sCO2, sO2, sWasser, sAtp, sNadph, sZuckerKorn, sZuckerAus, sZuckerNacht];
      for (i = 0; i < stroeme.length; i++) g.add(stroeme[i].objekt);

      /* ---------- 7 · Zustand ---------- */
      var Zs = { tag: 1, tagZiel: 1, korn: 0.74, lauf: 0, folge: null };
      var KORN = [0.46, 0.3, 0.38], KORN2 = [0.26, 0.17, 0.2];
      /** Die EINE Stelle, an der die Tageszeit wirkt. */
      function lage(melden) {
        var nacht = w.regler.zeit === 'nacht';
        Zs.tagZiel = nacht ? 0 : 1;
        sLicht.staerke = nacht ? 0 : 1; sCO2.staerke = nacht ? 0 : 1; sO2.staerke = nacht ? 0 : 1; sWasser.staerke = nacht ? 0 : 1;
        sAtp.staerke = nacht ? 0 : 1; sNadph.staerke = nacht ? 0 : 1; sZuckerKorn.staerke = nacht ? 0 : 1; sZuckerAus.staerke = nacht ? 0 : 0.8; sZuckerNacht.staerke = nacht ? 1 : 0;
        w.stimmung(nacht ? { hell: 0.32, ton: '#86a4e6' } : { hell: 1 });
        if (melden) w.sag(nacht ? 'ch_sag_nacht' : 'ch_sag_tag');
      }

      /* ---------- 8 · Rueckgabe ---------- */
      g.updateMatrixWorld(true);
      function anker(v) { var o = new T.Object3D(); o.position.copy(v); g.add(o); return o; }
      var nW = V(0, M.ny, M.nz).applyQuaternion(g.quaternion), nWinkel = Math.atan2(nW.x, nW.z) * 57.3, nHoehe = Math.asin(nW.y) * 57.3;   // Blick senkrecht auf die Schnittflaeche
      function blick(v, abstand, winkel, hoehe) { var p = v.clone().applyMatrix4(g.matrixWorld); return { auf: [p.x, p.y, p.z], abstand: abstand, winkel: winkel, hoehe: hoehe }; }
      var rv = new T.Vector3(), vornStapel = naechste(V(0.25, 0, 0.35), 1)[0], bandOrt = V(0, 0, 0);
      (function () { var a2 = naechste(V(0.1, 0, 0.1), 2); bandOrt.set((a2[0].x + a2[1].x) / 2, Math.min(a2[0].oben, a2[1].oben) - 0.05, (a2[0].z + a2[1].z) / 2); })();
      var randOrtA = randPunkt(M.a - d1 / 2, M.b - d1 / 2, M.c - d1 / 2, Math.PI * 1.62, rv).clone(), randOrtI = randPunkt(M.a - d2 - M.innen / 2, M.b - d2 - M.innen / 2, M.c - d2 - M.innen / 2, Math.PI * 1.38, rv).clone();
      var riboOrt = V(0.75, ebeneY(1.0) - 0.02, 1.0), tropfOrt = V(0, 0, 0), dm = new T.Matrix4();
      if (tropfen.count) { tropfen.getMatrixAt(0, dm); tropfOrt.setFromMatrixPosition(dm); for (i = 1; i < tropfen.count; i++) { tropfen.getMatrixAt(i, dm); rv.setFromMatrixPosition(dm); if (rv.z > tropfOrt.z) tropfOrt.copy(rv); } }

      return {
        kamera: { auf: [0, -0.12, 0.1], abstand: 6.2, winkel: 0, hoehe: 24, min: 1.6, max: 14, hoeheMin: -20, hoeheMax: 80, schwenk: 2.6, nebel: [0.7, 2.2] },
        stoffe: ['licht', 'wasser', 'co2', 'o2', 'atp', 'nadph', 'zucker'],
        teile: [
          { id: 'granum', titel: 'ch_granum', satz: 'ch_granum_s', mehr: 'ch_granum_m', ort: anker(spitze(vornStapel)), rang: 1, tiefer: 'thylakoid', hell: [grana], blick: blick(V(vornStapel.x, vornStapel.oben - 0.12, vornStapel.z), 2.3, 8, 24) },
          { id: 'calvin', titel: 'ch_calvin', satz: 'ch_calvin_s', mehr: 'ch_calvin_m', ort: anker(aufKreis(Math.PI * 1.25, C.r * 0.2, 0.04)), rang: 1, hell: [calvinRing], blick: blick(cm, 2.5, -6, 44) },
          { id: 'staerke', titel: 'ch_staerke', satz: 'ch_staerke_s', mehr: 'ch_staerke_m', ort: anker(V(kornOrt.x, kornOrt.y + 0.22, kornOrt.z + 0.12)), rang: 1, hell: [korn, korn2], blick: blick(kornOrt, 2.8, 14, 36) },
          { id: 'stroma', titel: 'ch_stroma', satz: 'ch_stroma_s', mehr: 'ch_stroma_m', ort: anker(V(1.75, ebeneY(0.75) + 0.02, 0.75)), rang: 1, blick: blick(V(0.9, ebeneY(0.5), 0.5), 4.6, 10, 40) },
          { id: 'aussen', titel: 'ch_aussen', satz: 'ch_aussen_s', mehr: 'ch_aussen_m', ort: anker(randOrtA), rang: 2, hell: [randA, aussen], blick: blick(randOrtA, 1.5, nWinkel * 0.8, nHoehe * 0.8) },
          { id: 'innen', titel: 'ch_innen', satz: 'ch_innen_s', mehr: 'ch_innen_m', ort: anker(randOrtI), rang: 2, hell: [randI], blick: blick(randOrtI, 1.5, nWinkel * 0.8, nHoehe * 0.8) },
          { id: 'lamelle', titel: 'ch_lamelle', satz: 'ch_lamelle_s', ort: anker(bandOrt), rang: 2, hell: [lamellen], blick: blick(bandOrt, 2.2, -6, 26) },
          { id: 'rubisco', titel: 'ch_rubisco', satz: 'ch_rubisco_s', mehr: 'ch_rubisco_m', ort: anker(rubiscoOrt), rang: 3, hell: [rubisco], blick: blick(rubiscoOrt, 1.7, -4, 42) },
          { id: 'dna', titel: 'ch_dna', satz: 'ch_dna_s', mehr: 'ch_dna_m', ort: anker(dnaOrt), rang: 2, hell: [dna], blick: blick(dnaOrt, 1.9, 4, 46) },
          { id: 'ribosomen', titel: 'ch_ribo', satz: 'ch_ribo_s', ort: anker(riboOrt), rang: 3, hell: [ribosomen], blick: blick(riboOrt, 1.8, 8, 44) },
          { id: 'tropfen', titel: 'ch_tropfen', satz: 'ch_tropfen_s', ort: anker(tropfOrt), rang: 3, hell: [tropfen], blick: blick(tropfOrt, 1.7, 0, 38) }
        ],
        regler: [
          { id: 'zeit', titel: 'ch_r_zeit', art: 'wahl', werte: [{ id: 'tag', titel: 'ch_tag' }, { id: 'nacht', titel: 'ch_nacht' }], start: 'tag', wechsel: function () { lage(true); } }
        ],

        bild: function (dt, t) {
          var n, u, f, o, tf = H.tempoFaktor;
          Zs.tag = H.geh(Zs.tag, Zs.tagZiel, 1.6, dt);
          /* Staerke: waechst am Tag langsam, schrumpft in der Nacht */
          Zs.korn = H.geh(Zs.korn, Zs.tagZiel ? 1 : 0.34, Zs.tagZiel ? 0.07 : 0.1, dt * tf);
          korn.scale.set(KORN[0] * Zs.korn, KORN[1] * Zs.korn, KORN[2] * Zs.korn); korn2.scale.set(KORN2[0] * Zs.korn, KORN2[1] * Zs.korn, KORN2[2] * Zs.korn);
          /* Bei Licht arbeiten die Thylakoide */
          matGrana.emissiveIntensity = 0.04 + 0.16 * Zs.tag + 0.03 * Math.sin(t * 1.3) * Zs.tag; matBand.emissiveIntensity = 0.06 + 0.2 * Zs.tag;
          /* Calvin-Zyklus: die Ketten laufen im Kreis, nachts stehen sie */
          Zs.lauf += dt * tf * 0.055 * Zs.tag;
          for (n = 0; n < KN; n++) {
            u = Zs.lauf + n / KN; u -= Math.floor(u); f = u * 96; o = Math.floor(f); f -= o; o *= 3;
            dummy.position.set(kreisTab[o] + (kreisTab[o + 3] - kreisTab[o]) * f, kreisTab[o + 1] + (kreisTab[o + 4] - kreisTab[o + 1]) * f + 0.035, kreisTab[o + 2] + (kreisTab[o + 5] - kreisTab[o + 2]) * f + 0.03);
            dummy.rotation.set(0.6, u * 6.283 * 2 + n, t * 0.4 + n); dummy.scale.setScalar(0.05 * (0.55 + 0.45 * Zs.tag)); dummy.updateMatrix(); ketten.setMatrixAt(n, dummy.matrix);
          }
          ketten.instanceMatrix.needsUpdate = true;
          matKette.emissiveIntensity = (0.1 + 0.24 * Zs.tag) * (Zs.folge && Zs.folge !== 'zucker' ? 0.2 : 1);
          glutK.position.copy(rubiscoOrt); glutK.material.opacity = 0.4 * Zs.tag * (0.6 + 0.4 * Math.sin(t * 2.1)) * (Zs.folge && Zs.folge !== 'co2' ? 0.2 : 1);
          rubisco.rotation.y = Math.sin(t * 0.5) * 0.25;
          for (n = 0; n < stroeme.length; n++) stroeme[n].takt(dt);
        },
        folge: function (stoff) { Zs.folge = stoff || null; H.folge(stroeme, stoff); }
      };
    }
  });

  /* ================================================================ Texte (de · fr · it · en · es) */
  A.texte({
    ch_titel: { de: 'Der Blattgrünkörper', fr: 'Le chloroplaste', it: 'Il cloroplasto', en: 'The chloroplast', es: 'El cloroplasto' },
    ch_satz: {
      de: 'Ein Blattgrünkörper (Chloroplast), aufgeschnitten, rund 5 Mikrometer lang. In den grünen Stapeln fängt er Licht ein, im Raum dazwischen baut er Zucker.',
      fr: 'Un chloroplaste ouvert, long d’environ 5 micromètres. Dans les piles vertes, il capte la lumière ; dans l’espace entre elles, il fabrique du sucre.',
      it: 'Un cloroplasto aperto, lungo circa 5 micrometri. Nelle pile verdi cattura la luce, nello spazio tra di esse costruisce zucchero.',
      en: 'A chloroplast, cut open, about 5 micrometres long. In the green stacks it captures light; in the space between them it builds sugar.',
      es: 'Un cloroplasto abierto, de unos 5 micrómetros de largo. En las pilas verdes capta la luz; en el espacio entre ellas fabrica azúcar.' },
    ch_mehr: {
      de: 'Vereinfacht: Die Membranen sind dicker gezeichnet, als sie sind, und ein echter Chloroplast hat Dutzende Stapel. Die Teilchen sind stark vergrössert, ihre Farben erfunden. Der Calvin-Zyklus hat keinen festen Ort: Seine Enzyme schwimmen überall im Stroma.',
      fr: 'Simplifié : les membranes sont dessinées plus épaisses qu’en réalité, et un vrai chloroplaste compte des dizaines de piles. Les particules sont très agrandies, leurs couleurs inventées. Le cycle de Calvin n’a pas de lieu fixe : ses enzymes flottent partout dans le stroma.',
      it: 'Semplificato: le membrane sono disegnate più spesse del vero e un cloroplasto reale ha decine di pile. Le particelle sono molto ingrandite, i loro colori inventati. Il ciclo di Calvin non ha un luogo fisso: i suoi enzimi sono sciolti ovunque nello stroma.',
      en: 'Simplified: the membranes are drawn thicker than they are, and a real chloroplast has dozens of stacks. The particles are greatly enlarged and their colours invented. The Calvin cycle has no fixed place: its enzymes float everywhere in the stroma.',
      es: 'Simplificado: las membranas están dibujadas más gruesas de lo que son y un cloroplasto real tiene decenas de pilas. Las partículas están muy ampliadas y sus colores son inventados. El ciclo de Calvin no tiene un lugar fijo: sus enzimas flotan por todo el estroma.' },
    ch_q1: { de: 'Lehrbuchwissen: Strasburger, Lehrbuch der Pflanzenwissenschaften; Campbell, Biologie; Taiz & Zeiger, Plant Physiology.', fr: 'D’après les manuels : Strasburger, Lehrbuch der Pflanzenwissenschaften ; Campbell, Biologie ; Taiz & Zeiger, Plant Physiology.', it: 'Dai manuali: Strasburger, Lehrbuch der Pflanzenwissenschaften; Campbell, Biologia; Taiz & Zeiger, Plant Physiology.', en: 'Textbook knowledge: Strasburger, Lehrbuch der Pflanzenwissenschaften; Campbell, Biology; Taiz & Zeiger, Plant Physiology.', es: 'Según los manuales: Strasburger, Lehrbuch der Pflanzenwissenschaften; Campbell, Biología; Taiz & Zeiger, Plant Physiology.' },
    ch_q2: { de: 'Modell vereinfacht; Grössen und Farben sind nicht massstäblich.', fr: 'Modèle simplifié ; tailles et couleurs ne sont pas à l’échelle.', it: 'Modello semplificato; dimensioni e colori non sono in scala.', en: 'Simplified model; sizes and colours are not to scale.', es: 'Modelo simplificado; tamaños y colores no están a escala.' },

    ch_granum: { de: 'Grana-Stapel', fr: 'Pile de grana', it: 'Pila di grana', en: 'Grana stack', es: 'Pila de grana' },
    ch_granum_s: {
      de: 'Flache Membransäckchen, die Thylakoide, liegen hier wie Münzen gestapelt. In ihrer Membran sitzt das Blattgrün, das Licht einfängt.',
      fr: 'De petits sacs plats, les thylakoïdes, sont empilés ici comme des pièces de monnaie. Leur membrane porte la chlorophylle, qui capte la lumière.',
      it: 'Sacchetti piatti di membrana, i tilacoidi, sono impilati qui come monete. Nella loro membrana sta la clorofilla, che cattura la luce.',
      en: 'Flat membrane sacs, the thylakoids, lie stacked here like coins. Their membrane holds the chlorophyll that captures light.',
      es: 'Unos saquitos planos de membrana, los tilacoides, se apilan aquí como monedas. En su membrana está la clorofila, que capta la luz.' },
    ch_granum_m: {
      de: 'Ein Stapel heisst Granum. Alle Thylakoide eines Chloroplasten hängen zusammen und umschliessen einen gemeinsamen Innenraum.',
      fr: 'Une pile s’appelle un granum. Tous les thylakoïdes d’un chloroplaste sont reliés et entourent un même espace intérieur.',
      it: 'Una pila si chiama granum. Tutti i tilacoidi di un cloroplasto sono collegati e racchiudono un unico spazio interno.',
      en: 'One stack is called a granum. All thylakoids of a chloroplast are connected and enclose one shared inner space.',
      es: 'Una pila se llama granum. Todos los tilacoides de un cloroplasto están unidos y encierran un mismo espacio interior.' },
    ch_calvin: { de: 'Calvin-Zyklus', fr: 'Cycle de Calvin', it: 'Ciclo di Calvin', en: 'Calvin cycle', es: 'Ciclo de Calvin' },
    ch_calvin_s: {
      de: 'Ein Kreislauf im Stroma: Er bindet CO₂ aus der Luft und baut daraus Zucker. Die Energie dafür liefern ATP und NADPH aus den Thylakoiden.',
      fr: 'Un cycle dans le stroma : il fixe le CO₂ de l’air et en fait du sucre. L’énergie vient de l’ATP et du NADPH fournis par les thylakoïdes.',
      it: 'Un ciclo nello stroma: fissa la CO₂ dell’aria e ne fa zucchero. L’energia arriva da ATP e NADPH prodotti nei tilacoidi.',
      en: 'A cycle in the stroma: it fixes CO₂ from the air and builds sugar from it. The energy comes from ATP and NADPH made in the thylakoids.',
      es: 'Un ciclo en el estroma: fija el CO₂ del aire y con él fabrica azúcar. La energía la aportan el ATP y el NADPH de los tilacoides.' },
    ch_calvin_m: {
      de: 'Zuerst wird CO₂ an einen Zucker mit fünf Kohlenstoffatomen gebunden, dann entsteht daraus mit ATP und NADPH Zucker mit drei Kohlenstoffatomen. Der grössere Teil davon baut den Ausgangszucker neu auf, der Rest ist Gewinn. Im Dunkeln steht der Kreislauf still: Ihm fehlen dann ATP und NADPH, und einige seiner Enzyme schalten ab.',
      fr: 'D’abord, le CO₂ est fixé sur un sucre à cinq atomes de carbone ; avec l’ATP et le NADPH, il en naît un sucre à trois atomes de carbone. La plus grande part reconstruit le sucre de départ, le reste est le gain. Dans l’obscurité, le cycle s’arrête : l’ATP et le NADPH lui manquent, et certaines de ses enzymes se désactivent.',
      it: 'Prima la CO₂ viene legata a uno zucchero con cinque atomi di carbonio; con ATP e NADPH ne nasce uno zucchero con tre atomi di carbonio. La parte maggiore ricostruisce lo zucchero di partenza, il resto è guadagno. Al buio il ciclo si ferma: mancano ATP e NADPH, e alcuni dei suoi enzimi si disattivano.',
      en: 'First, CO₂ is attached to a sugar with five carbon atoms; with ATP and NADPH this becomes sugar with three carbon atoms. Most of it rebuilds the starting sugar, and the rest is the gain. In the dark the cycle stops: ATP and NADPH run out, and some of its enzymes switch off.',
      es: 'Primero, el CO₂ se une a un azúcar de cinco átomos de carbono; con ATP y NADPH se forma un azúcar de tres átomos de carbono. La mayor parte reconstruye el azúcar inicial y el resto es la ganancia. En la oscuridad el ciclo se detiene: le faltan ATP y NADPH, y algunas de sus enzimas se desactivan.' },
    ch_staerke: { de: 'Stärkekorn', fr: 'Grain d’amidon', it: 'Granulo di amido', en: 'Starch grain', es: 'Grano de almidón' },
    ch_staerke_s: {
      de: 'Am Tag entsteht mehr Zucker, als die Zelle gerade braucht. Der Überschuss wird hier als Stärke gelagert.',
      fr: 'Le jour, il se forme plus de sucre que la cellule n’en utilise. Le surplus est stocké ici sous forme d’amidon.',
      it: 'Di giorno si forma più zucchero di quanto la cellula ne usi. Il di più viene messo da parte qui come amido.',
      en: 'By day, more sugar is made than the cell needs at that moment. The surplus is stored here as starch.',
      es: 'De día se forma más azúcar del que la célula necesita en ese momento. El sobrante se guarda aquí como almidón.' },
    ch_staerke_m: {
      de: 'In der Nacht baut die Pflanze die Stärke wieder ab und schickt den Zucker in die Zelle. So ist sie auch im Dunkeln versorgt.',
      fr: 'La nuit, la plante dégrade l’amidon et envoie le sucre dans la cellule. Elle reste ainsi approvisionnée dans l’obscurité.',
      it: 'Di notte la pianta scompone l’amido e manda lo zucchero nella cellula. Così resta rifornita anche al buio.',
      en: 'At night the plant breaks the starch down again and sends the sugar into the cell. That keeps it supplied in the dark.',
      es: 'De noche la planta descompone el almidón y envía el azúcar a la célula. Así sigue abastecida en la oscuridad.' },
    ch_stroma: { de: 'Stroma', fr: 'Stroma', it: 'Stroma', en: 'Stroma', es: 'Estroma' },
    ch_stroma_s: {
      de: 'Die wässrige Grundmasse im Inneren, dicht gefüllt mit Enzymen. Hier wird aus CO₂ Zucker.',
      fr: 'Le milieu aqueux de l’intérieur, rempli d’enzymes. C’est ici que le CO₂ devient du sucre.',
      it: 'La massa acquosa dell’interno, fitta di enzimi. Qui la CO₂ diventa zucchero.',
      en: 'The watery ground substance inside, densely filled with enzymes. Here CO₂ becomes sugar.',
      es: 'La masa acuosa del interior, repleta de enzimas. Aquí el CO₂ se convierte en azúcar.' },
    ch_stroma_m: {
      de: 'Im Modell ist das Stroma durchsichtig, damit man hineinsieht. In Wirklichkeit ist es voller gelöster Eiweisse.',
      fr: 'Dans le modèle, le stroma est transparent pour laisser voir l’intérieur. En réalité, il est plein de protéines dissoutes.',
      it: 'Nel modello lo stroma è trasparente, per lasciar vedere l’interno. In realtà è pieno di proteine disciolte.',
      en: 'In the model the stroma is transparent so that you can see inside. In reality it is full of dissolved proteins.',
      es: 'En el modelo el estroma es transparente para dejar ver el interior. En realidad está lleno de proteínas disueltas.' },
    ch_aussen: { de: 'Äussere Hüllmembran', fr: 'Membrane externe', it: 'Membrana esterna', en: 'Outer envelope membrane', es: 'Membrana externa' },
    ch_aussen_s: {
      de: 'Die äussere der zwei Hüllmembranen. Kleine Teilchen kommen leicht durch sie hindurch.',
      fr: 'La plus externe des deux membranes de l’enveloppe. Les petites particules la traversent facilement.',
      it: 'La più esterna delle due membrane dell’involucro. Le particelle piccole la attraversano facilmente.',
      en: 'The outer of the two envelope membranes. Small particles pass through it easily.',
      es: 'La más externa de las dos membranas de la envoltura. Las partículas pequeñas la atraviesan con facilidad.' },
    ch_aussen_m: {
      de: 'Chloroplasten stammen von Bakterien ab, die vor sehr langer Zeit in eine andere Zelle aufgenommen wurden. Die doppelte Hülle gilt als Spur davon.',
      fr: 'Les chloroplastes descendent de bactéries accueillies il y a très longtemps dans une autre cellule. La double enveloppe en est considérée comme une trace.',
      it: 'I cloroplasti discendono da batteri accolti moltissimo tempo fa in un’altra cellula. Il doppio involucro è considerato una traccia di questa origine.',
      en: 'Chloroplasts descend from bacteria that were taken up by another cell a very long time ago. The double envelope is seen as a trace of that.',
      es: 'Los cloroplastos descienden de bacterias que hace muchísimo tiempo fueron acogidas por otra célula. La doble envoltura se considera una huella de ello.' },
    ch_innen: { de: 'Innere Hüllmembran', fr: 'Membrane interne', it: 'Membrana interna', en: 'Inner envelope membrane', es: 'Membrana interna' },
    ch_innen_s: {
      de: 'Sie regelt, was hinein und hinaus darf. Eigene Transporteiweisse schleusen zum Beispiel Zucker aus.',
      fr: 'Elle règle ce qui entre et ce qui sort. Des protéines de transport font par exemple sortir le sucre.',
      it: 'Regola ciò che entra e ciò che esce. Apposite proteine di trasporto fanno uscire, per esempio, lo zucchero.',
      en: 'It controls what may go in and out. Dedicated transport proteins carry sugar out, for example.',
      es: 'Regula lo que entra y lo que sale. Unas proteínas de transporte sacan, por ejemplo, el azúcar.' },
    ch_innen_m: {
      de: 'Gase wie CO₂ und Sauerstoff wandern von selbst hindurch, immer dorthin, wo weniger davon ist.',
      fr: 'Les gaz comme le CO₂ et l’oxygène la traversent d’eux-mêmes, toujours vers l’endroit où il y en a moins.',
      it: 'Gas come CO₂ e ossigeno la attraversano da soli, sempre verso dove ce n’è di meno.',
      en: 'Gases such as CO₂ and oxygen pass through on their own, always towards where there is less of them.',
      es: 'Gases como el CO₂ y el oxígeno la atraviesan por sí solos, siempre hacia donde hay menos.' },
    ch_lamelle: { de: 'Stromathylakoide', fr: 'Thylakoïdes du stroma', it: 'Tilacoidi dello stroma', en: 'Stroma thylakoids', es: 'Tilacoides del estroma' },
    ch_lamelle_s: {
      de: 'Einzelne, ungestapelte Thylakoide. Sie verbinden die Stapel miteinander.',
      fr: 'Des thylakoïdes isolés, non empilés. Ils relient les piles entre elles.',
      it: 'Tilacoidi singoli, non impilati. Collegano le pile tra loro.',
      en: 'Single, unstacked thylakoids. They connect the stacks with one another.',
      es: 'Tilacoides sueltos, sin apilar. Unen las pilas entre sí.' },
    ch_rubisco: { de: 'Rubisco', fr: 'Rubisco', it: 'Rubisco', en: 'Rubisco', es: 'Rubisco' },
    ch_rubisco_s: {
      de: 'Das Enzym, das CO₂ einfängt und an einen Zucker bindet. Damit beginnt der Calvin-Zyklus.',
      fr: 'L’enzyme qui capte le CO₂ et le fixe sur un sucre. C’est le début du cycle de Calvin.',
      it: 'L’enzima che cattura la CO₂ e la lega a uno zucchero. Così comincia il ciclo di Calvin.',
      en: 'The enzyme that catches CO₂ and attaches it to a sugar. This is where the Calvin cycle begins.',
      es: 'La enzima que atrapa el CO₂ y lo une a un azúcar. Así empieza el ciclo de Calvin.' },
    ch_rubisco_m: {
      de: 'Rubisco gilt als das häufigste Eiweiss der Erde. Es arbeitet langsam, deshalb enthält ein Blatt sehr viel davon.',
      fr: 'La rubisco est considérée comme la protéine la plus abondante de la Terre. Elle travaille lentement ; une feuille en contient donc beaucoup.',
      it: 'La rubisco è considerata la proteina più abbondante della Terra. Lavora lentamente, perciò una foglia ne contiene moltissima.',
      en: 'Rubisco is considered the most abundant protein on Earth. It works slowly, so a leaf contains a great deal of it.',
      es: 'La rubisco se considera la proteína más abundante de la Tierra. Trabaja despacio, por eso una hoja contiene muchísima.' },
    ch_dna: { de: 'Eigene DNA', fr: 'ADN propre', it: 'DNA proprio', en: 'Its own DNA', es: 'ADN propio' },
    ch_dna_s: {
      de: 'Ein kleiner DNA-Ring: Chloroplasten haben eigenes Erbgut.',
      fr: 'Un petit anneau d’ADN : les chloroplastes ont leur propre matériel génétique.',
      it: 'Un piccolo anello di DNA: i cloroplasti hanno un proprio patrimonio genetico.',
      en: 'A small ring of DNA: chloroplasts have genetic material of their own.',
      es: 'Un pequeño anillo de ADN: los cloroplastos tienen material genético propio.' },
    ch_dna_m: {
      de: 'Er enthält die Baupläne für einen Teil der Eiweisse; die Pläne für die meisten liegen im Zellkern. Ein Chloroplast besitzt viele Kopien dieses Rings.',
      fr: 'Il contient les plans d’une partie des protéines ; ceux de la plupart se trouvent dans le noyau de la cellule. Un chloroplaste possède de nombreuses copies de cet anneau.',
      it: 'Contiene le istruzioni per una parte delle proteine; le istruzioni per la maggior parte di esse si trovano nel nucleo della cellula. Un cloroplasto possiede molte copie di questo anello.',
      en: 'It holds the blueprints for some of the proteins; those for most of them are kept in the cell nucleus. A chloroplast has many copies of this ring.',
      es: 'Contiene los planos de una parte de las proteínas; los de la mayoría están en el núcleo de la célula. Un cloroplasto tiene muchas copias de este anillo.' },
    ch_ribo: { de: 'Ribosomen', fr: 'Ribosomes', it: 'Ribosomi', en: 'Ribosomes', es: 'Ribosomas' },
    ch_ribo_s: {
      de: 'Winzige Eiweissfabriken. Sie bauen Eiweisse nach den Bauplänen der Chloroplasten-DNA.',
      fr: 'De minuscules fabriques de protéines. Elles les assemblent d’après les plans de l’ADN du chloroplaste.',
      it: 'Minuscole fabbriche di proteine. Le costruiscono seguendo le istruzioni del DNA del cloroplasto.',
      en: 'Tiny protein factories. They build proteins from the blueprints in the chloroplast DNA.',
      es: 'Diminutas fábricas de proteínas. Las construyen siguiendo los planos del ADN del cloroplasto.' },
    ch_tropfen: { de: 'Plastoglobuli', fr: 'Plastoglobules', it: 'Plastoglobuli', en: 'Plastoglobules', es: 'Plastoglóbulos' },
    ch_tropfen_s: {
      de: 'Fetttröpfchen, die an den Thylakoiden sitzen. Sie lagern Fette und fettlösliche Stoffe wie das Plastochinon.',
      fr: 'Des gouttelettes de graisse fixées aux thylakoïdes. Elles stockent des lipides et des substances liposolubles comme la plastoquinone.',
      it: 'Goccioline di grasso attaccate ai tilacoidi. Conservano lipidi e sostanze liposolubili come il plastochinone.',
      en: 'Fat droplets attached to the thylakoids. They store lipids and fat-soluble substances such as plastoquinone.',
      es: 'Gotitas de grasa unidas a los tilacoides. Almacenan lípidos y sustancias liposolubles como la plastoquinona.' },

    ch_r_zeit: { de: 'Tageszeit', fr: 'Moment', it: 'Momento', en: 'Time of day', es: 'Momento' },
    ch_tag: { de: 'Tag', fr: 'Jour', it: 'Giorno', en: 'Day', es: 'Día' },
    ch_nacht: { de: 'Nacht', fr: 'Nuit', it: 'Notte', en: 'Night', es: 'Noche' },
    ch_sag_tag: {
      de: 'Tag: Licht trifft die Stapel, der Calvin-Zyklus läuft, das Stärkekorn wächst.',
      fr: 'Jour : la lumière atteint les piles, le cycle de Calvin tourne, le grain d’amidon grossit.',
      it: 'Giorno: la luce colpisce le pile, il ciclo di Calvin gira, il granulo di amido cresce.',
      en: 'Day: light hits the stacks, the Calvin cycle runs, the starch grain grows.',
      es: 'Día: la luz llega a las pilas, el ciclo de Calvin funciona, el grano de almidón crece.' },
    ch_sag_nacht: {
      de: 'Nacht: Kein Licht, der Kreislauf ruht. Die Stärke wird abgebaut, Zucker wandert hinaus.',
      fr: 'Nuit : pas de lumière, le cycle est au repos. L’amidon est dégradé, le sucre sort.',
      it: 'Notte: niente luce, il ciclo riposa. L’amido viene scomposto, lo zucchero esce.',
      en: 'Night: no light, the cycle rests. The starch is broken down and sugar moves out.',
      es: 'Noche: sin luz, el ciclo descansa. El almidón se descompone y el azúcar sale.' }
  });
})();
