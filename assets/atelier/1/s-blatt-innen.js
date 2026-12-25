/* GreenScan · Atelier · Szene „Im Blatt" (blatt-innen)
 *
 * Ein Block aus einem Laubblatt, rund 0,3 mm breit, von schraeg vorn. Vorn ist er sauber geschnitten, nach hinten und zu den
 * Seiten laeuft er weich aus. Diese Datei ist zugleich das VORBILD fuer alle anderen Szenen:
 *
 *   1. Masse zuerst (ein Objekt `M`): jede Zahl steht einmal da.
 *   2. Bauen in Abschnitten, jeder Abschnitt gibt zurueck, was spaeter gebraucht wird (Mesh fuer `hell`, Ort fuer `ort`).
 *   3. Vieles Gleiche ist EIN InstancedMesh (H.zellen). Die ganze Szene hat rund 25 Zeichenaufrufe.
 *   4. Bewegung nur in `bild(dt, t)`, dort wird nichts angelegt. Zustaende laufen weich auf ein Ziel zu (H.geh).
 *   5. Was die Regler aendern, steht in EINER Funktion (`lage`), die Ziele setzt — nie direkt Geometrie.
 *   6. Alle Texte unten in fuenf Sprachen, Schluessel mit dem Kuerzel der Szene (bi_).
 *
 * Fachlich (Lehrbuch): Blattgruenkoerper liegen im Palisaden- und Schwammgewebe und in den Schliesszellen, nicht in den
 * uebrigen Oberhautzellen. Im Leitbuendel liegt der Holzteil oben, der Siebteil unten. Spaltoeffnungen sitzen bei den
 * meisten Laubblaettern unten. Sauerstoff entsteht bei der Fotosynthese und wandert von selbst (Diffusion) durch die
 * Luftraeume zum Spalt; nachts atmen die Zellen nur und nehmen etwas Sauerstoff auf.
 */
(function () {
  'use strict';
  var A = window.GSAtelier;
  if (!A) return;

  A.szene({
    id: 'blatt-innen', reihe: 'pflanze', breite: 3e-4, eltern: 'blatt',
    titel: 'bi_titel', satz: 'bi_satz', mehr: 'bi_mehr', quellen: ['bi_q1', 'bi_q2'],

    baue: function (w) {
      var T = w.THREE, H = w.H, g = w.gruppe, rnd = w.rnd, q = w.q;

      /* ---------- 1 · Masse (Szeneneinheiten; 1 Einheit ≈ 90 µm) ---------- */
      var M = {
        vorn: 0.75, hinten: -1.35, halbX: 1.6,                 // der gebaute Block (aussen laeuft er aus)
        wachsY: 0.925, obenY: 0.79, obenH: 0.2,                 // Wachs, obere Oberhaut
        palOben: 0.68, palUnten: 0.02,                          // Palisaden
        schwOben: -0.06, schwUnten: -0.66,                      // Schwammgewebe
        untenY: -0.82, untenH: 0.19,                            // untere Oberhaut
        ader: { x: -0.6, y: -0.24, r: 0.33 },                  // Blattader laeuft entlang Z
        spalt: { x: 0.62, y: -0.83, z: 0.47, lang: 0.52, dick: 0.088, weit: 0.085 },
        hoehle: { x: 0.62, y: -0.5, z: 0.47, r: 0.3 }           // Atemhoehle ueber dem Spalt
      };
      var RAND = { mitte: [0, -0.1], halb: [1.08, 0.75], weich: 0.5 };
      function aus(m) { return H.rand(m, RAND); }               // jedes Gewebe laeuft nach aussen weich aus
      function V(x, y, z) { return new T.Vector3(x, y, z); }

      /* ---------- 2 · Wege der Gase: zuerst, weil das Schwammgewebe ihnen Platz laesst ---------- */
      var S = M.spalt, Hh = M.hoehle;
      /** Weg von draussen durch den Spalt und die Luftraeume zu einem Ziel im Blatt (fuer CO₂; umgekehrt fuer O₂ und Dampf). */
      function gasweg(ziel, ax, az, bogen) {
        var mx = (Hh.x + ziel.x) / 2 + (bogen || 0), my = Math.min(-0.2, (Hh.y + ziel.y) / 2), mz = (Hh.z + ziel.z) / 2;
        return [V(S.x + ax, -1.95, S.z + az), V(S.x + ax * 0.3, -1.25, S.z + az * 0.3), V(S.x, S.y, S.z), V(Hh.x, Hh.y, Hh.z), V(mx, my, mz), V(ziel.x, Math.min(ziel.y, 0.0), ziel.z), ziel];
      }
      function kehr(p) { return p.slice().reverse(); }
      var zieleCO2 = [V(0.16, 0.22, 0.66), V(1.0, 0.24, 0.64), V(0.56, 0.3, 0.6), V(-0.14, 0.2, 0.68), V(0.04, -0.3, 0.6)];
      var zieleO2 = [V(0.36, 0.3, 0.68), V(0.8, 0.32, 0.66), V(0.0, 0.28, 0.6), V(1.1, 0.12, 0.5), V(0.3, -0.28, 0.5)];
      var wegeCO2 = [], wegeO2 = [], i;
      for (i = 0; i < zieleCO2.length; i++) wegeCO2.push(gasweg(zieleCO2[i], (i - 2) * 0.16, 0.12 - (i % 2) * 0.24, (i % 2 ? 0.08 : -0.08)));
      for (i = 0; i < zieleO2.length; i++) wegeO2.push(kehr(gasweg(zieleO2[i], (2 - i) * 0.2, -0.1 + (i % 2) * 0.3, (i % 2 ? -0.06 : 0.06))));
      var wegDampf = [V(-0.24, -0.16, 0.56), V(0.05, -0.36, 0.52), V(0.36, -0.5, 0.5), V(Hh.x, Hh.y - 0.06, Hh.z), V(S.x, S.y, S.z), V(S.x + 0.06, -1.3, S.z + 0.05), V(S.x + 0.3, -1.95, S.z + 0.2)];
      /* Punkte, an denen Luft sein muss (dort steht keine Schwammzelle) */
      var luft = [];
      function merkeLuft(weg) { var k = H.bahn(weg), n; for (n = 0; n <= 24; n++) luft.push(k.getPoint(n / 24)); }
      for (i = 0; i < wegeCO2.length; i++) merkeLuft(wegeCO2[i]);
      for (i = 0; i < wegeO2.length; i++) merkeLuft(wegeO2[i]);
      merkeLuft(wegDampf);
      function inLuft(x, y, z, r) { for (var n = 0; n < luft.length; n++) { var p = luft[n], dx = p.x - x, dy = p.y - y, dz = p.z - z; if (dx * dx + dy * dy + dz * dz < r * r) return true; } return false; }

      /* ---------- 3 · Wachsschicht und Oberhaut ---------- */
      var wachsMat = aus(H.glas({ farbe: '#e6d98c', durchsicht: 0.7, rand: 0.45, rau: 0.1, glanz: 1.0 }));
      var wachs = new T.Mesh(H.lege(H.rundquader(M.halbX * 2 + 0.2, 0.05, M.vorn - M.hinten, 0.02, 2), 0, M.wachsY, (M.vorn + M.hinten) / 2), wachsMat);
      wachs.renderOrder = 4; g.add(wachs);
      /* unten ist die Schicht duenner und hat ein Loch fuer den Spalt */
      var uf = new T.Shape(); uf.moveTo(-M.halbX, M.hinten); uf.lineTo(M.halbX, M.hinten); uf.lineTo(M.halbX, M.vorn); uf.lineTo(-M.halbX, M.vorn); uf.closePath();
      var loch = new T.Path(); loch.absellipse(S.x, S.z, S.dick * 2 + S.weit + 0.03, S.lang / 2 + 0.03, 0, Math.PI * 2, true); uf.holes.push(loch);
      var wachsUntenMat = aus(H.glas({ farbe: '#e6d98c', durchsicht: 0.78, rand: 0.4, rau: 0.12, doppelt: true }));
      var wachsUnten = new T.Mesh(new T.ShapeGeometry(uf, q.seg(20)), wachsUntenMat);
      wachsUnten.rotation.x = Math.PI / 2; wachsUnten.position.y = M.untenY - M.untenH / 2 - 0.012; wachsUnten.renderOrder = 4; g.add(wachsUnten);

      var hautMat = aus(H.glas({ farbe: '#a9cdb4', durchsicht: 0.88, rand: 0.36, rau: 0.25, glanz: 0.35 }));
      function hautlage(y, h, unten) {
        var nx = 11, nz = 7, bx = 0.335, bz = 0.335;
        return H.zellen({
          form: 'quader', n: nx * nz, material: hautMat, unruhe: 0.03, samen: unten ? 5 : 2,
          setze: function (n, o) {
            var ix = n % nx, iz = Math.floor(n / nx), x = -M.halbX - 0.1 + ix * bx + (iz % 2) * bx * 0.5, z = M.vorn - bz / 2 - iz * bz;
            if (unten && Math.abs(x - S.x) < S.dick * 2 + S.weit + 0.1 && Math.abs(z - S.z) < S.lang / 2 + 0.08) return false;   // Platz fuer die Spaltoeffnung
            o.position.set(x, y + (rnd() - 0.5) * 0.012, z);
            o.scale.set(bx * (0.94 + rnd() * 0.05), h * (0.94 + rnd() * 0.1), bz * 0.97);
          },
          farbe: function (n, c) { var f = 0.92 + rnd() * 0.12; c.setRGB(f, f, f); }
        });
      }
      var oberhaut = hautlage(M.obenY, M.obenH, false); oberhaut.renderOrder = 3; g.add(oberhaut);
      var unterhaut = hautlage(M.untenY, M.untenH, true); unterhaut.renderOrder = 3; g.add(unterhaut);

      /* ---------- 4 · Palisadengewebe ---------- */
      var palMat = aus(H.glas({ farbe: '#4f9c30', durchsicht: 0.74, rand: 0.28, rau: 0.5, glanz: 0.25, leuchten: '#2c7a1e', leuchtkraft: 0.42 }));
      var palNx = 17, palNz = 11, palB = 0.196, palOrte = [];                 // palOrte: [x, y, z, halbe Breite, halbe Hoehe, Reihe]
      var palisaden = H.zellen({
        form: 'saeule', n: palNx * palNz, material: palMat, unruhe: 0.035, samen: 3,
        setze: function (n, o) {
          var ix = n % palNx, iz = Math.floor(n / palNx), x = -M.halbX - 0.05 + ix * palB + (iz % 2) * palB * 0.5 + (rnd() - 0.5) * 0.02, z = M.vorn - palB * 0.48 - iz * palB * 0.98;
          var unten = M.palUnten + rnd() * 0.05, oben = M.palOben - rnd() * 0.02;
          if (Math.abs(x - M.ader.x) < M.ader.r + 0.1) unten = M.ader.y + M.ader.r + 0.1;                 // ueber der Ader sind sie kuerzer
          var b = palB * (0.84 + rnd() * 0.1), h = oben - unten;
          o.position.set(x, (oben + unten) / 2, z); o.scale.set(b, h, b); o.rotation.y = rnd() * 0.4;
          palOrte.push([x, (oben + unten) / 2, z, b / 2, h / 2, iz]);
        },
        farbe: function (n, c) { var f = 0.9 + rnd() * 0.16; c.setRGB(f * 0.98, f, f * 0.94); }
      });
      palisaden.renderOrder = 2; g.add(palisaden);

      /* ---------- 5 · Schwammgewebe mit Luftraeumen ---------- */
      var schwMat = aus(H.glas({ farbe: '#68ab3e', durchsicht: 0.7, rand: 0.3, rau: 0.5, glanz: 0.25, leuchten: '#3a8526', leuchtkraft: 0.38 }));
      var schwOrte = [], sx = 0.27, sy = 0.2, sz = 0.26, snx = 12, sny = 3, snz = 8;
      var schwamm = H.zellen({
        form: 'kugel', n: snx * sny * snz, material: schwMat, unruhe: 0.2, samen: 9, seg: q.stufe === 2 ? 3 : 2,
        setze: function (n, o) {
          var ix = n % snx, iy = Math.floor(n / snx) % sny, iz = Math.floor(n / (snx * sny));
          var x = -M.halbX + 0.05 + ix * sx + (iy % 2) * sx * 0.5 + (rnd() - 0.5) * 0.1, y = M.schwUnten + 0.1 + iy * sy + (rnd() - 0.5) * 0.07, z = M.vorn - 0.13 - iz * sz + (rnd() - 0.5) * 0.08;
          var gr = 0.2 + rnd() * 0.1, weg = rnd() < 0.2;
          var dx = x - M.ader.x, dy = y - M.ader.y;
          if (dx * dx + dy * dy < Math.pow(M.ader.r + 0.2, 2)) return false;                               // hier liegt die Blattader
          dx = x - Hh.x; dy = y - Hh.y; var dz = z - Hh.z;
          if (dx * dx + dy * dy + dz * dz < Math.pow(Hh.r + gr * 0.4, 2)) return false;                    // Atemhoehle ueber dem Spalt
          if (z > -0.1 && inLuft(x, y, z, gr * 0.5 + 0.07)) return false;                                  // Luftwege der Gase
          if (weg) return false;                                                                           // und sonst locker verteilt
          o.position.set(x, y, z); o.scale.set(gr * (1 + rnd() * 0.5), gr * (0.85 + rnd() * 0.3), gr * (1 + rnd() * 0.4)); o.rotation.set(rnd() * 6, rnd() * 6, rnd() * 6);
          schwOrte.push([x, y, z, gr * 0.5, iz]);
        },
        farbe: function (n, c) { var f = 0.9 + rnd() * 0.16; c.setRGB(f, f, f * 0.95); }
      });
      schwamm.renderOrder = 2; g.add(schwamm);

      /* ---------- 6 · Blattgruenkoerper: ein InstancedMesh fuer alle ---------- */
      var linse = q.stufe === 0 ? new T.IcosahedronGeometry(0.5, 0) : (q.stufe === 1 ? new T.SphereGeometry(0.5, 6, 4) : new T.SphereGeometry(0.5, 8, 5));
      H.lege(linse, 0, 0, 0, 0.5, 1, 1);                                                                   // flach wie eine Linse, duenne Achse = X
      var gruenMat = H.haut({ art: null, farbe: '#1c7a20', rau: 0.55, leuchten: '#2a9a2c', leuchtkraft: 0.08, glanz: 0.25 });     // dicht, darum ohne `aus`: sie werden am Rand kleiner (H.randMass)
      var proZelle = [4, 8, 11][q.stufe], gruenN = 0, k;
      function jePal(reihe) { return reihe < 2 ? proZelle : (reihe < 5 ? Math.ceil(proZelle * 0.4) : 1); }      // hinten sieht man sie kaum: dort genuegt einer
      function jeSchw(reihe) { return reihe < 2 ? (q.stufe === 0 ? 3 : 4) : 1; }
      for (i = 0; i < palOrte.length; i++) gruenN += jePal(palOrte[i][5]);
      for (i = 0; i < schwOrte.length; i++) gruenN += jeSchw(schwOrte[i][4]);
      var gruenI = 0, dummy = new T.Object3D(), fc = new T.Color();
      var gruen = new T.InstancedMesh(linse, gruenMat, gruenN + 12);
      function setzeGruen(x, y, z, gr, rx, ry, rz) {
        dummy.position.set(x, y, z); dummy.rotation.set(rx, ry, rz); dummy.scale.setScalar(gr * H.randMass(RAND, x, z)); dummy.updateMatrix();
        gruen.setMatrixAt(gruenI, dummy.matrix);
        var f = 0.8 + rnd() * 0.4; fc.setRGB(f * 0.92, f, f * 0.85); gruen.setColorAt(gruenI, fc); gruenI++;
      }
      for (i = 0; i < palOrte.length; i++) {                     // in den Palisaden liegen sie innen an der Wand
        var p = palOrte[i], n = jePal(p[5]);
        for (k = 0; k < n; k++) {
          var a = (k / n) * Math.PI * 2 * 2.4 + rnd() * 0.8, hh = ((k + 0.5) / n - 0.5) * 2 * (p[4] - 0.07) + (rnd() - 0.5) * 0.04, rr = p[3] - 0.03;
          setzeGruen(p[0] + Math.cos(a) * rr, p[1] + hh, p[2] + Math.sin(a) * rr, 0.07 + rnd() * 0.015, 0, -a, 0);
        }
      }
      for (i = 0; i < schwOrte.length; i++) {                    // im Schwammgewebe sind es weniger
        var sp = schwOrte[i], sn = jeSchw(sp[4]);
        for (k = 0; k < sn; k++) {
          var a1 = rnd() * Math.PI * 2, a2 = (rnd() - 0.5) * 2.2, r2 = sp[3] * 0.72;
          setzeGruen(sp[0] + Math.cos(a1) * Math.cos(a2) * r2, sp[1] + Math.sin(a2) * r2 * 0.8, sp[2] + Math.sin(a1) * Math.cos(a2) * r2, 0.062 + rnd() * 0.014, 0, -a1, a2);
        }
      }
      var gruenFest = gruenI;                                     // ab hier: die zwoelf in den Schliesszellen (bewegen sich mit)
      gruen.count = gruenN + 12; gruen.frustumCulled = false; gruen.renderOrder = 1; g.add(gruen);

      /* ---------- 7 · Blattader: Buendelscheide, Holzteil oben, Siebteil unten ---------- */
      var Ad = M.ader, ader = new T.Group(); g.add(ader);
      var scheideMat = aus(H.glas({ farbe: '#a9c46a', durchsicht: 0.6, rand: 0.4, rau: 0.4, leuchten: '#5f7f2e', leuchtkraft: 0.3 }));
      var ringN = 11, ringZ = 6, ringL = (M.vorn - M.hinten) / ringZ;
      var scheide = H.zellen({
        form: 'saeule', n: ringN * ringZ, material: scheideMat, unruhe: 0.03, samen: 12,
        setze: function (n, o) {
          var ia = n % ringN, iz = Math.floor(n / ringN), a = ia / ringN * Math.PI * 2 + (iz % 2) * 0.28;
          o.position.set(Ad.x + Math.cos(a) * (Ad.r + 0.045), Ad.y + Math.sin(a) * (Ad.r + 0.045), M.vorn - ringL / 2 - iz * ringL);
          o.rotation.z = a; o.scale.set(0.19, 0.2 + rnd() * 0.02, ringL * 0.98);
        },
        farbe: function (n, c) { var f = 0.92 + rnd() * 0.12; c.setRGB(f, f, f * 0.96); }
      });
      scheide.renderOrder = 2; ader.add(scheide);
      function roehren(orte, mat, wellen) {
        var teile = [], n;
        for (n = 0; n < orte.length; n++) {
          var o = orte[n], linie = new T.LineCurve3(V(Ad.x + o[0], Ad.y + o[1], M.hinten - 0.05), V(Ad.x + o[0], Ad.y + o[1], M.vorn));
          var rr = o[2];
          teile.push(H.rohr(linie, wellen ? (function (r0) { return function (u) { return r0 * (1 + 0.07 * Math.sin(u * 150)); }; })(rr) : rr, { lang: wellen ? q.seg(48) : 4, rund: q.seg(10), kappen: false }));
          var ring = new T.RingGeometry(rr * 0.62, rr * 1.06, q.seg(14), 1); H.lege(ring, Ad.x + o[0], Ad.y + o[1], M.vorn + 0.001); teile.push(ring);   // Schnittflaeche: die Wand hat eine Dicke
        }
        var m = new T.Mesh(H.zusammen(teile), mat); m.renderOrder = 2; return m;
      }
      var holzOrte = [[0, 0.1, 0.086], [-0.155, 0.075, 0.064], [0.155, 0.075, 0.064], [-0.08, 0.215, 0.052], [0.085, 0.215, 0.052], [0, 0.245, 0.036]];
      var siebOrte = [[-0.17, -0.1, 0.038], [-0.085, -0.13, 0.04], [0, -0.14, 0.042], [0.085, -0.13, 0.04], [0.17, -0.1, 0.038], [-0.11, -0.215, 0.036], [-0.03, -0.235, 0.036], [0.05, -0.235, 0.036], [0.125, -0.2, 0.034]];
      var holzMat = aus(H.glas({ farbe: '#7fbdf0', durchsicht: 0.5, rand: 0.5, rau: 0.3, doppelt: true, leuchten: '#2f6fa8', leuchtkraft: 0.3 }));
      var siebMat = aus(H.glas({ farbe: '#f0a850', durchsicht: 0.45, rand: 0.5, rau: 0.4, doppelt: true, leuchten: '#a8641f', leuchtkraft: 0.3 }));
      var holz = roehren(holzOrte, holzMat, true), sieb = roehren(siebOrte, siebMat, false);
      ader.add(holz); ader.add(sieb);
      /* Fuellgewebe der Ader: ein blasser Kern, damit die Roehren nicht im Leeren haengen */
      var markMat = aus(H.glas({ farbe: '#d8dfae', durchsicht: 0.82, rand: 0.25, rau: 0.6 }));
      var mark = new T.Mesh(H.lege(new T.CylinderGeometry(Ad.r - 0.03, Ad.r - 0.03, M.vorn - M.hinten, q.seg(20), 1), Ad.x, Ad.y, (M.vorn + M.hinten) / 2, 1, 1, 1, Math.PI / 2, 0, 0), markMat);
      mark.renderOrder = 1; ader.add(mark);

      /* ---------- 8 · Spaltoeffnung: zwei Schliesszellen, die sich wirklich kruemmen ---------- */
      function schliessBahn(seite, weit) {
        var pk = [], n;
        for (n = 0; n <= 8; n++) { var s = n / 8; pk.push(V(S.x + seite * (S.dick * 0.96 + weit * Math.sin(Math.PI * s)), S.y, S.z + (s - 0.5) * S.lang)); }
        return H.bahn(pk);
      }
      function schliessForm(seite, weit) {
        return H.rohr(schliessBahn(seite, weit), function (u) { return S.dick * (0.6 + 0.4 * Math.pow(Math.sin(Math.PI * u), 0.55)); }, { lang: q.seg(22), rund: q.seg(12), kappen: true });
      }
      var schliessMat = aus(H.glas({ farbe: '#7fcf4f', durchsicht: 0.4, rand: 0.5, rau: 0.3, leuchten: '#3f8f2a', leuchtkraft: 0.3 }));
      schliessMat.morphTargets = true; schliessMat.morphNormals = true;
      var schliess = [];
      for (i = 0; i < 2; i++) {
        var seite = i ? 1 : -1, zu = schliessForm(seite, 0.004), offen = schliessForm(seite, S.weit);
        zu.morphAttributes.position = [offen.attributes.position.clone()]; zu.morphAttributes.normal = [offen.attributes.normal.clone()];
        offen.dispose();
        var sm = new T.Mesh(zu, schliessMat); sm.renderOrder = 3; sm.frustumCulled = false; g.add(sm); schliess.push(sm);
      }
      /** Die Blattgruenkoerper der Schliesszellen wandern mit der Kruemmung. Aufgerufen nur, wenn sich die Weite aendert. */
      function setzeSchliessGruen(weit) {
        var n, s, seite;
        for (n = 0; n < 12; n++) {
          seite = n < 6 ? -1 : 1; s = 0.17 + (n % 6) * 0.132;
          dummy.position.set(S.x + seite * (S.dick * 0.96 + weit * Math.sin(Math.PI * s) + (n % 2 ? 0.025 : -0.02)), S.y + (n % 3 - 1) * 0.03, S.z + (s - 0.5) * S.lang);
          dummy.rotation.set(0, 0, Math.PI / 2 + n); dummy.scale.setScalar(0.055); dummy.updateMatrix();
          gruen.setMatrixAt(gruenFest + n, dummy.matrix);
        }
        gruen.instanceMatrix.needsUpdate = true;
      }
      for (i = 0; i < 12; i++) { fc.setRGB(0.85, 1, 0.8); gruen.setColorAt(gruenFest + i, fc); }
      setzeSchliessGruen(0); gruen.instanceColor.needsUpdate = true;

      /* ---------- 9 · Stroeme ---------- */
      var gr = 0.05;                                              // Grundgroesse der Teilchen
      /* Licht: faellt schraeg von oben ein und endet in einem Blattgruenkoerper */
      var lichtWege = [], lz = H.zufall(77);
      for (i = 0; i < 18; i++) {
        var tx = -1.1 + (i % 9) * 0.275 + (lz() - 0.5) * 0.1, tz = 0.3 + lz() * 0.42, ty = i >= 16 ? -0.25 - lz() * 0.2 : 0.12 + lz() * 0.48;
        if (Math.abs(tx - M.ader.x) < 0.4 && ty < 0.25) ty = 0.4;
        lichtWege.push(new T.LineCurve3(V(tx + (2.0 - ty) * 0.26, 2.0, tz + (2.0 - ty) * 0.09), V(tx, ty, tz)));
      }
      var sLicht = H.strom({ stoff: 'licht', bahn: lichtWege, n: 30, tempo: 1.7, streuung: 0.012, groesse: 0.22, ende: 0.1, samen: 5 });
      /* CO₂ kommt durch den Spalt herein, O₂ geht hinaus; beide wandern ungeordnet (Diffusion), darum das Zittern */
      var sCO2 = H.strom({ stoff: 'co2', bahn: wegeCO2.map(function (p) { return H.bahn(p); }), n: 38, tempo: 0.3, streuung: 0.05, zittern: 0.035, groesse: gr * 0.86, samen: 11 });
      var sO2 = H.strom({ stoff: 'o2', bahn: wegeO2.map(function (p) { return H.bahn(p); }), n: 38, tempo: 0.3, streuung: 0.05, zittern: 0.035, groesse: gr, samen: 13 });
      /* nachts: nur Atmung — wenig O₂ hinein, wenig CO₂ hinaus */
      var sO2Nacht = H.strom({ stoff: 'o2', bahn: [H.bahn(wegeCO2[0]), H.bahn(wegeCO2[2]), H.bahn(wegeCO2[4])], n: 9, tempo: 0.17, streuung: 0.05, zittern: 0.03, groesse: gr, samen: 17, staerke: 0 });
      var sCO2Nacht = H.strom({ stoff: 'co2', bahn: [H.bahn(wegeO2[0]), H.bahn(wegeO2[2]), H.bahn(wegeO2[4])], n: 9, tempo: 0.17, streuung: 0.05, zittern: 0.03, groesse: gr * 0.86, samen: 19, staerke: 0 });
      /* Wasser: steigt im Holzteil, geht zu den Zellen, ein Teil verdunstet durch den Spalt */
      var holzWege = [];
      for (i = 0; i < 4; i++) holzWege.push(new T.LineCurve3(V(Ad.x + holzOrte[i][0], Ad.y + holzOrte[i][1], M.hinten + 0.1), V(Ad.x + holzOrte[i][0], Ad.y + holzOrte[i][1], M.vorn - 0.02)));
      var sWasser = H.strom({ stoff: 'wasser', bahn: holzWege, n: 40, tempo: 0.42, streuung: 0.02, groesse: gr * 0.72, ende: 0.08, samen: 23 });
      var sWasserZelle = H.strom({ stoff: 'wasser', bahn: [H.bahn([V(Ad.x + 0.02, Ad.y + 0.12, 0.6), V(-0.3, 0.02, 0.62), V(-0.16, 0.2, 0.66), V(-0.1, 0.42, 0.66)]), H.bahn([V(Ad.x + 0.15, Ad.y + 0.08, 0.5), V(-0.16, -0.2, 0.55), V(0.1, -0.2, 0.6), V(0.26, 0.05, 0.64), V(0.28, 0.36, 0.66)])], n: 12, tempo: 0.2, streuung: 0.02, groesse: gr * 0.72, samen: 29 });
      var sDampf = H.strom({ stoff: 'wasser', bahn: H.bahn(wegDampf), n: 16, tempo: 0.3, streuung: 0.05, zittern: 0.03, groesse: gr * 0.72, samen: 31 });
      /* Zucker: aus den Zellen in den Siebteil und dort aus dem Blatt hinaus (Richtung Blattstiel) */
      var zWege = [
        H.bahn([V(-0.06, 0.36, 0.66), V(-0.2, 0.06, 0.64), V(Ad.x + 0.3, Ad.y - 0.02, 0.62), V(Ad.x + 0.085, Ad.y - 0.13, 0.55), V(Ad.x + 0.085, Ad.y - 0.13, -0.3), V(Ad.x + 0.085, Ad.y - 0.13, M.hinten + 0.1)]),
        H.bahn([V(-1.12, 0.36, 0.64), V(-1.04, 0.04, 0.62), V(Ad.x - 0.3, Ad.y - 0.04, 0.6), V(Ad.x - 0.085, Ad.y - 0.13, 0.5), V(Ad.x - 0.085, Ad.y - 0.13, -0.3), V(Ad.x - 0.085, Ad.y - 0.13, M.hinten + 0.1)]),
        H.bahn([V(0.1, -0.36, 0.6), V(-0.14, -0.42, 0.6), V(Ad.x + 0.2, Ad.y - 0.14, 0.55), V(Ad.x, Ad.y - 0.14, 0.4), V(Ad.x, Ad.y - 0.14, -0.4), V(Ad.x, Ad.y - 0.14, M.hinten + 0.1)])
      ];
      var sZucker = H.strom({ stoff: 'zucker', bahn: zWege, n: 24, tempo: 0.24, streuung: 0.018, groesse: gr * 1.05, samen: 37 });
      var stroeme = [sLicht, sCO2, sO2, sO2Nacht, sCO2Nacht, sWasser, sWasserZelle, sDampf, sZucker];
      for (i = 0; i < stroeme.length; i++) g.add(stroeme[i].objekt);

      /* ---------- 10 · Zustand: Ziele setzen, im Bild weich nachfuehren ---------- */
      var Zs = { weit: 1, weitZiel: 1, tag: 1, tagZiel: 1, weitGesetzt: -1 };
      /* Gewebe, das von innen leuchtet (durchscheinendes Licht): nachts fast aus. [Material, Leuchtkraft am Tag] */
      var leuchter = [palMat, schwMat, scheideMat, holzMat, siebMat, schliessMat].map(function (m) { return [m, m.emissiveIntensity]; });
      /** Die EINE Stelle, an der Tageszeit und Trockenheit wirken. */
      function lage(melden) {
        var nacht = w.regler.zeit === 'nacht', trocken = !!w.regler.trocken;
        Zs.tagZiel = nacht ? 0 : 1;
        Zs.weitZiel = nacht ? 0.08 : (trocken ? 0.05 : 1);                     // nachts und bei Trockenheit: Spalt (fast) zu
        sLicht.staerke = nacht ? 0 : 1;
        sCO2.staerke = nacht ? 0 : (trocken ? 0.12 : 1);                       // der Nachschub stockt
        sO2.staerke = nacht ? 0 : (trocken ? 0.18 : 1);
        sO2Nacht.staerke = nacht ? (trocken ? 0.5 : 1) : 0;
        sCO2Nacht.staerke = nacht ? (trocken ? 0.5 : 1) : 0;
        sWasser.staerke = nacht || trocken ? 0.35 : 1; sWasser.tempo = nacht || trocken ? 0.14 : 0.42;
        sWasserZelle.staerke = nacht ? 0.3 : (trocken ? 0.4 : 1);
        sDampf.staerke = nacht || trocken ? 0.07 : 1;                          // kaum Verdunstung bei geschlossenem Spalt
        sZucker.staerke = nacht ? 0.45 : (trocken ? 0.35 : 1);                 // nachts fliesst Zucker aus dem Staerkevorrat weiter
        w.stimmung(nacht ? { hell: 0.3, ton: '#86a4e6' } : { hell: 1 });
        if (melden) w.sag(trocken && melden === 'trocken' ? 'bi_sag_trocken' : (nacht ? 'bi_sag_nacht' : (trocken ? 'bi_sag_trocken' : 'bi_sag_tag')));
      }

      /* ---------- 11 · Rueckgabe an den Kern ---------- */
      var ortSpalt = V(S.x, S.y - 0.02, S.z + S.lang / 2 - 0.02);
      return {
        kamera: { auf: [0, -0.04, 0.2], abstand: 4.9, winkel: 16, hoehe: 9, min: 1.5, max: 8, hoeheMin: -48, hoeheMax: 62, schwenk: 1.5 },
        stoffe: ['licht', 'co2', 'o2', 'wasser', 'zucker'],
        teile: [
          { id: 'palisade', titel: 'bi_palisade', satz: 'bi_palisade_s', mehr: 'bi_palisade_m', ort: V(0.2, 0.45, M.vorn), rang: 1, tiefer: 'zelle', hell: [palisaden],
            blick: { auf: [0.3, 0.3, 0.5], abstand: 2.6, winkel: 12, hoehe: 8 } },
          { id: 'spalt', titel: 'bi_spalt', satz: 'bi_spalt_s', mehr: 'bi_spalt_m', ort: ortSpalt, rang: 1, hell: schliess,
            blick: { auf: [S.x, S.y + 0.1, S.z], abstand: 2.3, winkel: 24, hoehe: -34 } },
          { id: 'ader', titel: 'bi_ader', satz: 'bi_ader_s', mehr: 'bi_ader_m', ort: V(Ad.x - 0.3, Ad.y + 0.24, M.vorn), rang: 1, tiefer: 'leitung', hell: [scheide, holz, sieb],
            blick: { auf: [Ad.x, Ad.y, 0.5], abstand: 2.4, winkel: -8, hoehe: 6 } },
          { id: 'schwamm', titel: 'bi_schwamm', satz: 'bi_schwamm_s', ort: V(0.02, -0.4, M.vorn - 0.05), rang: 1, hell: [schwamm],
            blick: { auf: [0.2, -0.35, 0.4], abstand: 2.6, winkel: 10, hoehe: 4 } },
          { id: 'oberhaut', titel: 'bi_oberhaut', satz: 'bi_oberhaut_s', ort: V(0.86, M.obenY, M.vorn), rang: 2, hell: [oberhaut],
            blick: { auf: [0.5, 0.7, 0.4], abstand: 2.8, winkel: 20, hoehe: 22 } },
          { id: 'wachs', titel: 'bi_wachs', satz: 'bi_wachs_s', mehr: 'bi_wachs_m', ort: V(-0.4, M.wachsY + 0.03, M.vorn - 0.1), rang: 2, hell: [wachs],
            blick: { auf: [-0.3, 0.8, 0.3], abstand: 3, winkel: -14, hoehe: 30 } },
          { id: 'luft', titel: 'bi_luft', satz: 'bi_luft_s', mehr: 'bi_luft_m', ort: V(Hh.x + 0.02, Hh.y + 0.04, Hh.z + 0.2), rang: 2,
            blick: { auf: [Hh.x, Hh.y, Hh.z], abstand: 2.2, winkel: 14, hoehe: 2 } },
          { id: 'unterhaut', titel: 'bi_unterhaut', satz: 'bi_unterhaut_s', ort: V(-0.1, M.untenY, M.vorn), rang: 2, hell: [unterhaut],
            blick: { auf: [0.2, -0.75, 0.4], abstand: 2.8, winkel: 8, hoehe: -16 } },
          { id: 'blattgruen', titel: 'bi_gruen', satz: 'bi_gruen_s', mehr: 'bi_gruen_m', ort: V(0.86, 0.2, M.vorn - 0.02), rang: 3, hell: [gruen],
            blick: { auf: [0.8, 0.3, 0.6], abstand: 1.9, winkel: 8, hoehe: 6 } },
          { id: 'holz', titel: 'bi_holz', satz: 'bi_holz_s', mehr: 'bi_holz_m', ort: V(Ad.x, Ad.y + 0.1, M.vorn + 0.01), rang: 3, hell: [holz],
            blick: { auf: [Ad.x, Ad.y + 0.05, 0.55], abstand: 1.8, winkel: -6, hoehe: 8 } },
          { id: 'sieb', titel: 'bi_sieb', satz: 'bi_sieb_s', ort: V(Ad.x + 0.085, Ad.y - 0.14, M.vorn + 0.01), rang: 3, hell: [sieb],
            blick: { auf: [Ad.x, Ad.y - 0.1, 0.55], abstand: 1.8, winkel: -6, hoehe: -4 } },
          { id: 'scheide', titel: 'bi_scheide', satz: 'bi_scheide_s', ort: V(Ad.x + Ad.r + 0.05, Ad.y - 0.02, M.vorn - 0.05), rang: 3, hell: [scheide],
            blick: { auf: [Ad.x, Ad.y, 0.5], abstand: 2.2, winkel: 4, hoehe: 4 } },
          { id: 'schliess', titel: 'bi_schliess', satz: 'bi_schliess_s', mehr: 'bi_schliess_m', ort: V(S.x + S.dick + 0.07, S.y, S.z + 0.08), rang: 3, hell: schliess, seite: [0, -1, 0.6],
            blick: { auf: [S.x, S.y, S.z], abstand: 1.75, winkel: 10, hoehe: -46 } }
        ],
        regler: [
          { id: 'zeit', titel: 'bi_r_zeit', art: 'wahl', werte: [{ id: 'tag', titel: 'bi_tag' }, { id: 'nacht', titel: 'bi_nacht' }], start: 'tag', wechsel: function () { lage('zeit'); } },
          { id: 'trocken', titel: 'bi_r_trocken', art: 'schalter', start: false, wechsel: function () { lage('trocken'); } }
        ],

        bild: function (dt, t) {
          /* Spalt: weich auf das Ziel zu, dazu ein kaum sichtbares Atmen */
          Zs.weit = H.geh(Zs.weit, Zs.weitZiel, 1.3, dt); Zs.tag = H.geh(Zs.tag, Zs.tagZiel, 2, dt);
          var weit = H.klemm(Zs.weit + Math.sin(t * 0.7) * 0.025 * Zs.weit, 0, 1);
          schliess[0].morphTargetInfluences[0] = weit; schliess[1].morphTargetInfluences[0] = weit;
          if (Math.abs(weit - Zs.weitGesetzt) > 0.004) { Zs.weitGesetzt = weit; setzeSchliessGruen(0.004 + (S.weit - 0.004) * weit); }
          gruenMat.emissiveIntensity = 0.02 + 0.1 * Zs.tag;                   // bei Licht arbeiten die Blattgruenkoerper
          for (var m = 0; m < leuchter.length; m++) leuchter[m][0].emissiveIntensity = leuchter[m][1] * (0.22 + 0.78 * Zs.tag);
          for (var n = 0; n < stroeme.length; n++) stroeme[n].takt(dt);
        },
        folge: function (stoff) { H.folge(stroeme, stoff); }
      };
    }
  });

  /* ================================================================ Texte (de · fr · it · en · es) */
  A.texte({
    bi_titel: { de: 'Im Blatt', fr: 'Dans la feuille', it: 'Dentro la foglia', en: 'Inside the leaf', es: 'Dentro de la hoja' },
    bi_satz: {
      de: 'Ein winziger Ausschnitt aus einem Laubblatt, rund 0,3 mm breit. Hier entsteht aus Licht, Wasser und CO₂ Zucker – und Sauerstoff wird frei.',
      fr: 'Un minuscule morceau de feuille, large d’environ 0,3 mm. Ici, la lumière, l’eau et le CO₂ deviennent du sucre – et de l’oxygène est libéré.',
      it: 'Un pezzetto minuscolo di foglia, largo circa 0,3 mm. Qui luce, acqua e CO₂ diventano zucchero – e si libera ossigeno.',
      en: 'A tiny piece of a leaf, about 0.3 mm wide. Here light, water and CO₂ become sugar – and oxygen is released.',
      es: 'Un trocito diminuto de hoja, de unos 0,3 mm de ancho. Aquí la luz, el agua y el CO₂ se convierten en azúcar, y se libera oxígeno.'
    },
    bi_mehr: {
      de: 'Die Teilchen sind stark vergrössert gezeichnet, damit du ihnen folgen kannst. Tippe auf einen Stoff, um nur ihn zu sehen.',
      fr: 'Les particules sont dessinées beaucoup plus grandes qu’en réalité pour que tu puisses les suivre. Touche une substance pour ne voir qu’elle.',
      it: 'Le particelle sono disegnate molto più grandi del vero, così puoi seguirle. Tocca una sostanza per vedere solo quella.',
      en: 'The particles are drawn far larger than in reality so you can follow them. Tap a substance to see only that one.',
      es: 'Las partículas están dibujadas mucho más grandes de lo que son para que puedas seguirlas. Toca una sustancia para ver solo esa.'
    },
    bi_wachs: { de: 'Wachsschicht (Kutikula)', fr: 'Couche de cire (cuticule)', it: 'Strato di cera (cuticola)', en: 'Wax layer (cuticle)', es: 'Capa de cera (cutícula)' },
    bi_wachs_s: {
      de: 'Eine dünne, wasserabweisende Schicht aus Wachs und Cutin. Sie schützt das Blatt vor dem Austrocknen.',
      fr: 'Une fine couche imperméable de cire et de cutine. Elle protège la feuille du dessèchement.',
      it: 'Uno strato sottile e idrorepellente di cera e cutina. Protegge la foglia dal disseccamento.',
      en: 'A thin, water-repellent layer of wax and cutin. It protects the leaf from drying out.',
      es: 'Una capa fina e impermeable de cera y cutina. Protege la hoja de la desecación.'
    },
    bi_wachs_m: {
      de: 'Weil kaum Wasser und Gas hindurchkommen, braucht das Blatt eigene Öffnungen: die Spaltöffnungen. Auf der Unterseite ist die Schicht meist dünner.',
      fr: 'Comme l’eau et les gaz ne la traversent presque pas, la feuille a besoin d’ouvertures : les stomates. Sur la face inférieure, la couche est généralement plus fine.',
      it: 'Poiché acqua e gas quasi non la attraversano, la foglia ha bisogno di aperture proprie: gli stomi. Sulla pagina inferiore lo strato è di solito più sottile.',
      en: 'Because hardly any water or gas gets through, the leaf needs openings of its own: the stomata. On the underside the layer is usually thinner.',
      es: 'Como el agua y los gases casi no la atraviesan, la hoja necesita aberturas propias: los estomas. En el envés la capa suele ser más fina.'
    },
    bi_oberhaut: { de: 'Obere Oberhaut (Epidermis)', fr: 'Épiderme supérieur', it: 'Epidermide superiore', en: 'Upper epidermis', es: 'Epidermis superior' },
    bi_oberhaut_s: {
      de: 'Eine Lage durchsichtiger Zellen fast ohne Blattgrün. Das Licht geht hindurch wie durch ein Fenster.',
      fr: 'Une couche de cellules transparentes presque sans chlorophylle. La lumière la traverse comme une fenêtre.',
      it: 'Uno strato di cellule trasparenti quasi senza clorofilla. La luce lo attraversa come una finestra.',
      en: 'One layer of clear cells with almost no chlorophyll. Light passes through it as through a window.',
      es: 'Una capa de células transparentes casi sin clorofila. La luz la atraviesa como una ventana.'
    },
    bi_palisade: { de: 'Palisadengewebe', fr: 'Tissu palissadique', it: 'Tessuto a palizzata', en: 'Palisade tissue', es: 'Tejido en empalizada' },
    bi_palisade_s: {
      de: 'Dicht stehende, längliche Zellen voller Blattgrünkörper. Hier läuft der grösste Teil der Fotosynthese ab.',
      fr: 'Des cellules allongées et serrées, pleines de chloroplastes. C’est ici que se fait la plus grande part de la photosynthèse.',
      it: 'Cellule allungate e fitte, piene di cloroplasti. Qui avviene la maggior parte della fotosintesi.',
      en: 'Tightly packed, elongated cells full of chloroplasts. Most of the photosynthesis happens here.',
      es: 'Células alargadas y apretadas, llenas de cloroplastos. Aquí ocurre la mayor parte de la fotosíntesis.'
    },
    bi_palisade_m: {
      de: 'Die Zellen stehen senkrecht zur Blattoberfläche, wie die Pfähle einer Palisade. Zwischen ihnen bleiben schmale Luftspalten, durch die CO₂ herankommt.',
      fr: 'Les cellules sont perpendiculaires à la surface de la feuille, comme les pieux d’une palissade. Entre elles restent d’étroits espaces d’air par où arrive le CO₂.',
      it: 'Le cellule sono perpendicolari alla superficie della foglia, come i pali di una palizzata. Tra loro restano stretti spazi d’aria da cui arriva la CO₂.',
      en: 'The cells stand at right angles to the leaf surface, like the stakes of a palisade. Narrow air gaps remain between them, through which CO₂ arrives.',
      es: 'Las células están perpendiculares a la superficie de la hoja, como las estacas de una empalizada. Entre ellas quedan estrechos espacios de aire por donde llega el CO₂.'
    },
    bi_gruen: { de: 'Blattgrünkörper', fr: 'Chloroplastes', it: 'Cloroplasti', en: 'Chloroplasts', es: 'Cloroplastos' },
    bi_gruen_s: {
      de: 'Die grünen Körperchen (Chloroplasten) fangen das Licht ein und bauen aus CO₂ und Wasser Zucker. Dabei wird Sauerstoff frei.',
      fr: 'Ces petits corps verts captent la lumière et fabriquent du sucre à partir de CO₂ et d’eau. De l’oxygène est alors libéré.',
      it: 'Questi corpuscoli verdi catturano la luce e costruiscono zucchero da CO₂ e acqua. Così si libera ossigeno.',
      en: 'These small green bodies capture light and build sugar from CO₂ and water. Oxygen is released in the process.',
      es: 'Estos corpúsculos verdes captan la luz y fabrican azúcar a partir de CO₂ y agua. Al hacerlo se libera oxígeno.'
    },
    bi_gruen_m: {
      de: 'Sie liegen auch im Schwammgewebe und in den Schliesszellen. In den übrigen Zellen der Oberhaut fehlen sie oder sind klein und selten.',
      fr: 'On les trouve aussi dans le tissu lacuneux et dans les cellules de garde. Dans les autres cellules de l’épiderme, ils manquent ou sont petits et rares.',
      it: 'Si trovano anche nel tessuto lacunoso e nelle cellule di guardia. Nelle altre cellule dell’epidermide mancano o sono piccoli e rari.',
      en: 'They are also found in the spongy tissue and in the guard cells. In the other cells of the epidermis they are missing or small and few.',
      es: 'También están en el tejido esponjoso y en las células oclusivas. En las demás células de la epidermis faltan o son pequeños y escasos.'
    },
    bi_schwamm: { de: 'Schwammgewebe', fr: 'Tissu lacuneux', it: 'Tessuto lacunoso', en: 'Spongy tissue', es: 'Tejido esponjoso' },
    bi_schwamm_s: {
      de: 'Locker liegende, unregelmässige Zellen mit weniger Blattgrünkörpern. Dazwischen liegen grosse Lufträume.',
      fr: 'Des cellules irrégulières, disposées de façon lâche, avec moins de chloroplastes. Entre elles se trouvent de grands espaces d’air.',
      it: 'Cellule irregolari, disposte in modo lasco, con meno cloroplasti. Tra loro ci sono grandi spazi d’aria.',
      en: 'Loosely arranged, irregular cells with fewer chloroplasts. Large air spaces lie between them.',
      es: 'Células irregulares y sueltas, con menos cloroplastos. Entre ellas hay grandes espacios de aire.'
    },
    bi_luft: { de: 'Lufträume', fr: 'Espaces d’air', it: 'Spazi d’aria', en: 'Air spaces', es: 'Espacios de aire' },
    bi_luft_s: {
      de: 'Durch die Räume zwischen den Zellen wandern die Gase von selbst (Diffusion): CO₂ zu den Zellen, Sauerstoff und Wasserdampf zum Spalt.',
      fr: 'Dans les espaces entre les cellules, les gaz se déplacent d’eux-mêmes (diffusion) : le CO₂ vers les cellules, l’oxygène et la vapeur d’eau vers le stomate.',
      it: 'Negli spazi tra le cellule i gas si spostano da soli (diffusione): la CO₂ verso le cellule, l’ossigeno e il vapore acqueo verso lo stoma.',
      en: 'In the spaces between the cells the gases move on their own (diffusion): CO₂ towards the cells, oxygen and water vapour towards the pore.',
      es: 'Por los espacios entre las células los gases se mueven por sí solos (difusión): el CO₂ hacia las células, el oxígeno y el vapor de agua hacia el estoma.'
    },
    bi_luft_m: {
      de: 'Die Zellwände sind feucht. An ihnen verdunstet Wasser, und CO₂ löst sich darin, bevor es in die Zelle gelangt.',
      fr: 'Les parois des cellules sont humides. L’eau s’y évapore, et le CO₂ s’y dissout avant d’entrer dans la cellule.',
      it: 'Le pareti delle cellule sono umide. Lì l’acqua evapora, e la CO₂ vi si scioglie prima di entrare nella cellula.',
      en: 'The cell walls are moist. Water evaporates from them, and CO₂ dissolves there before it enters the cell.',
      es: 'Las paredes de las células están húmedas. En ellas se evapora agua, y el CO₂ se disuelve allí antes de entrar en la célula.'
    },
    bi_ader: { de: 'Blattader (Leitbündel)', fr: 'Nervure (faisceau)', it: 'Nervatura (fascio)', en: 'Leaf vein', es: 'Nervio de la hoja' },
    bi_ader_s: {
      de: 'Die Leitung des Blattes: Sie bringt Wasser und Mineralstoffe und nimmt den Zucker mit.',
      fr: 'La conduite de la feuille : elle apporte l’eau et les minéraux et emporte le sucre.',
      it: 'La conduttura della foglia: porta acqua e minerali e porta via lo zucchero.',
      en: 'The leaf’s pipeline: it delivers water and minerals and carries the sugar away.',
      es: 'La tubería de la hoja: trae agua y minerales y se lleva el azúcar.'
    },
    bi_ader_m: {
      de: 'Oben liegt der Holzteil, unten der Siebteil. Eine Hülle aus Zellen, die Bündelscheide, umgibt beide.',
      fr: 'En haut se trouve le bois (xylème), en bas le liber (phloème). Une gaine de cellules entoure les deux.',
      it: 'In alto c’è il legno (xilema), in basso il libro (floema). Una guaina di cellule li circonda entrambi.',
      en: 'The xylem lies on top, the phloem below. A sheath of cells, the bundle sheath, surrounds both.',
      es: 'Arriba está el xilema y abajo el floema. Una vaina de células rodea a ambos.'
    },
    bi_holz: { de: 'Holzteil (Xylem)', fr: 'Bois (xylème)', it: 'Legno (xilema)', en: 'Xylem', es: 'Xilema' },
    bi_holz_s: {
      de: 'Röhren aus toten, verstärkten Zellen. In ihnen kommt Wasser mit gelösten Mineralstoffen aus der Wurzel bis ins Blatt.',
      fr: 'Des tubes faits de cellules mortes et renforcées. L’eau et les minéraux dissous y montent de la racine jusqu’à la feuille.',
      it: 'Tubi fatti di cellule morte e rinforzate. Vi sale l’acqua con i minerali disciolti, dalla radice fino alla foglia.',
      en: 'Tubes made of dead, reinforced cells. Water with dissolved minerals travels through them from the root up into the leaf.',
      es: 'Tubos de células muertas y reforzadas. Por ellos sube el agua con minerales disueltos desde la raíz hasta la hoja.'
    },
    bi_holz_m: {
      de: 'Angetrieben wird der Strom vor allem von der Verdunstung an den Blättern: Sie zieht das Wasser nach (Transpirationssog).',
      fr: 'Le courant est surtout entraîné par l’évaporation au niveau des feuilles : elle tire l’eau vers le haut (appel foliaire).',
      it: 'Il flusso è mosso soprattutto dall’evaporazione sulle foglie: questa richiama l’acqua verso l’alto (suzione traspiratoria).',
      en: 'The flow is driven mainly by evaporation from the leaves: it pulls the water upwards (transpiration pull).',
      es: 'La corriente se debe sobre todo a la evaporación en las hojas: esta tira del agua hacia arriba (succión por transpiración).'
    },
    bi_sieb: { de: 'Siebteil (Phloem)', fr: 'Liber (phloème)', it: 'Libro (floema)', en: 'Phloem', es: 'Floema' },
    bi_sieb_s: {
      de: 'Lebende Siebröhren. Sie bringen den Zucker aus dem Blatt dorthin, wo er gebraucht oder gespeichert wird: zu Wurzeln, Knospen und Früchten.',
      fr: 'Des tubes criblés vivants. Ils emportent le sucre de la feuille là où il est utilisé ou stocké : racines, bourgeons et fruits.',
      it: 'Tubi cribrosi vivi. Portano lo zucchero dalla foglia là dove serve o viene conservato: radici, gemme e frutti.',
      en: 'Living sieve tubes. They carry sugar from the leaf to where it is used or stored: roots, buds and fruits.',
      es: 'Tubos cribosos vivos. Llevan el azúcar de la hoja adonde se usa o se almacena: raíces, yemas y frutos.'
    },
    bi_scheide: { de: 'Bündelscheide', fr: 'Gaine du faisceau', it: 'Guaina del fascio', en: 'Bundle sheath', es: 'Vaina del haz' },
    bi_scheide_s: {
      de: 'Ein Ring aus Zellen um die Ader. Was hinein- und hinausgeht, muss durch diese Zellen.',
      fr: 'Un anneau de cellules autour de la nervure. Tout ce qui entre et sort doit passer par ces cellules.',
      it: 'Un anello di cellule attorno alla nervatura. Tutto ciò che entra ed esce deve passare da queste cellule.',
      en: 'A ring of cells around the vein. Whatever goes in or out has to pass through these cells.',
      es: 'Un anillo de células alrededor del nervio. Todo lo que entra y sale debe pasar por estas células.'
    },
    bi_unterhaut: { de: 'Untere Oberhaut', fr: 'Épiderme inférieur', it: 'Epidermide inferiore', en: 'Lower epidermis', es: 'Epidermis inferior' },
    bi_unterhaut_s: {
      de: 'Auch unten schützt eine Zellschicht das Blatt. Bei den meisten Laubblättern liegen hier die Spaltöffnungen.',
      fr: 'En dessous aussi, une couche de cellules protège la feuille. Sur la plupart des feuilles, c’est ici que se trouvent les stomates.',
      it: 'Anche sotto uno strato di cellule protegge la foglia. Nella maggior parte delle foglie gli stomi si trovano qui.',
      en: 'A layer of cells protects the underside too. In most broad leaves this is where the stomata are.',
      es: 'También por debajo una capa de células protege la hoja. En la mayoría de las hojas anchas aquí están los estomas.'
    },
    bi_spalt: { de: 'Spaltöffnung (Stoma)', fr: 'Stomate', it: 'Stoma', en: 'Stoma (pore)', es: 'Estoma' },
    bi_spalt_s: {
      de: 'Eine verschliessbare Pore. Durch sie kommt CO₂ herein, Sauerstoff und Wasserdampf gehen hinaus.',
      fr: 'Un pore qui peut se fermer. Le CO₂ entre par là, l’oxygène et la vapeur d’eau en sortent.',
      it: 'Un poro che si può chiudere. Da qui entra la CO₂, escono l’ossigeno e il vapore acqueo.',
      en: 'A pore that can close. CO₂ comes in through it, oxygen and water vapour go out.',
      es: 'Un poro que puede cerrarse. Por él entra el CO₂ y salen el oxígeno y el vapor de agua.'
    },
    bi_spalt_m: {
      de: 'Bei Licht und genug Wasser ist sie offen. Nachts und bei Trockenheit schliesst sie sich meist: Das Blatt spart Wasser, bekommt dann aber kaum CO₂.',
      fr: 'À la lumière et avec assez d’eau, il est ouvert. La nuit et par temps sec, il se ferme le plus souvent : la feuille économise l’eau, mais ne reçoit presque plus de CO₂.',
      it: 'Con la luce e abbastanza acqua è aperto. Di notte e con la siccità di solito si chiude: la foglia risparmia acqua, ma riceve pochissima CO₂.',
      en: 'In light and with enough water it is open. At night and in drought it usually closes: the leaf saves water but then gets hardly any CO₂.',
      es: 'Con luz y agua suficiente está abierto. De noche y con sequía suele cerrarse: la hoja ahorra agua, pero apenas recibe CO₂.'
    },
    bi_schliess: { de: 'Schliesszellen', fr: 'Cellules de garde', it: 'Cellule di guardia', en: 'Guard cells', es: 'Células oclusivas' },
    bi_schliess_s: {
      de: 'Zwei bohnenförmige Zellen. Nehmen sie Wasser auf, werden sie prall, krümmen sich und öffnen den Spalt. Geben sie Wasser ab, schliesst er sich.',
      fr: 'Deux cellules en forme de haricot. Gorgées d’eau, elles se courbent et ouvrent le pore. Quand elles perdent de l’eau, il se referme.',
      it: 'Due cellule a forma di fagiolo. Quando assorbono acqua si gonfiano, si incurvano e aprono il poro. Quando la perdono, si richiude.',
      en: 'Two bean-shaped cells. When they take up water they swell, bend and open the pore. When they lose water, it closes.',
      es: 'Dos células con forma de judía. Al absorber agua se hinchan, se curvan y abren el poro. Cuando pierden agua, se cierra.'
    },
    bi_schliess_m: {
      de: 'Meist sind sie die einzigen Zellen der Oberhaut mit gut sichtbaren Blattgrünkörpern.',
      fr: 'En général, ce sont les seules cellules de l’épiderme aux chloroplastes bien visibles.',
      it: 'Di solito sono le uniche cellule dell’epidermide con cloroplasti ben visibili.',
      en: 'They are usually the only cells of the epidermis with clearly visible chloroplasts.',
      es: 'Por lo general son las únicas células de la epidermis con cloroplastos bien visibles.'
    },
    bi_r_zeit: { de: 'Tageszeit', fr: 'Moment', it: 'Momento', en: 'Time of day', es: 'Momento' },
    bi_tag: { de: 'Tag', fr: 'Jour', it: 'Giorno', en: 'Day', es: 'Día' },
    bi_nacht: { de: 'Nacht', fr: 'Nuit', it: 'Notte', en: 'Night', es: 'Noche' },
    bi_r_trocken: { de: 'Trockenheit', fr: 'Sécheresse', it: 'Siccità', en: 'Drought', es: 'Sequía' },
    bi_sag_tag: {
      de: 'Tag: Der Spalt ist offen, die Fotosynthese läuft.', fr: 'Jour : le stomate est ouvert, la photosynthèse fonctionne.', it: 'Giorno: lo stoma è aperto, la fotosintesi è in corso.',
      en: 'Day: the pore is open, photosynthesis is running.', es: 'Día: el estoma está abierto y la fotosíntesis funciona.'
    },
    bi_sag_nacht: {
      de: 'Nacht: kein Licht, keine Fotosynthese. Die Zellen atmen weiter und brauchen etwas Sauerstoff.',
      fr: 'Nuit : pas de lumière, pas de photosynthèse. Les cellules continuent de respirer et ont besoin d’un peu d’oxygène.',
      it: 'Notte: niente luce, niente fotosintesi. Le cellule continuano a respirare e hanno bisogno di un po’ di ossigeno.',
      en: 'Night: no light, no photosynthesis. The cells keep respiring and need a little oxygen.',
      es: 'Noche: sin luz no hay fotosíntesis. Las células siguen respirando y necesitan algo de oxígeno.'
    },
    bi_sag_trocken: {
      de: 'Trockenheit: Der Spalt schliesst sich. Das Blatt spart Wasser, bekommt aber kaum noch CO₂.',
      fr: 'Sécheresse : le stomate se ferme. La feuille économise l’eau, mais ne reçoit presque plus de CO₂.',
      it: 'Siccità: lo stoma si chiude. La foglia risparmia acqua, ma non riceve quasi più CO₂.',
      en: 'Drought: the pore closes. The leaf saves water but gets hardly any CO₂.',
      es: 'Sequía: el estoma se cierra. La hoja ahorra agua, pero apenas recibe CO₂.'
    },
    bi_q1: {
      de: 'Aufbau und Stoffwechsel des Laubblatts nach gängigen Lehrbüchern der Botanik (z. B. Strasburger, Lehrbuch der Pflanzenwissenschaften; Campbell, Biologie).',
      fr: 'Structure et métabolisme de la feuille d’après les manuels courants de botanique (p. ex. Strasburger ; Campbell, Biologie).',
      it: 'Struttura e metabolismo della foglia secondo i comuni manuali di botanica (ad es. Strasburger; Campbell, Biologia).',
      en: 'Structure and metabolism of the leaf following standard botany textbooks (e.g. Strasburger; Campbell, Biology).',
      es: 'Estructura y metabolismo de la hoja según los manuales habituales de botánica (p. ej. Strasburger; Campbell, Biología).'
    },
    bi_q2: {
      de: 'Das Modell ist vereinfacht: Formen, Farben und die Grösse der Teilchen sind zur Verdeutlichung gewählt.',
      fr: 'Le modèle est simplifié : les formes, les couleurs et la taille des particules sont choisies pour la clarté.',
      it: 'Il modello è semplificato: forme, colori e dimensione delle particelle sono scelti per chiarezza.',
      en: 'The model is simplified: shapes, colours and the size of the particles are chosen for clarity.',
      es: 'El modelo está simplificado: las formas, los colores y el tamaño de las partículas se han elegido para mayor claridad.'
    }
  });
})();
