/* GreenScan · Atelier · Szene „Die Lichtreaktion" (thylakoid)
 *
 * Ein Stueck Thylakoidmembran, rund 40 nm breit, vorn geschnitten. Oben ist das Stroma, unten der Innenraum (Lumen),
 * darunter die gegenueberliegende Membran desselben Thylakoids. In der Membran sitzen die Maschinen der Lichtreaktion
 * in der Reihenfolge des Elektronenwegs: Lichtsammelkomplex · Photosystem II · Cytochrom-b6f · Photosystem I · FNR · ATP-Synthase.
 *
 * Aufbau wie in s-blatt-innen.js: Masse zuerst, dann Abschnitte, Bewegung nur in bild(), Ziele in EINER Funktion (lage).
 *
 * Der Takt: EIN Umlauf (Phase 0…1) entspricht einem Sauerstoffmolekuel:
 *   4 Lichtteilchen am PSII → 4 Elektronen aus 2 H₂O → 1 O₂ + 4 H⁺ im Lumen
 *   je 2 Elektronen + 2 H⁺ (aus dem Stroma) reisen mit einem Plastochinon zum b6f-Komplex; die H⁺ gehen ins Lumen
 *   je 1 Elektron traegt ein Plastocyanin zum PSI; 4 Lichtteilchen am PSI; je 1 Elektron auf ein Ferredoxin
 *   2 Elektronen + H⁺ + NADP⁺ → NADPH (zweimal je Umlauf)
 * Die Protonen im Lumen sind ein Vorrat: Er fuellt sich mit dem Takt und leert sich durch die ATP-Synthase. Jedes Proton
 * dreht den Ring um einen von 14 Schritten, alle 120° verlaesst ein ATP den Kopf. Ohne Licht steht der Takt, der Vorrat
 * laeuft leer, die Synthase laeuft aus.
 *
 * Vereinfacht (steht im Text `th_mehr`): Farben gewaehlt, Teilchen zu gross, Maschinen zu nah beisammen (PSII sitzt in
 * Wirklichkeit vor allem in den Stapeln, PSI und ATP-Synthase an den freien Membranen); der Q-Zyklus des b6f-Komplexes
 * (er verdoppelt die gepumpten Protonen) ist weggelassen.
 */
(function () {
  'use strict';
  var A = window.GSAtelier;
  if (!A) return;

  A.szene({
    id: 'thylakoid', reihe: 'pflanze', breite: 4e-8, eltern: 'chloroplast', flaechen: ['gewebe'],
    titel: 'th_titel', satz: 'th_satz', mehr: 'th_mehr', quellen: ['th_q1', 'th_q2', 'th_q3'],

    baue: function (w) {
      var T = w.THREE, H = w.H, q = w.q, i, j, k;
      var g = new T.Group(); w.gruppe.add(g);                  // eigene Gruppe: sie faehrt je Schritt an die richtige Stelle (Abschnitt 10)

      /* ---------- 1 · Masse (1 Einheit ≈ 6 nm) ---------- */
      var M = {
        vorn: 0.5, hinten: -3.9, links: -3.7, rechts: 4.1,     // die obere Membran; vorn ist sie geschnitten
        halb: 0.27, kopf: 0.092,                               // Abstand Kopfmitte–Membranmitte, Radius eines Lipidkopfs
        zf: 0.62,                                              // hier, knapp vor der Schnittflaeche, laufen die sichtbaren Wege
        psii: { x: -1.6, z: 0.12 }, lhc: { x: -2.62, z: 0.14 }, b6f: { x: -0.02, z: 0.18 }, psi: { x: 1.16, z: 0.12 },
        fnr: { x: 1.96, z: 0.25 }, syn: { x: 2.95, z: 0.02, ring: 0.36, kopfY: 1.55, kopfR: 0.62 }
      };
      var RAND = { mitte: [0.2, -1.2], halb: [2.9, 1.5], weich: 1.0 };
      var RANDU = { mitte: [0.2, -0.3], halb: [2.9, 0.35], weich: 0.85 };
      function ym(x, z) { return 0.3 + 0.09 * Math.sin(x * 0.75 + 0.4) + 0.05 * Math.sin(z * 1.5 + x * 0.4); }     // Mitte der oberen Membran
      function yu(x, z) { return -1.82 + 0.07 * Math.sin(x * 0.7 + 2.2) + 0.05 * Math.sin(z * 1.3 + 1.0); }      // Mitte der unteren
      function V(x, y, z) { return new T.Vector3(x, y, z); }
      var seg = [[6, 4], [9, 6], [12, 9]][q.stufe];           // Feinheit eines Eiweissklumpens
      var yP = ym(M.psii.x, M.psii.z), yB = ym(M.b6f.x, M.b6f.z), yI = ym(M.psi.x, M.psi.z), yF = ym(M.fnr.x, M.fnr.z), yS = ym(M.syn.x, M.syn.z), yL = ym(M.lhc.x, M.lhc.z);

      /* ---------- 2 · Bausteine ---------- */
      /** Eiweisskoerper aus ueberlappenden, verbeulten Kugeln: [x, y, z, rx, ry, rz, ton?]. `ton` faerbt gegenueber der Materialfarbe. */
      function klumpen(liste, samen, fein) {
        var teile = [], n, e, geo, c = new T.Color();
        for (n = 0; n < liste.length; n++) {
          e = liste[n];
          geo = new T.SphereGeometry(1, fein ? fein[0] : seg[0], fein ? fein[1] : seg[1]);
          H.verforme(geo, 0.16, 1.9, samen + n * 3);
          H.lege(geo, e[0], e[1], e[2], e[3], e[4], e[5], 0, (samen + n) * 1.7, 0);
          if (e[6]) c.set(e[6]); else c.setRGB(1, 1, 1);
          (function (cr, cg, cb, yy, ry, selbst) {
            H.faerbe(geo, function (x, y, z, f) {
              var s = 0.84 + 0.16 * H.klemm((y - yy) / ry * 0.5 + 0.5, 0, 1) + 0.07 * H.rausch(x * 9, y * 9, z * 9), m, o, dx, dy, dz, d, nah = 9;
              for (m = 0; m < liste.length; m++) {                      // in den Furchen zwischen zwei Kugeln ist es dunkler: das gibt dem Koerper Tiefe
                if (m === selbst) continue; o = liste[m]; dx = (x - o[0]) / o[3]; dy = (y - o[1]) / o[4]; dz = (z - o[2]) / o[5]; d = dx * dx + dy * dy + dz * dz; if (d < nah) nah = d;
              }
              s *= 0.5 + 0.5 * H.klemm((Math.sqrt(nah) - 0.95) / 0.4, 0, 1);
              f.setRGB(cr * s, cg * s, cb * s);
            });
          })(c.r, c.g, c.b, e[1], e[4], n);
          teile.push(geo);
        }
        return H.zusammen(teile);
      }
      function eiweiss(farbe, glanz) { return H.haut({ art: 'gewebe', mass: [8, 5], relief: 0.01, farbe: farbe, rau: 0.8, ecken: true, glanz: glanz === undefined ? 0.22 : glanz }); }
      /** Verhaeltnis zweier Farben als Ton fuer `klumpen` (Material hat die Grundfarbe, die Ecken tragen die Abweichung). */
      function ton(farbe, grund) { var a = new T.Color(farbe), b = new T.Color(grund); return new T.Color(a.r / Math.max(0.02, b.r), a.g / Math.max(0.02, b.g), a.b / Math.max(0.02, b.b)); }
      /** Punkte einer Bahn als Tabelle; `lies` schreibt den Ort nach px/py/pz (legt nichts an). */
      function tafel(punkte, K) {
        K = K || 20; var kurve = H.bahn(punkte), a = new Float32Array((K + 1) * 3), v = new T.Vector3(), n;
        for (n = 0; n <= K; n++) { kurve.getPointAt(n / K, v); a[n * 3] = v.x; a[n * 3 + 1] = v.y; a[n * 3 + 2] = v.z; }
        return a;
      }
      var px = 0, py = 0, pz = 0;
      function lies(tab, u) {
        var K = tab.length / 3 - 1, f, n, o;
        u = u < 0 ? 0 : (u > 1 ? 1 : u); f = u * K; n = Math.floor(f); if (n >= K) n = K - 1; f -= n; o = n * 3;
        px = tab[o] + (tab[o + 3] - tab[o]) * f; py = tab[o + 1] + (tab[o + 4] - tab[o + 1]) * f; pz = tab[o + 2] + (tab[o + 5] - tab[o + 2]) * f;
      }
      function st(x, a, b) { return x <= a ? 0 : (x >= b ? 1 : (x - a) / (b - a)); }       // Abschnitt a…b als 0…1
      function gl(x, a, b) { return H.gleiten(st(x, a, b)); }
      function mod1(x) { return x - Math.floor(x); }

      /* ---------- 3 · Die Doppelschicht: jedes Lipid ein Kopf mit zwei Schwaenzen, alle in EINEM Zeichenaufruf ---------- */
      var schritt = [0.262, 0.218, 0.192][q.stufe];
      var frei = [                                                     // hier sitzt ein Eiweiss: [x, z, rx, rz] — obere Membran
        [M.psii.x, M.psii.z, 0.74, 0.56], [M.lhc.x, M.lhc.z, 0.44, 0.46], [M.b6f.x, M.b6f.z, 0.52, 0.44], [M.psi.x, M.psi.z - 0.2, 0.8, 0.66],
        [M.syn.x, M.syn.z, 0.44, 0.44], [M.syn.x - 0.36, M.syn.z + 0.34, 0.24, 0.24]
      ];
      var HINTEN = [                                                   // weitere Komplexe im Hintergrund: [Art, x, z]
        ['lhc', -2.3, -1.15], ['psii', -0.75, -1.5], ['lhc', 0.62, -1.0], ['psi', 1.6, -1.55], ['b6f', 2.9, -1.8], ['lhc', -1.9, -2.3], ['psii', 0.5, -2.7],
        ['psi', -3.0, -1.9], ['lhc', 2.0, -2.6], ['syn', -1.5, -3.4], ['lhc', 3.4, -0.9], ['psii', 2.6, -3.3], ['lhc', -2.6, -3.3], ['b6f', 1.2, -3.6]
      ];
      for (i = 0; i < HINTEN.length; i++) frei.push([HINTEN[i][1], HINTEN[i][2], HINTEN[i][0] === 'psii' ? 0.72 : 0.46, HINTEN[i][0] === 'psii' ? 0.48 : 0.44]);
      var freiU = [[0.35, -0.8, 0.66, 0.5], [-2.7, -0.75, 0.46, 0.42]];   // untere Membran
      function besetzt(liste, x, z) { for (var n = 0; n < liste.length; n++) { var e = liste[n], dx = (x - e[0]) / e[2], dz = (z - e[1]) / e[3]; if (dx * dx + dz * dz < 1) return true; } return false; }
      var lipidGeo = (function () {
        var kopf = q.stufe === 2 ? new T.SphereGeometry(M.kopf, 6, 4) : (q.stufe === 1 ? new T.SphereGeometry(M.kopf, 5, 3) : new T.IcosahedronGeometry(M.kopf * 1.04, 0));
        H.faerbe(kopf, function (x, y, z, f) { var s = 0.9 + 0.1 * (y / M.kopf); f.setRGB(s, s, s); });
        var teile = [kopf], s, lang = M.halb - 0.012;
        for (s = -1; s <= 1; s += 2) {
          var bahn = H.bahn([[s * 0.026, -0.05, 0], [s * 0.05, -lang * 0.45, s * 0.022], [s * 0.022, -lang * 0.75, -s * 0.02], [s * 0.04, -lang, s * 0.012]]);
          var schwanz = H.rohr(bahn, function (u) { return 0.026 - 0.008 * u; }, { lang: q.stufe === 2 ? 3 : (q.stufe === 1 ? 2 : 1), rund: 3, kappen: false });
          H.faerbe(schwanz, function (x, y, z, f) { var d = H.klemm(-y / lang, 0, 1); f.setRGB(1.36 - 0.3 * d, 0.96 - 0.22 * d, 0.5 - 0.1 * d); });   // Schwaenze: honigfarben, zur Mitte dunkler
          teile.push(schwanz);
        }
        return H.zusammen(teile);
      })();
      var lipidMat = H.haut({ art: null, farbe: '#86927a', rau: 0.7, ecken: true, glanz: 0.18 });
      var lipidOrte = [], lz = H.zufall(31);
      /** Sammelt die Lipide einer Membran: Sechseckraster, oben und unten je ein Blatt. */
      function schicht(yfn, x0, x1, zVorn, zHinten, lochliste, rand) {
        var zeile = 0, z, x, versatz, mass, y;
        for (z = zVorn; z > zHinten; z -= schritt * 0.866, zeile++) {
          versatz = (zeile % 2) * schritt * 0.5;
          for (x = x0 + versatz; x < x1; x += schritt) {
            var xx = x + (lz() - 0.5) * schritt * 0.22, zz = zeile === 0 ? z : z + (lz() - 0.5) * schritt * 0.22;
            if (besetzt(lochliste, xx, zz)) { lz(); lz(); continue; }
            mass = H.randMass(rand, xx, zz); if (mass < 0.42) continue;
            y = yfn(xx, zz);
            lipidOrte.push([xx, y + M.halb, zz, mass, 0], [xx + schritt * 0.3, y - M.halb, zz - schritt * 0.2, mass, 1]);
          }
        }
      }
      schicht(ym, M.links, M.rechts, M.vorn, M.hinten, frei, RAND);
      var lipidOben = lipidOrte.length;
      schicht(yu, M.links + 0.3, M.rechts - 0.3, M.vorn, -1.35, freiU, RANDU);
      var lipide = new T.InstancedMesh(lipidGeo, lipidMat, lipidOrte.length), dummy = new T.Object3D(), fc = new T.Color();
      var lipidY = new Float32Array(lipidOrte.length), lipidPh = new Float32Array(lipidOrte.length);
      for (i = 0; i < lipidOrte.length; i++) {
        var lo = lipidOrte[i];
        dummy.position.set(lo[0], lo[1], lo[2]);
        dummy.rotation.set((lo[4] ? Math.PI : 0) + (lz() - 0.5) * 0.3, lz() * 6.28, (lz() - 0.5) * 0.3);
        dummy.scale.setScalar(lo[3] * (0.94 + lz() * 0.12)); dummy.updateMatrix(); lipide.setMatrixAt(i, dummy.matrix);
        var lf = 0.86 + lz() * 0.2, tief = i >= lipidOben ? 0.55 : 1;                   // die untere Membran liegt im Schatten der oberen
        fc.setRGB(lf * tief, lf * tief * (0.97 + lz() * 0.05), lf * tief * (0.92 + lz() * 0.1)); lipide.setColorAt(i, fc);
        lipidY[i] = lo[1]; lipidPh[i] = lo[0] * 1.3 + lo[2] * 0.9;
      }
      lipide.frustumCulled = false; lipide.instanceMatrix.setUsage(T.DynamicDrawUsage); g.add(lipide);
      lipidOrte = null;

      /* ---------- 4 · Die Maschinen ---------- */
      var F = {                                                         // Farben (gewaehlt, siehe th_mehr)
        psii: '#0e6026', kappe: '#3f9a6c', lhc: '#5f9008', b6f: '#842e26', b6fHell: '#b06046', psi: '#065a6a', lhci: '#3a8a7a',
        pc: '#1f5ac8', fd: '#9c441e', fnr: '#c89614', chinon: '#d49a16', ring: '#34428e', achse: '#cdb87c', stator: '#205668', alpha: '#3c4e9a', beta: '#7a58b4', mangan: '#c79bff'
      };
      function stelle(geo, mat, x, y, z) { var m = new T.Mesh(geo, mat); m.position.set(x, y, z); g.add(m); return m; }

      /* Photosystem II: Kern in der Membran, Kappe zum Lumen hin (dort wird Wasser gespalten) */
      var matPsii = eiweiss(F.psii), tk = ton(F.kappe, F.psii);
      var psii = stelle(klumpen([
        [-0.36, 0, 0, 0.4, 0.4, 0.4], [0.34, 0.02, -0.02, 0.42, 0.4, 0.42], [0, -0.02, -0.3, 0.42, 0.38, 0.34], [0, 0.04, 0.1, 0.3, 0.37, 0.3],
        [-0.4, 0.4, 0, 0.2, 0.1, 0.22], [0.36, 0.42, -0.05, 0.24, 0.1, 0.22],
        [-0.36, -0.56, 0.0, 0.32, 0.26, 0.3, tk], [0.28, -0.54, -0.04, 0.3, 0.25, 0.28, tk], [-0.02, -0.76, 0.04, 0.22, 0.17, 0.22, tk], [0.52, -0.4, -0.12, 0.18, 0.16, 0.18, tk]
      ], 11), matPsii, M.psii.x, yP, M.psii.z);
      /* Mangan-Gruppe: vier Mangan, ein Calcium — sichtbar an der Schnittseite */
      var matMn = H.haut({ art: null, farbe: '#8a5ed8', rau: 0.4, leuchten: '#6a3ec8', leuchtkraft: 0.4 });
      var mnOrt = V(M.psii.x - 0.12, yP - 0.36, M.zf - 0.06);
      var mnTeile = [], mnP = [[0, 0, 0], [0.07, 0.05, 0.01], [-0.06, 0.06, 0.02], [0.01, 0.11, 0], [0.09, -0.04, 0.02]];
      for (i = 0; i < mnP.length; i++) mnTeile.push(H.lege(new T.SphereGeometry(i === 4 ? 0.036 : 0.046, 8, 6), mnP[i][0], mnP[i][1], mnP[i][2]));
      var mangan = stelle(H.zusammen(mnTeile), matMn, mnOrt.x - 0.02, mnOrt.y - 0.04, mnOrt.z);

      /* Lichtsammelkomplex: drei gleiche Teile (Trimer), dicht am Photosystem II */
      var matLhc = eiweiss(F.lhc);
      function trimer(dreh) {
        var l = [], n, a;
        for (n = 0; n < 3; n++) { a = dreh + n * Math.PI * 2 / 3; l.push([Math.sin(a) * 0.23, 0, Math.cos(a) * 0.23, 0.25, 0.375, 0.25], [Math.sin(a) * 0.2, 0.37, Math.cos(a) * 0.2, 0.12, 0.06, 0.12]); }
        return l;
      }
      var lhc = stelle(klumpen(trimer(Math.PI), 23), matLhc, M.lhc.x, yL, M.lhc.z);

      /* Cytochrom-b6f: zwei gleiche Haelften, zum Lumen hin zwei Koepfe */
      var matB6f = eiweiss(F.b6f), tb = ton(F.b6fHell, F.b6f);
      var b6f = stelle(klumpen([
        [-0.25, 0, 0, 0.3, 0.39, 0.32], [0.25, 0, 0, 0.3, 0.39, 0.32], [0, 0.02, -0.22, 0.3, 0.37, 0.26], [0, 0.4, 0, 0.26, 0.08, 0.24],
        [-0.3, -0.52, 0.04, 0.2, 0.27, 0.2, tb], [0.3, -0.52, 0, 0.2, 0.27, 0.2, tb], [0, -0.42, 0.02, 0.17, 0.15, 0.17, tb]
      ], 37), matB6f, M.b6f.x, yB, M.b6f.z);

      /* Photosystem I mit seinem Antennenguertel; zum Stroma hin ein Aufbau, an dem Ferredoxin andockt */
      var matPsi = eiweiss(F.psi), ti = ton(F.lhci, F.psi);
      var psi = stelle(klumpen([
        [-0.34, 0, 0, 0.4, 0.39, 0.4], [0.34, 0, 0, 0.4, 0.39, 0.4], [0, 0, -0.3, 0.42, 0.38, 0.34],
        [0.05, 0.46, 0.04, 0.4, 0.2, 0.3], [0.3, 0.57, 0, 0.2, 0.16, 0.2], [-0.25, 0.5, -0.05, 0.2, 0.14, 0.2], [0, -0.38, 0.05, 0.3, 0.1, 0.26],
        [-0.68, 0, -0.2, 0.2, 0.37, 0.22, ti], [-0.52, 0, -0.54, 0.2, 0.37, 0.2, ti], [-0.1, 0, -0.68, 0.22, 0.37, 0.2, ti], [0.32, 0, -0.64, 0.2, 0.37, 0.2, ti]
      ], 53), matPsi, M.psi.x, yI, M.psi.z);

      /* FNR sitzt aussen auf der Membran */
      var matFnr = eiweiss(F.fnr);
      var fnr = stelle(klumpen([[-0.1, 0.57, 0, 0.2, 0.2, 0.2], [0.14, 0.62, 0.02, 0.2, 0.22, 0.2], [0.02, 0.42, -0.05, 0.14, 0.1, 0.14]], 71), matFnr, M.fnr.x, yF, M.fnr.z);

      /* Bewegliche Traeger: zwei Plastochinone (in der Membran), zwei Plastocyanine (im Lumen), zwei Ferredoxine (im Stroma) */
      var matPc = eiweiss(F.pc), matFd = eiweiss(F.fd), matPq = H.haut({ art: null, farbe: F.chinon, rau: 0.45, leuchten: '#7a4a00', leuchtkraft: 0.3 });
      var geoPc = klumpen([[0, 0, 0, 0.15, 0.19, 0.15], [0.06, 0.12, 0.03, 0.1, 0.09, 0.1]], 81), geoFd = klumpen([[0, 0, 0, 0.15, 0.13, 0.14], [-0.07, -0.07, 0.02, 0.09, 0.08, 0.09]], 87);
      var geoPq = (function () {                                      // Ringkopf mit langem, fettloeslichem Schwanz
        var kopf = H.lege(new T.SphereGeometry(0.062, 8, 6), 0, 0, 0, 1.25, 1, 0.8);
        var schwanz = H.rohr(H.bahn([[-0.05, 0, 0], [-0.12, 0.035, 0.01], [-0.2, -0.03, 0], [-0.28, 0.03, -0.01], [-0.35, -0.01, 0]]), function (u) { return 0.022 - 0.01 * u; }, { lang: 8, rund: 5 });
        return H.zusammen([kopf, schwanz]);
      })();
      var pc = [stelle(geoPc, matPc, 0, 0, 0), stelle(geoPc, matPc, 0, 0, 0)], fd = [stelle(geoFd, matFd, 0, 0, 0), stelle(geoFd, matFd, 0, 0, 0)], pq = [stelle(geoPq, matPq, 0, 0, 0), stelle(geoPq, matPq, 0, 0, 0)];

      /* ATP-Synthase: Ring und Achse drehen sich (Rotor), Kopf und Seitenarm stehen still */
      var Sy = M.syn, matRing = eiweiss(F.ring), matAchse = eiweiss(F.achse), matStator = eiweiss(F.stator), matKopf = eiweiss(F.beta);
      var rotor = new T.Group(); rotor.position.set(Sy.x, yS, Sy.z); g.add(rotor);
      var ringTeile = [];
      for (i = 0; i < 14; i++) {                                        // 14 gleiche Bausteine (c-Ring des Chloroplasten)
        var ra = i / 14 * Math.PI * 2, stab = H.kapsel(0.088, 0.74, q.seg(8), 3);
        H.faerbe(stab, i % 2 ? '#ffffff' : '#dfe3f5');
        ringTeile.push(H.lege(stab, Math.cos(ra) * Sy.ring, 0, Math.sin(ra) * Sy.ring, 1, 1, 1, Math.sin(ra) * 0.07, 0, -Math.cos(ra) * 0.07));
      }
      var pfropf = new T.CylinderGeometry(Sy.ring - 0.07, Sy.ring - 0.07, 0.5, q.seg(14), 1); H.faerbe(pfropf, '#b9b08a'); ringTeile.push(pfropf);   // Lipide fuellen die Mitte des Rings
      var ring = new T.Mesh(H.zusammen(ringTeile), matRing); rotor.add(ring);
      var achse = new T.Mesh(klumpen([                                  // schief und unrund: so sieht man, dass sie sich dreht
        [0.02, 0.46, 0, 0.2, 0.16, 0.2], [0.05, 0.72, 0.03, 0.13, 0.2, 0.12], [-0.03, 1.02, -0.02, 0.12, 0.22, 0.13], [0.04, 1.36, 0.02, 0.11, 0.24, 0.11], [-0.02, 1.7, 0, 0.1, 0.22, 0.1],
        [0.2, 0.52, 0.08, 0.15, 0.12, 0.13, '#f0c8a0']
      ], 97), matAchse); rotor.add(achse);
      /* Stator: a-Baustein neben dem Ring (durch ihn treten die Protonen ein und aus), Seitenarm bis auf den Kopf */
      var ax = -0.36, az = 0.34;
      var statorTeile = [klumpen([[ax, 0, az, 0.2, 0.4, 0.19], [ax - 0.06, 0.05, az - 0.12, 0.16, 0.36, 0.15]], 101)];
      var arm = H.rohr(H.bahn([[ax - 0.05, 0.3, az + 0.02], [-0.6, 0.75, 0.36], [-0.72, 1.4, 0.3], [-0.6, 2.0, 0.2], [-0.22, 2.2, 0.06]]), function (u) { return 0.058 - 0.012 * u; }, { lang: q.seg(22), rund: q.seg(7) });
      H.faerbe(arm, '#ffffff'); statorTeile.push(arm);
      statorTeile.push(klumpen([[0, 2.2, 0, 0.3, 0.12, 0.28]], 107));
      var stator = stelle(H.zusammen(statorTeile), matStator, Sy.x, yS, Sy.z);
      /* Kopf: sechs Teile im Kreis, abwechselnd alpha und beta. Die drei beta-Teile arbeiten nacheinander (darum einzeln beweglich). */
      var lappenGeo = klumpen([[0, 0, 0, 0.3, 0.48, 0.25], [0, 0.3, 0.02, 0.22, 0.2, 0.2], [0, -0.32, 0.04, 0.2, 0.16, 0.18]], 113);
      var kopf = new T.InstancedMesh(lappenGeo, matKopf, 6);
      var kopfOrt = V(Sy.x, yS + Sy.kopfY, Sy.z);
      function setzeKopf(drehung) {
        for (var n = 0; n < 6; n++) {
          var a = n / 6 * Math.PI * 2 + 0.52, beta = n % 2 === 1, auf = beta ? 1 + 0.07 * Math.sin(drehung - (n - 1) / 2 * Math.PI * 2 / 3) : 1;
          dummy.position.set(kopfOrt.x + Math.sin(a) * 0.36 * auf, kopfOrt.y, kopfOrt.z + Math.cos(a) * 0.36 * auf);
          dummy.rotation.set(0, a, 0); dummy.scale.set(1.02, 1, 1); dummy.updateMatrix(); kopf.setMatrixAt(n, dummy.matrix);
        }
        kopf.instanceMatrix.needsUpdate = true;
      }
      for (i = 0; i < 6; i++) { if (i % 2) fc.setRGB(1, 1, 1); else fc.copy(ton(F.alpha, F.beta)); kopf.setColorAt(i, fc); }
      kopf.instanceColor.needsUpdate = true; kopf.frustumCulled = false; setzeKopf(0); g.add(kopf);

      /* Im Hintergrund: weitere Komplexe, die Membran ist dicht besetzt (ein Netz, blasser) */
      var grob = [[5, 3], [6, 4], [8, 6]][q.stufe], hint = [];
      var ARTEN = {
        lhc: function (n) { return trimer(n * 1.3).map(function (e) { return e.concat(['#8aa85a']); }); },
        psii: function () { return [[-0.35, 0, 0, 0.4, 0.39, 0.4, '#4f8c62'], [0.35, 0, 0, 0.4, 0.39, 0.4, '#4f8c62'], [0, 0, -0.1, 0.4, 0.38, 0.4, '#4f8c62'], [-0.3, 0.4, 0, 0.22, 0.1, 0.22, '#4f8c62']]; },
        psi: function () { return [[-0.2, 0, 0, 0.4, 0.39, 0.38, '#3f8a80'], [0.25, 0, -0.1, 0.36, 0.39, 0.36, '#3f8a80'], [0.05, 0.45, 0, 0.3, 0.18, 0.26, '#3f8a80']]; },
        b6f: function () { return [[-0.22, 0, 0, 0.3, 0.39, 0.3, '#a0685c'], [0.22, 0, 0, 0.3, 0.39, 0.3, '#a0685c'], [0, 0.4, 0, 0.24, 0.08, 0.22, '#a0685c']]; },
        syn: function () { return [[0, 0, 0, 0.38, 0.38, 0.38, '#5c68a0'], [0, 0.8, 0, 0.12, 0.5, 0.12, '#bfb48a'], [0, 1.55, 0, 0.62, 0.5, 0.62, '#7a7fba'], [-0.5, 1.2, 0.3, 0.07, 1.0, 0.07, '#4f7a88']]; }
      };
      for (i = 0; i < HINTEN.length; i++) { var hi = HINTEN[i], hg = klumpen(ARTEN[hi[0]](i), 131 + i * 7, grob); hint.push(H.lege(hg, hi[1], ym(hi[1], hi[2]), hi[2], 0.55 + 0.45 * H.randMass(RAND, hi[1], hi[2]))); }
      /* in der unteren Membran zeigen die Kappen nach oben ins Lumen */
      hint.push(H.lege(klumpen([[-0.3, 0, 0, 0.4, 0.39, 0.4, '#3f7050'], [0.3, 0, 0, 0.4, 0.39, 0.4, '#3f7050'], [0, 0.5, 0, 0.46, 0.22, 0.3, '#6f9c82']], 157, grob), 0.35, yu(0.35, -0.8), -0.8));
      hint.push(H.lege(klumpen([[0, 0, 0, 0.42, 0.39, 0.4, '#80503f'], [0, 0.46, 0, 0.28, 0.2, 0.24, '#9c7460']], 163, grob), -2.7, yu(-2.7, -0.75), -0.75));
      var hintergrund = new T.Mesh(H.zusammen(hint), eiweiss('#aeb8a8', 0.15)); g.add(hintergrund);

      /* ---------- 5 · Teilchen ---------- */
      var NP = 46, GA = 0.17, GN = 0.18;                                                      // Protonen-Vorrat im Lumen
      var tLicht = H.teilchen('licht', 8, { groesse: 0.8 }), tEl = H.teilchen('elektron', 4, { groesse: 0.2 }), tWasser = H.teilchen('wasser', 2, { groesse: 0.15 });
      var tO2 = H.teilchen('o2', 3, { groesse: 0.2 }), tProt = H.teilchen('proton', NP + 14 + 4 + 2 + 6 + 4, { groesse: 0.165 });
      var tAtp = H.teilchen('atp', 3, { groesse: 0.17 }), tNadph = H.teilchen('nadph', 3, { groesse: 0.18 });
      /* Die leeren Formen: ADP + Phosphat und NADP⁺ — dieselbe Gestalt, blass */
      var fAtp = H.formen.atp(), geoAdp = H.zusammen([fAtp[0], fAtp[1], fAtp[2]]), geoPi = fAtp[3];
      H.lege(geoPi, -0.98, 0, 0);                                       // das Phosphat um seinen eigenen Mittelpunkt
      function blass(stoff) { var m = H.stoff(stoff, { ecken: true }); m.emissiveIntensity = 0.1; m.color.multiplyScalar(1.8); return m; }
      var matAdp = blass('atp'), matNadp = blass('nadph');
      var mAdp = new T.Mesh(geoAdp, matAdp), mPi = new T.Mesh(geoPi, matAdp), mNadp = new T.Mesh(H.zusammen(H.formen.nadph().slice(0, 2)), matNadp);
      mAdp.scale.setScalar(GA); mPi.scale.setScalar(GA); mNadp.scale.setScalar(GN);
      tEl.material.color.multiplyScalar(0.72);                         // sonst brennen sie vor hellem Eiweiss weiss aus
      var teilchenListe = [tLicht, tEl, tWasser, tO2, tProt, tAtp, tNadph];
      for (i = 0; i < teilchenListe.length; i++) g.add(teilchenListe[i]);
      g.add(mAdp); g.add(mPi); g.add(mNadp);
      /* Lichtflecken: wo ein Lichtteilchen seine Energie abgibt */
      var glutP = H.schein({ farbe: '#ffe890', groesse: 0.6, kraft: 0 }), glutI = H.schein({ farbe: '#ffe890', groesse: 0.6, kraft: 0 }), glutA = H.schein({ farbe: '#ffb060', groesse: 0.8, kraft: 0 }), glutN = H.schein({ farbe: '#b8ff9a', groesse: 0.7, kraft: 0 });
      var gluten = [glutP, glutI, glutA, glutN]; for (i = 0; i < gluten.length; i++) { gluten[i].renderOrder = 7; g.add(gluten[i]); }
      /* jedes Elektron traegt einen kleinen Hof, sonst verliert man es vor den hellen Eiweissen */
      var hof = []; for (i = 0; i < 4; i++) { hof.push(H.schein({ farbe: '#4fd8ee', groesse: 0.36, kraft: 0 })); hof[i].renderOrder = 7; g.add(hof[i]); }

      /* ---------- 6 · Orte und Wege ---------- */
      var zf = M.zf;
      var ortP680 = V(M.psii.x - 0.1, yP - 0.08, zf), ortQB = V(M.psii.x + 0.84, yP + 0.1, zf - 0.02), ortQo = V(M.b6f.x - 0.6, yB - 0.12, zf - 0.02);
      var ortPcB = V(M.b6f.x + 0.32, yB - 0.98, 0.34), ortPcI = V(M.psi.x - 0.02, yI - 0.67, 0.34), ortP700 = V(M.psi.x, yI - 0.12, zf);
      var ortFdI = V(M.psi.x + 0.26, yI + 0.9, 0.34), ortFdF = V(M.fnr.x - 0.04, yF + 1.0, 0.36), ortFnr = V(M.fnr.x + 0.02, yF + 0.64, 0.52);
      var ortEin = V(Sy.x + ax - 0.02, yS - 0.42, Sy.z + az + 0.16), ortAus = V(Sy.x + ax - 0.02, yS + 0.44, Sy.z + az + 0.16);
      var ortBeta = V(Sy.x + 0.52, yS + Sy.kopfY + 0.05, Sy.z + 0.5);
      var wEPsii = tafel([[mnOrt.x, mnOrt.y, zf], [ortP680.x, ortP680.y, zf], [M.psii.x + 0.2, yP + 0.14, zf], [ortQB.x - 0.14, ortQB.y, zf]]);
      var wPqHin = tafel([ortQB, V((ortQB.x + ortQo.x) / 2, yP - 0.04, zf), ortQo]), wPqHer = tafel([ortQo, V(ortQo.x - 0.1, yB + 0.14, zf - 0.1), V(ortQB.x + 0.12, yP + 0.2, zf - 0.1), ortQB]);
      var wEB6f = tafel([[ortQo.x + 0.12, ortQo.y, zf], [M.b6f.x - 0.3, yB - 0.42, zf], [M.b6f.x + 0.26, yB - 0.6, zf - 0.04], [ortPcB.x, ortPcB.y + 0.16, ortPcB.z + 0.14]]);
      var wPcHin = tafel([ortPcB, V((ortPcB.x + ortPcI.x) / 2, yB - 1.16, 0.4), ortPcI]), wPcHer = tafel([ortPcI, V((ortPcB.x + ortPcI.x) / 2 + 0.1, yB - 1.36, 0.12), ortPcB]);
      var wEPsi = tafel([[ortPcI.x, ortPcI.y + 0.15, ortPcI.z + 0.14], [ortP700.x, ortP700.y, zf], [M.psi.x + 0.1, yI + 0.2, zf], [M.psi.x + 0.16, yI + 0.52, zf - 0.08], [ortFdI.x, ortFdI.y - 0.12, ortFdI.z + 0.12]]);
      var wFdHin = tafel([ortFdI, V((ortFdI.x + ortFdF.x) / 2, yI + 1.12, 0.38), ortFdF]), wFdHer = tafel([ortFdF, V((ortFdI.x + ortFdF.x) / 2, yI + 1.42, 0.1), ortFdI]);
      /* Licht faellt schraeg von links oben ein; Ziele: Antenne und Photosystem */
      var lichtZiel = [V(M.lhc.x, yL + 0.42, 0.32), V(M.psii.x - 0.3, yP + 0.5, 0.36), V(M.psi.x - 0.36, yI + 0.5, 0.36), V(M.psi.x + 0.3, yI + 0.72, 0.36)];
      var wLicht = []; for (i = 0; i < 4; i++) wLicht.push(tafel([[lichtZiel[i].x - 1.0, lichtZiel[i].y + 3.5, lichtZiel[i].z + 0.1], lichtZiel[i]], 2));
      var wFunke = [tafel([lichtZiel[0], V(-2.3, yP + 0.2, zf - 0.1), ortP680], 6), tafel([lichtZiel[1], ortP680], 2), tafel([lichtZiel[2], ortP700], 2), tafel([lichtZiel[3], ortP700], 2)];
      /* Dazu ein leiser Lichtregen ueber die ganze Membran: Licht ist immer viel mehr da, als gerade genutzt wird */
      var regenWege = [], rz = H.zufall(17);
      for (i = 0; i < 12; i++) { var rx2 = -3.0 + rz() * 6.4, rz2 = -3.4 + rz() * 2.9, ry2 = ym(rx2, rz2) + 0.4; regenWege.push(new T.LineCurve3(V(rx2 - 1.1, ry2 + 3.9, rz2 + 0.1), V(rx2, ry2, rz2))); }
      var regen = H.strom({ stoff: 'licht', bahn: regenWege, n: 14, tempo: 2.4, streuung: 0.02, groesse: 0.42, ende: 0.12, samen: 19 });
      g.add(regen.objekt);
      /* Wasser kommt aus dem Lumen an die Mangan-Gruppe; Sauerstoff wandert durch die Membran ins Stroma und hinaus */
      var wWasser = [tafel([[mnOrt.x - 1.5, yP - 1.25, 0.5], [mnOrt.x - 0.9, yP - 1.2, 0.56], [mnOrt.x - 0.44, mnOrt.y - 0.5, zf + 0.06]]), tafel([[mnOrt.x - 1.2, yP - 1.45, 0.3], [mnOrt.x - 0.6, yP - 1.32, 0.5], [mnOrt.x - 0.18, mnOrt.y - 0.62, zf + 0.08]])];
      var spalt = (M.psii.x + 0.78 + M.b6f.x - 0.56) / 2;                   // die Luecke zwischen Photosystem II und b6f-Komplex
      var wO2 = tafel([[mnOrt.x + 0.02, mnOrt.y - 0.1, zf + 0.06], [mnOrt.x + 0.5, mnOrt.y - 0.66, zf + 0.1], [spalt - 0.12, yP - 0.8, zf + 0.06], [spalt, yP - 0.2, zf + 0.04], [spalt + 0.02, yP + 0.45, zf + 0.04], [spalt - 0.15, yP + 1.3, zf], [spalt - 0.5, yP + 2.3, 0.5], [spalt - 1.1, yP + 3.6, 0.4]], 40);
      /* Protonen: aus dem Stroma zum Plastochinon; durch die Synthase hinaus */
      var wHQB = [tafel([[ortQB.x - 0.55, yP + 1.3, 0.5], [ortQB.x - 0.14, yP + 0.72, zf], [ortQB.x - 0.02, ortQB.y + 0.1, zf]]), tafel([[ortQB.x + 0.4, yP + 1.4, 0.4], [ortQB.x + 0.18, yP + 0.74, zf], [ortQB.x + 0.08, ortQB.y + 0.08, zf]])];
      var wHFnr = tafel([[ortFnr.x - 0.3, yF + 1.9, 0.6], [ortFnr.x + 0.22, yF + 1.3, 0.64], [ortFnr.x + 0.14, ortFnr.y + 0.16, ortFnr.z + 0.1]]);
      var wHAus = tafel([ortAus, V(ortAus.x - 0.26, ortAus.y + 0.5, ortAus.z + 0.06), V(ortAus.x - 0.2, ortAus.y + 1.15, ortAus.z), V(ortAus.x - 0.5, ortAus.y + 1.8, ortAus.z - 0.1)]);
      var wNadp = tafel([[ortFnr.x + 0.2, yF + 2.9, 0.5], [ortFnr.x + 0.3, yF + 1.8, 0.62], [ortFnr.x + 0.06, ortFnr.y + 0.4, ortFnr.z + 0.12]]);
      var wNadph = tafel([[ortFnr.x + 0.06, ortFnr.y + 0.4, ortFnr.z + 0.12], [ortFnr.x - 0.2, yF + 1.6, 0.66], [ortFnr.x - 0.55, yF + 2.5, 0.6], [ortFnr.x - 1.1, yF + 3.6, 0.5]]);
      var wAdp = tafel([[Sy.x + 1.05, yS + 2.75, 0.7], [Sy.x + 0.95, yS + 2.0, 0.74], [ortBeta.x + 0.16, ortBeta.y + 0.06, ortBeta.z + 0.14]]);
      var wPi = tafel([[Sy.x + 1.2, yS + 1.0, 0.6], [Sy.x + 1.0, yS + 1.4, 0.72], [ortBeta.x + 0.2, ortBeta.y - 0.12, ortBeta.z + 0.12]]);
      var wAtp = tafel([[ortBeta.x + 0.16, ortBeta.y, ortBeta.z + 0.14], [Sy.x + 0.9, yS + 2.3, 0.76], [Sy.x + 0.7, yS + 3.1, 0.6], [Sy.x + 0.2, yS + 4.0, 0.5]]);

      /* Plaetze der Protonen im Lumen (dort, wo kein Eiweiss hineinragt) */
      var heim = new Float32Array(NP * 3), pz_ = H.zufall(211), versuche = 0;
      for (i = 0; i < NP && versuche < 4000; versuche++) {
        var hx = -3.0 + pz_() * 6.5, hz = -0.15 + pz_() * 0.62, oben = ym(hx, hz) - 0.5, unten = yu(hx, hz) + 0.46, hy = unten + pz_() * (oben - unten);
        if (hx > M.psii.x - 0.8 && hx < M.psii.x + 0.8 && hy > yP - 1.12) continue;
        if (hx > M.b6f.x - 0.62 && hx < M.b6f.x + 0.62 && hy > yB - 0.95) continue;
        if (hx > M.psi.x - 0.55 && hx < M.psi.x + 0.55 && hy > yI - 0.62) continue;
        heim[i * 3] = hx; heim[i * 3 + 1] = hy; heim[i * 3 + 2] = hz; i++;
      }
      var pZu = new Uint8Array(NP), pT = new Float32Array(NP), pVon = new Float32Array(NP * 3), pPh = new Float32Array(NP);   // Zustand: 0 aus · 1 kommt · 2 frei · 3 geht
      for (i = 0; i < NP; i++) pPh[i] = pz_() * 100;
      var quelle = [V(mnOrt.x + 0.02, mnOrt.y - 0.1, zf + 0.04), V(M.b6f.x - 0.34, yB - 0.6, zf)];
      /* Protonen im Stroma: wenige, sie stehen fast still */
      var stromaP = [[-2.9, 1.4, 0.3], [-0.3, 1.9, 0.2], [0.55, 1.2, 0.5], [2.1, 2.6, 0.2], [-1.9, 2.3, 0.4], [3.8, 0.95, 0.3]];
      /* Abgaenge mit eigener Uhr (sie laufen weiter, auch wenn das Licht ausgeht) */
      var o2T = new Float32Array([0.42, -1, -1]), atpT = new Float32Array([0.3, -1, -1]), nadphT = new Float32Array([0.55, -1, -1]), ausT = new Float32Array([-1, -1, -1, -1]);
      var o2N = 1, atpN = 1, nadphN = 1, ausN = 0;

      /* ---------- 7 · Zustand ---------- */
      var Zs = {
        phase: 0.12, elHell: 1, licht: 1, lichtZiel: 1, gang: 1, vorrat: 22, schuld: 0, rot: 0.4, rotZiel: 0.4, fluss: 0.6, drittel: 0,
        schritt: 0, fx: 0, fy: 0, fs: 1, fxZiel: 0, fyZiel: 0, fsZiel: 1, teil: null, folge: null, glP: 0, glI: 0, glA: 0, glN: 0, zeit: 0
      };
      for (i = 0; i < 22; i++) { pZu[i] = 2; pT[i] = 1; }
      var UMLAUF = 8.5, STUFE = Math.PI * 2 / 14, MITTE = [0.05, 0.2];           // Sekunden je Umlauf bei vollem Licht; ein Schritt des Rings; Bildmitte
      /* Je Schritt: wohin die Szene faehrt [x, y, Vergroesserung], welche Stoffe hell bleiben, welche Maschinen */
      var maschinen = [matPsii, matLhc, matMn, matB6f, matPsi, matFnr, matPc, matFd, matPq, matRing, matAchse, matStator, matKopf, lipidMat];
      var FAHRT = {
        alles: { f: [0.05, 0.2, 1], stoffe: null, hell: null },
        s1: { f: [-0.3, 0.9, 1.12], stoffe: { licht: 1 }, hell: [matPsii, matLhc, matPsi] },
        s2: { f: [M.psii.x - 0.05, -0.4, 1.95], stoffe: { wasser: 1, o2: 1, proton: 1, elektron: 1 }, hell: [matPsii, matMn] },
        s3: { f: [0.05, 0.2, 1.3], stoffe: { elektron: 1 }, hell: [matPsii, matMn, matB6f, matPsi, matFnr, matPc, matFd, matPq] },
        s4: { f: [0.3, -0.55, 1.22], stoffe: { proton: 1 }, hell: [matPsii, matB6f, matPq, matMn, lipidMat] },
        s5: { f: [1.62, 0.95, 1.9], stoffe: { nadph: 1, elektron: 1, licht: 1 }, hell: [matPsi, matFnr, matFd] },
        s6: { f: [2.92, 0.95, 1.6], stoffe: { proton: 1, atp: 1 }, hell: [matRing, matAchse, matStator, matKopf] }
      };
      var grundFarbe = maschinen.map(function (m) { return m.color.clone(); }), dimIst = maschinen.map(function () { return 1; }), dimZiel = maschinen.map(function () { return 1; });
      var hintFarbe = hintergrund.material.color.clone();
      /** Helligkeit der Stoffe: „Folge dem Stoff" und der gewaehlte Schritt wirken zusammen. */
      function daempfeStoffe() {
        var plan = FAHRT[w.regler.schritt] || FAHRT.alles, n, s, k2;
        for (n = 0; n < teilchenListe.length; n++) {
          s = teilchenListe[n].userData.stoff;
          k2 = Zs.folge ? (s === Zs.folge ? 1 : 0.12) : (plan.stoffe ? (plan.stoffe[s] ? 1 : 0.16) : 1);
          teilchenListe[n].daempfe(k2);
        }
        regen.daempfe(Zs.folge ? (Zs.folge === 'licht' ? 1 : 0.12) : (plan.stoffe ? (plan.stoffe.licht ? 1 : 0.16) : 1));
        var ka = Zs.folge ? (Zs.folge === 'atp' ? 1 : 0.12) : (plan.stoffe ? (plan.stoffe.atp ? 1 : 0.16) : 1), kn = Zs.folge ? (Zs.folge === 'nadph' ? 1 : 0.12) : (plan.stoffe ? (plan.stoffe.nadph ? 1 : 0.16) : 1);
        matAdp.opacity = 0.15 + 0.85 * ka; matNadp.opacity = 0.15 + 0.85 * kn;
        Zs.elHell = Zs.folge ? (Zs.folge === 'elektron' ? 1 : 0.1) : (plan.stoffe ? (plan.stoffe.elektron ? 1 : 0.15) : 1);
      }
      /** Die EINE Stelle, an der Schritt und Licht wirken. */
      function lage(melden) {
        var s = w.regler.schritt || 'alles', plan = FAHRT[s] || FAHRT.alles, l = w.regler.licht, n;
        Zs.lichtZiel = l === 'aus' ? 0 : (l === 'schwach' ? 0.42 : 1);
        for (n = 0; n < maschinen.length; n++) dimZiel[n] = !plan.hell || plan.hell.indexOf(maschinen[n]) >= 0 ? 1 : (maschinen[n] === lipidMat ? 0.62 : 0.34);
        fahre();
        daempfeStoffe();
        w.stimmung(l === 'aus' ? { hell: 0.34, ton: '#8fa8e6' } : (l === 'schwach' ? { hell: 0.72, ton: '#b9c8ea' } : { hell: 1 }));
        if (melden === 'licht') w.sag(l === 'aus' ? 'th_sag_aus' : (l === 'schwach' ? 'th_sag_schwach' : 'th_sag_hell'));
        else if (melden === 'schritt') w.sag('th_sag_' + s);
      }
      /** Wohin die Szene faehrt: zum Schritt — ausser ein Teil ist gewaehlt, dann gilt der Blick des Kerns. ATP entsteht ganz rechts, auf dem Telefon ausserhalb des
       *  Bildes: Wer ihm folgt, kommt an den Ort, an dem es entsteht. */
      function fahre() {
        var plan = FAHRT[w.regler.schritt] || FAHRT.alles, f = Zs.teil ? FAHRT.alles.f : (Zs.folge === 'atp' && plan === FAHRT.alles ? FAHRT.s6.f : plan.f);
        Zs.fsZiel = f[2]; Zs.fxZiel = MITTE[0] - f[0] * f[2]; Zs.fyZiel = MITTE[1] - f[1] * f[2];
      }
      Zs.fx = Zs.fxZiel = MITTE[0] - FAHRT.alles.f[0]; Zs.fy = Zs.fyZiel = MITTE[1] - FAHRT.alles.f[1];

      /* ---------- 8 · Der Takt: alles als Funktion der Phase ---------- */
      function gequert(vor, jetzt, v) { return vor <= jetzt ? (vor < v && jetzt >= v) : (v > vor || v <= jetzt); }
      /** Ein Proton tritt ins Lumen: sucht einen freien Platz und wandert von der Quelle dorthin. */
      function protonEin(wo) {
        for (var n = 0; n < NP; n++) if (pZu[n] === 0) { pZu[n] = 1; pT[n] = 0; pVon[n * 3] = quelle[wo].x; pVon[n * 3 + 1] = quelle[wo].y; pVon[n * 3 + 2] = quelle[wo].z; Zs.vorrat++; return; }
      }
      /** Ein Proton geht durch die Synthase: das naechstgelegene freie. */
      function protonAus() {
        var best = -1, bd = 1e9, n, dx, dy;
        for (n = 0; n < NP; n++) if (pZu[n] === 2) { dx = heim[n * 3] - ortEin.x; dy = heim[n * 3 + 1] - ortEin.y; dx = dx * dx + dy * dy; if (dx < bd) { bd = dx; best = n; } }
        if (best < 0) return false;
        pZu[best] = 3; pT[best] = 0; Zs.vorrat--; return true;
      }
      /* Ort eines Plastochinons (h = 0/1), Plastocyanins und Ferredoxins (j = 0/1) zur Phase — schreibt px/py/pz, gibt „beladen" zurueck */
      function ortPq(h, ph) {
        var r = mod1(ph - 0.5 * h);
        if (r < 0.24) { px = ortQB.x; py = ortQB.y; pz = ortQB.z; return r > 0.1; }
        if (r < 0.36) { lies(wPqHin, gl(r, 0.24, 0.36)); return true; }
        if (r < 0.42) { px = ortQo.x; py = ortQo.y; pz = ortQo.z; return r < 0.38; }
        lies(wPqHer, gl(r, 0.42, 0.98)); return false;
      }
      function ortPc(n, ph) {
        var r = mod1((ph - 0.36 - 0.04 * n) * 2) / 2;
        if (r < 0.08) { px = ortPcB.x; py = ortPcB.y; pz = ortPcB.z; }
        else if (r < 0.2) lies(wPcHin, gl(r, 0.08, 0.2));
        else if (r < 0.27) { px = ortPcI.x; py = ortPcI.y; pz = ortPcI.z; }
        else lies(wPcHer, gl(r, 0.27, 0.5));
        pz -= n * 0.16; px += n * 0.05;                                 // der zweite etwas dahinter
      }
      function ortFd(n, ph) {
        var r = mod1((ph - 0.6 - 0.04 * n) * 2) / 2;
        if (r < 0.05) { px = ortFdI.x; py = ortFdI.y; pz = ortFdI.z; }
        else if (r < 0.15) lies(wFdHin, gl(r, 0.05, 0.15));
        else if (r < 0.22) { px = ortFdF.x; py = ortFdF.y; pz = ortFdF.z; }
        else lies(wFdHer, gl(r, 0.22, 0.5));
        pz -= n * 0.15; py += n * 0.04;
      }

      /* ---------- 9 · Rueckgabe ---------- */
      var lokal = V(0, 0, 0);
      function fest(x, y, z) { var p = V(x, y, z); return function (v) { return v.copy(p).applyMatrix4(g.matrixWorld); }; }   // Orte fahren mit der Szene mit
      function blick(x, y, z, abstand, winkel, hoehe) { return { auf: [x, y, z], abstand: abstand, winkel: winkel, hoehe: hoehe }; }
      void lokal;

      return {
        kamera: { auf: [MITTE[0], MITTE[1], 0.1], abstand: 8.7, winkel: -34, hoehe: 13, min: 2.6, max: 17, hoeheMin: -38, hoeheMax: 58, schwenk: 3.4, nebel: [0.5, 1.5] },
        stoffe: ['licht', 'wasser', 'o2', 'elektron', 'proton', 'nadph', 'atp'],
        teile: [
          { id: 'psii', titel: 'th_psii', satz: 'th_psii_s', mehr: 'th_psii_m', ort: fest(M.psii.x + 0.1, yP + 0.2, zf - 0.05), rang: 1, hell: [psii], blick: blick(M.psii.x - 0.3, yP - 0.15, 0.2, 4.6, 4, 5) },
          { id: 'synthase', titel: 'th_syn', satz: 'th_syn_s', mehr: 'th_syn_m', ort: fest(Sy.x + 0.1, yS + Sy.kopfY + 0.1, Sy.z + Sy.kopfR), rang: 1, hell: [kopf, ring, achse, stator], blick: blick(Sy.x, yS + 0.85, 0.1, 5.2, 10, 8) },
          { id: 'psi', titel: 'th_psi', satz: 'th_psi_s', mehr: 'th_psi_m', ort: fest(M.psi.x - 0.2, yI + 0.02, zf - 0.05), rang: 1, hell: [psi], blick: blick(M.psi.x + 0.2, yI + 0.15, 0.2, 4.4, 2, 8) },
          { id: 'b6f', titel: 'th_b6f', satz: 'th_b6f_s', mehr: 'th_b6f_m', ort: fest(M.b6f.x + 0.1, yB - 0.1, zf - 0.08), rang: 1, hell: [b6f], blick: blick(M.b6f.x, yB - 0.25, 0.2, 4.0, 0, 3) },
          { id: 'wasser', titel: 'th_wasser', satz: 'th_wasser_s', mehr: 'th_wasser_m', ort: fest(mnOrt.x, mnOrt.y, zf), rang: 2, hell: [mangan], blick: blick(mnOrt.x - 0.1, mnOrt.y - 0.3, 0.4, 2.9, -4, -6) },
          { id: 'lumen', titel: 'th_lumen', satz: 'th_lumen_s', mehr: 'th_lumen_m', ort: fest(2.1, -0.85, 0.45), rang: 2, blick: blick(0.6, -0.8, 0.2, 6.4, 4, -4) },
          { id: 'membran', titel: 'th_membran', satz: 'th_membran_s', mehr: 'th_membran_m', ort: fest(-0.9, ym(-0.9, 0.5), 0.52), rang: 2, hell: [lipide], blick: blick(-0.85, ym(-0.9, 0.5), 0.45, 2.5, -10, 12) },
          { id: 'stroma', titel: 'th_stroma', satz: 'th_stroma_s', ort: fest(-0.5, 1.75, 0.3), rang: 3, blick: blick(0.4, 1.3, 0.2, 7.5, 4, 16) },
          { id: 'lhc', titel: 'th_lhc', satz: 'th_lhc_s', mehr: 'th_lhc_m', ort: fest(M.lhc.x - 0.05, yL + 0.05, zf - 0.12), rang: 2, hell: [lhc], blick: blick(M.lhc.x + 0.3, yL + 0.3, 0.2, 3.6, -8, 16) },
          { id: 'chinon', titel: 'th_chinon', satz: 'th_chinon_s', mehr: 'th_chinon_m', ort: pq[0], rang: 3, hell: [pq[0], pq[1]], blick: blick((ortQB.x + ortQo.x) / 2, yP, 0.5, 2.6, 0, 6) },
          { id: 'pc', titel: 'th_pc', satz: 'th_pc_s', mehr: 'th_pc_m', ort: pc[0], rang: 3, hell: [pc[0], pc[1]], blick: blick((ortPcB.x + ortPcI.x) / 2, yB - 0.95, 0.3, 3.4, 2, -8) },
          { id: 'fd', titel: 'th_fd', satz: 'th_fd_s', ort: fd[0], rang: 3, hell: [fd[0], fd[1]], blick: blick((ortFdI.x + ortFdF.x) / 2, yI + 0.95, 0.3, 3.2, 4, 14) },
          { id: 'fnr', titel: 'th_fnr', satz: 'th_fnr_s', mehr: 'th_fnr_m', ort: fest(M.fnr.x + 0.08, yF + 0.6, M.fnr.z + 0.2), rang: 3, hell: [fnr], blick: blick(M.fnr.x, yF + 0.9, 0.3, 3.2, 8, 12) },
          { id: 'rotor', titel: 'th_rotor', satz: 'th_rotor_s', mehr: 'th_rotor_m', ort: fest(Sy.x + 0.2, yS + 0.02, Sy.z + Sy.ring + 0.08), rang: 3, hell: [ring, achse], blick: blick(Sy.x, yS + 0.3, 0.1, 3.3, 16, 20) }
        ],
        regler: [
          { id: 'licht', titel: 'th_r_licht', art: 'wahl', start: 'hell', wechsel: function () { lage('licht'); },
            werte: [{ id: 'aus', titel: 'th_l_aus' }, { id: 'schwach', titel: 'th_l_schwach' }, { id: 'hell', titel: 'th_l_hell' }] },
          { id: 'schritt', titel: 'th_r_schritt', art: 'wahl', start: 'alles', wechsel: function () { lage('schritt'); },
            werte: [{ id: 'alles', titel: 'th_alles' }, { id: 's1', titel: 'th_s1' }, { id: 's2', titel: 'th_s2' }, { id: 's3', titel: 'th_s3' }, { id: 's4', titel: 'th_s4' }, { id: 's5', titel: 'th_s5' }, { id: 's6', titel: 'th_s6' }] }
        ],

        zeigen: function (id) { Zs.teil = id || null; fahre(); },
        folge: function (stoff) { Zs.folge = stoff || null; daempfeStoffe(); fahre(); },

        bild: function (dt, t) {
          var n, h, e, r, u, a, vor, ph, sicht, lichtAn;
          Zs.zeit += dt;
          /* Fahrt und Helligkeit der Maschinen */
          Zs.fs = H.geh(Zs.fs, Zs.fsZiel, 2.4, dt); Zs.fx = H.geh(Zs.fx, Zs.fxZiel, 2.4, dt); Zs.fy = H.geh(Zs.fy, Zs.fyZiel, 2.4, dt);
          g.scale.setScalar(Zs.fs); g.position.set(Zs.fx, Zs.fy, 0.1 * (1 - Zs.fs));
          for (n = 0; n < maschinen.length; n++) {
            if (Math.abs(dimIst[n] - dimZiel[n]) > 0.002) { dimIst[n] = H.geh(dimIst[n], dimZiel[n], 4, dt); maschinen[n].color.copy(grundFarbe[n]).multiplyScalar(dimIst[n]); if (n === 0) hintergrund.material.color.copy(hintFarbe).multiplyScalar(0.5 + 0.5 * dimIst[13]); }
          }
          /* Licht: der Takt laeuft so schnell, wie Licht da ist */
          Zs.licht = H.geh(Zs.licht, Zs.lichtZiel, 1.1, dt);
          vor = Zs.phase; Zs.phase = mod1(Zs.phase + dt * H.tempoFaktor * Zs.licht / UMLAUF); ph = Zs.phase;
          lichtAn = H.klemm(Zs.licht * 4, 0, 1);
          /* Ereignisse des Takts */
          if (ph !== vor) {
            if (gequert(vor, ph, 0.08) || gequert(vor, ph, 0.16) || gequert(vor, ph, 0.58) || gequert(vor, ph, 0.66)) protonEin(0);
            if (gequert(vor, ph, 0.37) || gequert(vor, ph, 0.39) || gequert(vor, ph, 0.87) || gequert(vor, ph, 0.89)) protonEin(1);
            if (gequert(vor, ph, 0.66)) { o2T[o2N] = 0; o2N = (o2N + 1) % 3; }
            if (gequert(vor, ph, 0.84) || gequert(vor, ph, 0.34)) { nadphT[nadphN] = 0; nadphN = (nadphN + 1) % 3; Zs.glN = 1; }
          }

          /* Lichtteilchen und der Funke von der Antenne zum Reaktionszentrum (h: Umlaufhaelfte, e: erstes/zweites Teilchen) */
          Zs.glP = H.geh(Zs.glP, 0, 3.2, dt); Zs.glI = H.geh(Zs.glI, 0, 3.2, dt); Zs.glA = H.geh(Zs.glA, 0, 2.2, dt); Zs.glN = H.geh(Zs.glN, 0, 2.2, dt);
          var fpx = ortP680.x, fpy = ortP680.y, fpz = ortP680.z, fix = ortP700.x, fiy = ortP700.y, fiz = ortP700.z;
          for (h = 0; h < 2; h++) for (e = 0; e < 2; e++) {
            r = mod1(ph - 0.5 * h);
            a = 0.06 + 0.08 * e;                                         // PSII: Landung bei a − 0.02, Funke bis a
            u = st(r, a - 0.08, a - 0.02);
            if (u > 0 && u < 1 && lichtAn > 0.02) { lies(wLicht[e], u); tLicht.richte(h * 2 + e, px, py, pz, lichtAn, 1.0, -3.5, -0.1); } else tLicht.setze(h * 2 + e, 0, 0, 0, 0, 0);
            if (r >= a - 0.02 && r < a + 0.03) { lies(wFunke[e], st(r, a - 0.02, a)); fpx = px; fpy = py; fpz = pz; Zs.glP = Math.max(Zs.glP, 0.4 + 0.6 * st(r, a - 0.02, a)); }
            a = 0.58 + 0.04 * e;                                         // PSI
            u = st(r, a - 0.08, a - 0.02);
            if (u > 0 && u < 1 && lichtAn > 0.02) { lies(wLicht[2 + e], u); tLicht.richte(4 + h * 2 + e, px, py, pz, lichtAn, 1.0, -3.5, -0.1); } else tLicht.setze(4 + h * 2 + e, 0, 0, 0, 0, 0);
            if (r >= a - 0.02 && r < a + 0.03) { lies(wFunke[2 + e], st(r, a - 0.02, a)); fix = px; fiy = py; fiz = pz; Zs.glI = Math.max(Zs.glI, 0.4 + 0.6 * st(r, a - 0.02, a)); }
          }
          tLicht.fertig();
          regen.staerke = Zs.lichtZiel; regen.takt(dt);
          glutP.position.set(fpx, fpy, fpz + 0.05); glutP.material.opacity = 0.6 * Zs.glP; glutI.position.set(fix, fiy, fiz + 0.05); glutI.material.opacity = 0.6 * Zs.glI;

          /* Traeger */
          var wack = Math.sin(t * 2.3) * 0.012;
          for (h = 0; h < 2; h++) {
            ortPq(h, ph); pq[h].position.set(px, py + wack * (h ? 1 : -1), pz - 0.02); pq[h].rotation.z = Math.sin(t * 1.1 + h * 2) * 0.25 + (mod1(ph - 0.5 * h) > 0.42 ? Math.PI : 0) * gl(mod1(ph - 0.5 * h), 0.42, 0.5);
            ortPc(h, ph); pc[h].position.set(px, py + Math.sin(t * 1.7 + h * 3) * 0.015, pz); pc[h].rotation.set(Math.sin(t * 0.6 + h) * 0.3, t * 0.25 + h * 2, 0);
            ortFd(h, ph); fd[h].position.set(px, py + Math.sin(t * 1.9 + h * 2) * 0.015, pz); fd[h].rotation.set(0, t * 0.3 + h, Math.sin(t * 0.7 + h) * 0.3);
          }

          /* Elektronen: vier Stueck, jedes geht den ganzen Weg von der Mangan-Gruppe bis zum NADPH */
          for (h = 0; h < 2; h++) for (e = 0; e < 2; e++) {
            r = mod1(ph - 0.5 * h); n = h * 2 + e; sicht = 1;
            var t0 = 0.06 + 0.08 * e, t1 = 0.37 + 0.04 * e, t2 = 0.58 + 0.04 * e, t3 = 0.76 + 0.04 * e, ox = (e ? 0.07 : -0.07);
            if (r < t0 || r > 0.86) sicht = 0;
            else if (r < t0 + 0.05) { lies(wEPsii, gl(r, t0, t0 + 0.05)); px += ox * st(r, t0 + 0.03, t0 + 0.05); }
            else if (r < t1) { ortPq(h, ph); px += ox - 0.05; py += 0.045; pz += 0.03; }
            else if (r < t1 + 0.05) lies(wEB6f, gl(r, t1, t1 + 0.05));
            else if (r < t2) { ortPc(e, ph); py += 0.16; pz += 0.14; }
            else if (r < t2 + 0.05) lies(wEPsi, gl(r, t2, t2 + 0.05));
            else if (r < t3) { ortFd(e, ph); py -= 0.12; pz += 0.12; }
            else { u = gl(r, t3, t3 + 0.03); ortFd(e, ph); px = H.misch(px, ortFnr.x + ox, u); py = H.misch(py - 0.12, ortFnr.y + 0.1, u); pz = H.misch(pz + 0.12, ortFnr.z + 0.06, u); sicht = 1 - st(r, 0.83, 0.86); }
            tEl.setze(n, px, py, pz, sicht * (0.9 + 0.12 * Math.sin(t * 9 + n * 2)), 0);
            hof[n].position.set(px, py, pz + 0.02); hof[n].material.opacity = 0.4 * sicht * Zs.elHell;
          }
          tEl.fertig();

          /* Wasser an der Mangan-Gruppe: zwei Molekuele kommen, liegen an, werden beim vierten Lichtteilchen gespalten */
          for (n = 0; n < 2; n++) {
            sicht = ph < 0.64 ? 1 : (ph < 0.67 ? 1 - st(ph, 0.64, 0.67) : st(ph, 0.72, 0.8));
            lies(wWasser[n], ph >= 0.67 ? gl(ph, 0.72 + n * 0.02, 0.97 + n * 0.02) : 1);
            tWasser.setze(n, px, py + Math.sin(t * 2.1 + n * 2) * 0.012, pz, sicht, t * 0.4 + n * 2);
          }
          tWasser.fertig();
          /* Sauerstoff: entsteht an der Mangan-Gruppe und wandert durch die Membran nach oben hinaus */
          for (n = 0; n < 3; n++) {
            if (o2T[n] < 0) { tO2.setze(n, 0, 0, 0, 0, 0); continue; }
            o2T[n] += dt * H.tempoFaktor / 13; if (o2T[n] >= 1) { o2T[n] = -1; tO2.setze(n, 0, 0, 0, 0, 0); continue; }
            lies(wO2, o2T[n]); a = t * 1.3 + n * 2.1;
            tO2.setze(n, px + Math.sin(a) * 0.035, py + Math.cos(a * 1.3) * 0.02, pz, st(o2T[n], 0, 0.04) * (1 - st(o2T[n], 0.9, 1)), a * 0.6);
          }
          tO2.fertig();

          /* Protonen */
          var np = 0;
          /* a) Vorrat im Lumen */
          var bedarf = Math.max(0, Zs.vorrat - 10) * 0.075;                 // die Synthase laeuft, solange sich Protonen stauen
          Zs.fluss = H.geh(Zs.fluss, bedarf, 1.5, dt);
          Zs.schuld += Zs.fluss * dt * H.tempoFaktor;
          if (Zs.schuld >= 1) { if (protonAus()) Zs.schuld -= 1; else Zs.schuld = 1; }
          for (n = 0; n < NP; n++, np++) {
            var zu = pZu[n], o = n * 3;
            if (zu === 0) { tProt.setze(np, 0, 0, 0, 0, 0); continue; }
            var jx = Math.sin(t * 0.9 + pPh[n]) * 0.07 + Math.sin(t * 2.3 + pPh[n] * 1.7) * 0.025, jy = Math.cos(t * 1.1 + pPh[n] * 2.1) * 0.06 + Math.sin(t * 2.9 + pPh[n]) * 0.02;
            var hx2 = heim[o] + jx, hy2 = heim[o + 1] + jy, hz2 = heim[o + 2];
            if (zu === 1) {
              pT[n] += dt * H.tempoFaktor / 1.8; if (pT[n] >= 1) { pT[n] = 1; pZu[n] = 2; }
              u = H.gleiten(pT[n]);
              tProt.setze(np, H.misch(pVon[o], hx2, u), H.misch(pVon[o + 1], hy2, u) - Math.sin(u * Math.PI) * 0.12, H.misch(pVon[o + 2], hz2, u), 0.3 + 0.7 * st(pT[n], 0, 0.3), 0);
            } else if (zu === 2) tProt.setze(np, hx2, hy2, hz2, 1, 0);
            else {
              pT[n] += dt * H.tempoFaktor / 1.5;
              if (pT[n] >= 1) { pZu[n] = 0; Zs.rotZiel += STUFE; ausT[ausN] = 0; ausN = (ausN + 1) % 4; tProt.setze(np, 0, 0, 0, 0, 0); continue; }
              u = pT[n];
              if (u < 0.7) { a = H.gleiten(u / 0.7); tProt.setze(np, H.misch(hx2, ortEin.x, a), H.misch(hy2, ortEin.y - 0.32, a), H.misch(hz2, ortEin.z, a), 1, 0); }
              else { a = (u - 0.7) / 0.3; tProt.setze(np, ortEin.x, ortEin.y - 0.32 + 0.4 * a, ortEin.z - 0.1 * a, 1 - 0.5 * a, 0); }
            }
          }
          /* b) am Ring gebunden: sie fahren mit */
          Zs.rot = H.geh(Zs.rot, Zs.rotZiel, 5, dt);
          rotor.rotation.y = -Zs.rot;
          for (n = 0; n < 14; n++, np++) { a = Zs.rot + n * STUFE; tProt.setze(np, Sy.x + Math.cos(a) * (Sy.ring + 0.1), yS + 0.04, Sy.z + Math.sin(a) * (Sy.ring + 0.1), 0.8, 0); }
          /* c) oben aus der Synthase hinaus ins Stroma */
          for (n = 0; n < 4; n++, np++) {
            if (ausT[n] < 0) { tProt.setze(np, 0, 0, 0, 0, 0); continue; }
            ausT[n] += dt * H.tempoFaktor / 2.6; if (ausT[n] >= 1) { ausT[n] = -1; tProt.setze(np, 0, 0, 0, 0, 0); continue; }
            lies(wHAus, ausT[n]); tProt.setze(np, px, py, pz, 1 - st(ausT[n], 0.6, 1), 0);
          }
          /* d) aus dem Stroma zum Plastochinon (zwei je Haelfte) — sie reisen mit und gehen am b6f-Komplex ins Lumen */
          for (h = 0; h < 2; h++) for (e = 0; e < 2; e++, np++) {
            r = mod1(ph - 0.5 * h);
            if (r < 0.16 || r > 0.37 + 0.02 * e) { tProt.setze(np, 0, 0, 0, 0, 0); continue; }
            if (r < 0.23) { lies(wHQB[e], gl(r, 0.16, 0.23)); tProt.setze(np, px, py, pz, st(r, 0.16, 0.18), 0); }
            else { ortPq(h, ph); tProt.setze(np, px + (e ? 0.1 : 0.0), py - 0.075, pz + 0.03, 0.85, 0); }
          }
          /* e) eines zum NADPH */
          for (h = 0; h < 2; h++, np++) {
            r = mod1(ph - 0.5 * h);
            if (r < 0.74 || r > 0.84) { tProt.setze(np, 0, 0, 0, 0, 0); continue; }
            lies(wHFnr, gl(r, 0.74, 0.82)); tProt.setze(np, px, py, pz, st(r, 0.74, 0.76) * (1 - st(r, 0.82, 0.84)), 0);
          }
          /* f) die wenigen im Stroma */
          for (n = 0; n < 6; n++, np++) tProt.setze(np, stromaP[n][0] + Math.sin(t * 0.7 + n * 2.3) * 0.08, stromaP[n][1] + Math.cos(t * 0.9 + n * 1.7) * 0.07, stromaP[n][2], 0.85, 0);
          tProt.fertig();

          /* NADP⁺ kommt, NADPH geht */
          r = mod1(ph * 2) / 2;                                          // beide Haelften gleich
          if (r >= 0.58 && r < 0.84) { lies(wNadp, gl(r, 0.58, 0.74)); mNadp.position.set(px, py, pz); mNadp.scale.setScalar(GN * st(r, 0.58, 0.62)); mNadp.rotation.z = Math.sin(t * 0.8) * 0.3; }
          else mNadp.scale.setScalar(0.0001);
          for (n = 0; n < 3; n++) {
            if (nadphT[n] < 0) { tNadph.setze(n, 0, 0, 0, 0, 0); continue; }
            nadphT[n] += dt * H.tempoFaktor / 7; if (nadphT[n] >= 1) { nadphT[n] = -1; tNadph.setze(n, 0, 0, 0, 0, 0); continue; }
            lies(wNadph, H.gleiten(nadphT[n]) * 0.5 + nadphT[n] * 0.5); tNadph.setze(n, px, py, pz, 1 - st(nadphT[n], 0.85, 1), Math.sin(t * 0.8 + n) * 0.3);
          }
          tNadph.fertig();
          glutN.position.set(ortFnr.x + 0.06, ortFnr.y + 0.4, ortFnr.z + 0.16); glutN.material.opacity = 0.7 * Zs.glN;

          /* ATP-Synthase: alle 120° ein ATP. ADP und Phosphat kommen heran, solange der Rotor laeuft */
          var dr = Zs.rot / (Math.PI * 2 / 3), drittel = Math.floor(dr), ant = dr - drittel, aktiv = H.klemm(Zs.fluss * 3, 0, 1);
          if (drittel !== Zs.drittel) { Zs.drittel = drittel; atpT[atpN] = 0; atpN = (atpN + 1) % 3; Zs.glA = 1; }
          setzeKopf(Zs.rot);
          lies(wAdp, gl(ant, 0.05, 0.7)); mAdp.position.set(px, py, pz); mAdp.scale.setScalar(GA * st(ant, 0.02, 0.12) * (0.25 + 0.75 * aktiv)); mAdp.rotation.z = 0.4 + Math.sin(t * 0.9) * 0.2;
          lies(wPi, gl(ant, 0.15, 0.8)); mPi.position.set(px, py, pz); mPi.scale.setScalar(GA * st(ant, 0.1, 0.2) * (0.25 + 0.75 * aktiv));
          for (n = 0; n < 3; n++) {
            if (atpT[n] < 0) { tAtp.setze(n, 0, 0, 0, 0, 0); continue; }
            atpT[n] += dt * H.tempoFaktor / 7; if (atpT[n] >= 1) { atpT[n] = -1; tAtp.setze(n, 0, 0, 0, 0, 0); continue; }
            lies(wAtp, H.gleiten(atpT[n]) * 0.5 + atpT[n] * 0.5); tAtp.setze(n, px, py, pz, st(atpT[n], 0, 0.05) * (1 - st(atpT[n], 0.85, 1)), 0.3 + Math.sin(t * 0.7 + n) * 0.3);
          }
          tAtp.fertig();
          glutA.position.set(ortBeta.x + 0.1, ortBeta.y, ortBeta.z + 0.16); glutA.material.opacity = 0.75 * Zs.glA;

          /* Die Membran ist fluessig: sie wogt ganz leicht (auf schwachen Geraeten steht sie still) */
          if (q.stufe > 0) {
            var arr = lipide.instanceMatrix.array, tt = t * 0.8;
            for (n = 0; n < lipidY.length; n++) arr[n * 16 + 13] = lipidY[n] + Math.sin(tt + lipidPh[n]) * 0.014;
            lipide.instanceMatrix.needsUpdate = true;
          }
        }
      };
    }
  });

  /* ================================================================ Texte (de · fr · it · en · es) */
  A.texte({
    th_titel: { de: 'Die Lichtreaktion', fr: 'La phase lumineuse', it: 'La fase luminosa', en: 'The light reactions', es: 'La fase luminosa' },
    th_satz: {
      de: 'Ein Stück Membran aus einem Blattgrünkörper, rund 40 Nanometer breit. Hier fängt die Pflanze Licht ein, spaltet Wasser – und setzt Sauerstoff frei.',
      fr: 'Un morceau de membrane dans un chloroplaste, large d’environ 40 nanomètres. Ici la plante capte la lumière, scinde l’eau – et libère de l’oxygène.',
      it: 'Un pezzo di membrana di un cloroplasto, largo circa 40 nanometri. Qui la pianta cattura la luce, scinde l’acqua – e libera ossigeno.',
      en: 'A piece of membrane inside a chloroplast, about 40 nanometres wide. Here the plant captures light, splits water – and releases oxygen.',
      es: 'Un trozo de membrana de un cloroplasto, de unos 40 nanómetros de ancho. Aquí la planta capta la luz, descompone el agua y libera oxígeno.'
    },
    th_mehr: {
      de: 'Farben und Formen sind gewählt, die Teilchen stark vergrössert. In Wirklichkeit liegen die Maschinen weiter auseinander: Photosystem II vor allem in den Stapeln, Photosystem I und ATP-Synthase in den freien Membranen. Beim Cytochrom-Komplex ist ein Nebenweg der Elektronen weggelassen.',
      fr: 'Les couleurs et les formes sont choisies, les particules très agrandies. En réalité, les machines sont plus éloignées : le photosystème II surtout dans les empilements, le photosystème I et l’ATP synthase dans les membranes libres. Pour le cytochrome, un détour des électrons a été omis.',
      it: 'Colori e forme sono scelti, le particelle molto ingrandite. In realtà le macchine sono più distanti: il fotosistema II soprattutto nelle pile, il fotosistema I e l’ATP sintasi nelle membrane libere. Per il citocromo è stata omessa una via laterale degli elettroni.',
      en: 'Colours and shapes are chosen, and the particles are drawn far too large. In reality the machines lie further apart: photosystem II mainly in the stacks, photosystem I and ATP synthase in the free membranes. For the cytochrome complex a side route of the electrons has been left out.',
      es: 'Los colores y las formas son elegidos, y las partículas están muy ampliadas. En realidad las máquinas están más separadas: el fotosistema II sobre todo en las pilas, el fotosistema I y la ATP sintasa en las membranas libres. En el citocromo se ha omitido una vía lateral de los electrones.'
    },
    th_psii: { de: 'Photosystem II', fr: 'Photosystème II', it: 'Fotosistema II', en: 'Photosystem II', es: 'Fotosistema II' },
    th_psii_s: {
      de: 'Hier beginnt die Kette. Licht löst Elektronen aus dem Blattgrün (Chlorophyll); ersetzt werden sie durch Elektronen aus Wasser.',
      fr: 'C’est ici que la chaîne commence. La lumière arrache des électrons à la chlorophylle ; ils sont remplacés par des électrons venus de l’eau.',
      it: 'Qui comincia la catena. La luce strappa elettroni alla clorofilla; vengono sostituiti da elettroni presi dall’acqua.',
      en: 'The chain starts here. Light knocks electrons out of the chlorophyll; they are replaced by electrons taken from water.',
      es: 'Aquí empieza la cadena. La luz arranca electrones a la clorofila; se reponen con electrones tomados del agua.'
    },
    th_psii_m: {
      de: 'Für ein Sauerstoffmolekül braucht es hier vier Lichtteilchen (Photonen): Jedes löst ein Elektron, und nach dem vierten sind zwei Wassermoleküle gespalten.',
      fr: 'Pour une molécule d’oxygène, il faut ici quatre grains de lumière (photons) : chacun libère un électron, et après le quatrième deux molécules d’eau sont scindées.',
      it: 'Per una molecola di ossigeno servono qui quattro particelle di luce (fotoni): ognuna libera un elettrone, e dopo la quarta due molecole d’acqua sono scisse.',
      en: 'One molecule of oxygen takes four particles of light (photons) here: each frees one electron, and after the fourth, two water molecules have been split.',
      es: 'Para una molécula de oxígeno hacen falta aquí cuatro partículas de luz (fotones): cada una libera un electrón, y tras la cuarta quedan rotas dos moléculas de agua.'
    },
    th_wasser: { de: 'Wasserspaltung', fr: 'Scission de l’eau', it: 'Scissione dell’acqua', en: 'Water splitting', es: 'Fotólisis del agua' },
    th_wasser_s: {
      de: 'Eine kleine Gruppe aus Mangan, Calcium und Sauerstoff entzieht zwei Wassermolekülen vier Elektronen. Übrig bleiben vier Protonen und ein Sauerstoffmolekül.',
      fr: 'Un petit groupe de manganèse, de calcium et d’oxygène retire quatre électrons à deux molécules d’eau. Il reste quatre protons et une molécule d’oxygène.',
      it: 'Un piccolo gruppo di manganese, calcio e ossigeno sottrae quattro elettroni a due molecole d’acqua. Restano quattro protoni e una molecola di ossigeno.',
      en: 'A small cluster of manganese, calcium and oxygen takes four electrons from two water molecules. Four protons and one molecule of oxygen are left.',
      es: 'Un pequeño grupo de manganeso, calcio y oxígeno quita cuatro electrones a dos moléculas de agua. Quedan cuatro protones y una molécula de oxígeno.'
    },
    th_wasser_m: {
      de: 'Der Sauerstoff, den wir atmen, stammt aus diesem Wasser – nicht aus dem CO₂. Er wandert von selbst durch die Membran hinaus (Diffusion).',
      fr: 'L’oxygène que nous respirons vient de cette eau – pas du CO₂. Il traverse la membrane de lui-même et s’en va (diffusion).',
      it: 'L’ossigeno che respiriamo viene da quest’acqua – non dalla CO₂. Attraversa da solo la membrana ed esce (diffusione).',
      en: 'The oxygen we breathe comes from this water – not from the CO₂. It moves out through the membrane on its own (diffusion).',
      es: 'El oxígeno que respiramos procede de esta agua, no del CO₂. Atraviesa la membrana por sí solo y sale (difusión).'
    },
    th_lhc: { de: 'Lichtsammelkomplex', fr: 'Antenne collectrice', it: 'Complesso antenna', en: 'Light-harvesting complex', es: 'Complejo antena' },
    th_lhc_s: {
      de: 'Eine Antenne aus Eiweiss mit vielen Farbstoffen. Sie fängt Licht ein und reicht seine Energie an das Photosystem weiter.',
      fr: 'Une antenne faite de protéine et de nombreux pigments. Elle capte la lumière et transmet son énergie au photosystème.',
      it: 'Un’antenna fatta di proteina e di molti pigmenti. Cattura la luce e ne passa l’energia al fotosistema.',
      en: 'An antenna made of protein and many pigments. It captures light and passes its energy on to the photosystem.',
      es: 'Una antena de proteína con muchos pigmentos. Capta la luz y pasa su energía al fotosistema.'
    },
    th_lhc_m: {
      de: 'Die Farbstoffe sind Chlorophyll a und b und gelbe bis orange Carotinoide. Grünes Licht fangen sie am schlechtesten ein – darum sehen Blätter grün aus.',
      fr: 'Les pigments sont les chlorophylles a et b et des caroténoïdes jaunes à orange. C’est la lumière verte qu’ils captent le moins bien – voilà pourquoi les feuilles paraissent vertes.',
      it: 'I pigmenti sono le clorofille a e b e carotenoidi dal giallo all’arancione. La luce verde è quella che catturano peggio – per questo le foglie appaiono verdi.',
      en: 'The pigments are chlorophyll a and b and yellow to orange carotenoids. Green light is what they capture least well – which is why leaves look green.',
      es: 'Los pigmentos son las clorofilas a y b y carotenoides de amarillo a naranja. La luz verde es la que peor captan; por eso las hojas se ven verdes.'
    },
    th_chinon: { de: 'Plastochinon', fr: 'Plastoquinone', it: 'Plastochinone', en: 'Plastoquinone', es: 'Plastoquinona' },
    th_chinon_s: {
      de: 'Ein kleines, fettlösliches Molekül, das in der Membran wandert. Es nimmt zwei Elektronen und zwei Protonen auf und trägt sie zum Cytochrom-Komplex.',
      fr: 'Une petite molécule soluble dans les graisses, qui se déplace dans la membrane. Elle prend deux électrons et deux protons et les porte au cytochrome.',
      it: 'Una piccola molecola liposolubile che si sposta nella membrana. Prende due elettroni e due protoni e li porta al citocromo.',
      en: 'A small, fat-soluble molecule that travels within the membrane. It picks up two electrons and two protons and carries them to the cytochrome complex.',
      es: 'Una molécula pequeña y liposoluble que se mueve dentro de la membrana. Toma dos electrones y dos protones y los lleva al citocromo.'
    },
    th_chinon_m: {
      de: 'Die Protonen nimmt es auf der Aussenseite auf, im Stroma.', fr: 'Elle prend les protons du côté extérieur, dans le stroma.', it: 'I protoni li prende dal lato esterno, nello stroma.',
      en: 'It takes up the protons on the outer side, from the stroma.', es: 'Los protones los toma del lado exterior, en el estroma.'
    },
    th_b6f: { de: 'Cytochrom-b6f-Komplex', fr: 'Cytochrome b6f', it: 'Citocromo b6f', en: 'Cytochrome b6f complex', es: 'Citocromo b6f' },
    th_b6f_s: {
      de: 'Er übernimmt die Elektronen vom Plastochinon und reicht sie weiter. Die mitgebrachten Protonen entlässt er in den Innenraum.',
      fr: 'Il reçoit les électrons de la plastoquinone et les transmet. Les protons apportés, il les relâche dans l’espace intérieur.',
      it: 'Riceve gli elettroni dal plastochinone e li trasmette. I protoni portati li rilascia nello spazio interno.',
      en: 'It takes the electrons from plastoquinone and hands them on. The protons that came with them are released into the inner space.',
      es: 'Recibe los electrones de la plastoquinona y los transmite. Los protones que venían con ellos los suelta en el espacio interior.'
    },
    th_b6f_m: {
      de: 'So wirkt der Komplex als Protonenpumpe: Die Protonen kommen von aussen aus dem Stroma und landen innen im Lumen.',
      fr: 'Le complexe agit ainsi comme une pompe à protons : ils viennent de l’extérieur, du stroma, et arrivent à l’intérieur, dans le lumen.',
      it: 'Così il complesso funziona da pompa di protoni: arrivano da fuori, dallo stroma, e finiscono dentro, nel lume.',
      en: 'This makes the complex a proton pump: the protons come from outside, from the stroma, and end up inside, in the lumen.',
      es: 'Así el complejo actúa como bomba de protones: vienen de fuera, del estroma, y acaban dentro, en el lumen.'
    },
    th_pc: { de: 'Plastocyanin', fr: 'Plastocyanine', it: 'Plastocianina', en: 'Plastocyanin', es: 'Plastocianina' },
    th_pc_s: {
      de: 'Ein kleines Eiweiss im Innenraum. Es trägt jeweils ein Elektron vom Cytochrom-Komplex zum Photosystem I.',
      fr: 'Une petite protéine de l’espace intérieur. Elle porte un électron à la fois du cytochrome au photosystème I.',
      it: 'Una piccola proteina dello spazio interno. Porta un elettrone alla volta dal citocromo al fotosistema I.',
      en: 'A small protein in the inner space. It carries one electron at a time from the cytochrome complex to photosystem I.',
      es: 'Una proteína pequeña del espacio interior. Lleva un electrón cada vez del citocromo al fotosistema I.'
    },
    th_pc_m: {
      de: 'Es enthält ein Kupferatom, das ihm eine blaue Farbe gibt.', fr: 'Elle contient un atome de cuivre, qui lui donne une couleur bleue.', it: 'Contiene un atomo di rame, che le dà un colore blu.',
      en: 'It contains one copper atom, which gives it a blue colour.', es: 'Contiene un átomo de cobre, que le da un color azul.'
    },
    th_psi: { de: 'Photosystem I', fr: 'Photosystème I', it: 'Fotosistema I', en: 'Photosystem I', es: 'Fotosistema I' },
    th_psi_s: {
      de: 'Ein zweites Lichtteilchen gibt dem Elektron noch einmal Energie. Erst jetzt reicht sie, um NADPH zu bilden.',
      fr: 'Un deuxième grain de lumière redonne de l’énergie à l’électron. C’est seulement maintenant qu’elle suffit pour former du NADPH.',
      it: 'Una seconda particella di luce dà di nuovo energia all’elettrone. Solo ora basta per formare NADPH.',
      en: 'A second particle of light gives the electron another boost of energy. Only now is it enough to form NADPH.',
      es: 'Una segunda partícula de luz vuelve a dar energía al electrón. Solo ahora alcanza para formar NADPH.'
    },
    th_psi_m: {
      de: 'Die beiden Photosysteme arbeiten hintereinander. Jedes Elektron braucht also zwei Lichtteilchen für den Weg vom Wasser bis zum NADPH.',
      fr: 'Les deux photosystèmes travaillent l’un après l’autre. Chaque électron a donc besoin de deux grains de lumière pour aller de l’eau au NADPH.',
      it: 'I due fotosistemi lavorano uno dopo l’altro. Ogni elettrone ha quindi bisogno di due particelle di luce per andare dall’acqua al NADPH.',
      en: 'The two photosystems work one after the other. So each electron needs two particles of light for the journey from water to NADPH.',
      es: 'Los dos fotosistemas trabajan uno tras otro. Cada electrón necesita, pues, dos partículas de luz para ir del agua al NADPH.'
    },
    th_fd: { de: 'Ferredoxin', fr: 'Ferrédoxine', it: 'Ferredossina', en: 'Ferredoxin', es: 'Ferredoxina' },
    th_fd_s: {
      de: 'Ein kleines Eiweiss mit Eisen und Schwefel. Es übernimmt auf der Stromaseite das Elektron vom Photosystem I und trägt es zum Enzym FNR.',
      fr: 'Une petite protéine contenant du fer et du soufre. Du côté du stroma, elle reçoit l’électron du photosystème I et le porte à l’enzyme FNR.',
      it: 'Una piccola proteina con ferro e zolfo. Dal lato dello stroma riceve l’elettrone dal fotosistema I e lo porta all’enzima FNR.',
      en: 'A small protein containing iron and sulphur. On the stroma side it takes the electron from photosystem I and carries it to the FNR enzyme.',
      es: 'Una proteína pequeña con hierro y azufre. En el lado del estroma recibe el electrón del fotosistema I y lo lleva a la enzima FNR.'
    },
    th_fnr: { de: 'Enzym FNR', fr: 'Enzyme FNR', it: 'Enzima FNR', en: 'FNR enzyme', es: 'Enzima FNR' },
    th_fnr_s: {
      de: 'Die Ferredoxin-NADP⁺-Reduktase überträgt zwei Elektronen und ein Proton auf NADP⁺. So entsteht NADPH.',
      fr: 'La ferrédoxine-NADP⁺ réductase transfère deux électrons et un proton sur le NADP⁺. Ainsi se forme le NADPH.',
      it: 'La ferredossina-NADP⁺ reduttasi trasferisce due elettroni e un protone al NADP⁺. Così si forma il NADPH.',
      en: 'Ferredoxin-NADP⁺ reductase transfers two electrons and one proton to NADP⁺. This produces NADPH.',
      es: 'La ferredoxina-NADP⁺ reductasa transfiere dos electrones y un protón al NADP⁺. Así se forma el NADPH.'
    },
    th_fnr_m: {
      de: 'NADPH ist ein Träger für energiereiche Elektronen. Im Stroma gibt es sie beim Aufbau von Zucker wieder ab.',
      fr: 'Le NADPH est un transporteur d’électrons riches en énergie. Dans le stroma, il les rend lors de la fabrication du sucre.',
      it: 'Il NADPH è un trasportatore di elettroni ricchi di energia. Nello stroma li cede di nuovo durante la costruzione dello zucchero.',
      en: 'NADPH is a carrier of high-energy electrons. In the stroma it gives them up again when sugar is built.',
      es: 'El NADPH es un transportador de electrones ricos en energía. En el estroma los cede de nuevo al fabricar azúcar.'
    },
    th_syn: { de: 'ATP-Synthase', fr: 'ATP synthase', it: 'ATP sintasi', en: 'ATP synthase', es: 'ATP sintasa' },
    th_syn_s: {
      de: 'Eine winzige Turbine. Protonen strömen durch sie zurück ins Stroma und drehen den Rotor; im Kopf entsteht dabei ATP, der Energieträger der Zelle.',
      fr: 'Une turbine minuscule. Les protons la traversent pour retourner dans le stroma et font tourner le rotor ; dans la tête se forme l’ATP, le porteur d’énergie de la cellule.',
      it: 'Una turbina minuscola. I protoni la attraversano per tornare nello stroma e fanno girare il rotore; nella testa si forma ATP, il vettore di energia della cellula.',
      en: 'A tiny turbine. Protons flow through it back into the stroma and turn the rotor; in the head this produces ATP, the cell’s energy carrier.',
      es: 'Una turbina diminuta. Los protones la atraviesan de vuelta al estroma y hacen girar el rotor; en la cabeza se forma ATP, el portador de energía de la célula.'
    },
    th_syn_m: {
      de: 'Bei jeder vollen Umdrehung entstehen drei ATP. Ohne Licht versiegt der Strom der Protonen, und der Rotor bleibt stehen.',
      fr: 'À chaque tour complet se forment trois ATP. Sans lumière, le courant de protons se tarit et le rotor s’arrête.',
      it: 'A ogni giro completo si formano tre ATP. Senza luce il flusso di protoni si esaurisce e il rotore si ferma.',
      en: 'Each full turn produces three ATP. Without light the flow of protons runs dry and the rotor stops.',
      es: 'En cada vuelta completa se forman tres ATP. Sin luz, la corriente de protones se agota y el rotor se detiene.'
    },
    th_rotor: { de: 'Rotor', fr: 'Rotor', it: 'Rotore', en: 'Rotor', es: 'Rotor' },
    th_rotor_s: {
      de: 'Ein Ring aus gleichen Bausteinen in der Membran. Jedes Proton, das hindurchgeht, dreht ihn ein Stück weiter; die Achse überträgt die Drehung in den Kopf.',
      fr: 'Un anneau de pièces identiques dans la membrane. Chaque proton qui passe le fait avancer d’un cran ; l’axe transmet la rotation à la tête.',
      it: 'Un anello di pezzi uguali nella membrana. Ogni protone che passa lo fa avanzare di uno scatto; l’asse trasmette la rotazione alla testa.',
      en: 'A ring of identical units in the membrane. Each proton that passes turns it one step further; the shaft carries the rotation up into the head.',
      es: 'Un anillo de piezas iguales en la membrana. Cada protón que pasa lo hace avanzar un paso; el eje transmite el giro a la cabeza.'
    },
    th_rotor_m: {
      de: 'Im Chloroplasten des Spinats hat der Ring 14 Bausteine. Für eine Umdrehung braucht es dort also 14 Protonen.',
      fr: 'Dans le chloroplaste de l’épinard, l’anneau compte 14 pièces. Il lui faut donc 14 protons pour un tour.',
      it: 'Nel cloroplasto dello spinacio l’anello ha 14 pezzi. Lì servono quindi 14 protoni per un giro.',
      en: 'In the spinach chloroplast the ring has 14 units. So one turn takes 14 protons there.',
      es: 'En el cloroplasto de la espinaca el anillo tiene 14 piezas. Allí hacen falta, pues, 14 protones para una vuelta.'
    },
    th_membran: { de: 'Thylakoidmembran', fr: 'Membrane du thylakoïde', it: 'Membrana tilacoidale', en: 'Thylakoid membrane', es: 'Membrana tilacoidal' },
    th_membran_s: {
      de: 'Eine Doppelschicht aus fettähnlichen Molekülen (Lipiden): Köpfe nach aussen, Schwänze nach innen. Protonen kommen kaum hindurch.',
      fr: 'Une double couche de molécules grasses (lipides) : têtes vers l’extérieur, queues vers l’intérieur. Les protons ne la traversent presque pas.',
      it: 'Un doppio strato di molecole grasse (lipidi): teste verso l’esterno, code verso l’interno. I protoni quasi non la attraversano.',
      en: 'A double layer of fat-like molecules (lipids): heads facing out, tails facing in. Protons can hardly get through it.',
      es: 'Una doble capa de moléculas grasas (lípidos): cabezas hacia fuera, colas hacia dentro. Los protones apenas pueden atravesarla.'
    },
    th_membran_m: {
      de: 'Die Membran ist flüssig wie ein Ölfilm: Lipide und Eiweisse bewegen sich darin seitlich. Sie ist dicht mit Eiweissen besetzt.',
      fr: 'La membrane est fluide comme un film d’huile : lipides et protéines s’y déplacent latéralement. Elle est très riche en protéines.',
      it: 'La membrana è fluida come un velo d’olio: lipidi e proteine vi si spostano lateralmente. È fittamente occupata da proteine.',
      en: 'The membrane is fluid like a film of oil: lipids and proteins move sideways within it. It is densely packed with proteins.',
      es: 'La membrana es fluida como una película de aceite: lípidos y proteínas se desplazan lateralmente en ella. Está densamente ocupada por proteínas.'
    },
    th_lumen: { de: 'Innenraum (Lumen)', fr: 'Espace intérieur (lumen)', it: 'Spazio interno (lume)', en: 'Inner space (lumen)', es: 'Espacio interior (lumen)' },
    th_lumen_s: {
      de: 'Hier stauen sich die Protonen: aus dem gespaltenen Wasser und vom Cytochrom-Komplex. Der Innenraum wird dadurch saurer als das Stroma.',
      fr: 'Ici les protons s’accumulent : ceux qui viennent de l’eau et ceux du cytochrome. L’espace intérieur devient ainsi plus acide que le stroma.',
      it: 'Qui i protoni si accumulano: quelli dell’acqua scissa e quelli del citocromo. Lo spazio interno diventa così più acido dello stroma.',
      en: 'Protons build up here: from the split water and from the cytochrome complex. This makes the inner space more acidic than the stroma.',
      es: 'Aquí se acumulan los protones: los que vienen del agua y los del citocromo. Así el espacio interior se vuelve más ácido que el estroma.'
    },
    th_lumen_m: {
      de: 'Dieser Unterschied ist gespeicherte Energie, wie Wasser hinter einer Staumauer. Der Weg zurück führt durch die ATP-Synthase.',
      fr: 'Cette différence est de l’énergie stockée, comme l’eau derrière un barrage. Le chemin du retour passe par l’ATP synthase.',
      it: 'Questa differenza è energia accumulata, come l’acqua dietro una diga. La via del ritorno passa per l’ATP sintasi.',
      en: 'This difference is stored energy, like water behind a dam. The way back leads through the ATP synthase.',
      es: 'Esta diferencia es energía almacenada, como el agua tras una presa. El camino de vuelta pasa por la ATP sintasa.'
    },
    th_stroma: { de: 'Stroma', fr: 'Stroma', it: 'Stroma', en: 'Stroma', es: 'Estroma' },
    th_stroma_s: {
      de: 'Die Flüssigkeit um die Thylakoide. Hier werden ATP und NADPH gebraucht: Mit ihnen baut der Calvin-Zyklus aus CO₂ Zucker.',
      fr: 'Le liquide qui entoure les thylakoïdes. C’est ici que l’ATP et le NADPH sont utilisés : avec eux, le cycle de Calvin fabrique du sucre à partir du CO₂.',
      it: 'Il liquido attorno ai tilacoidi. Qui servono ATP e NADPH: con essi il ciclo di Calvin costruisce zucchero dalla CO₂.',
      en: 'The fluid around the thylakoids. This is where ATP and NADPH are used: with them the Calvin cycle builds sugar from CO₂.',
      es: 'El líquido que rodea los tilacoides. Aquí se usan el ATP y el NADPH: con ellos el ciclo de Calvin fabrica azúcar a partir del CO₂.'
    },
    th_r_schritt: { de: 'Schritt', fr: 'Étape', it: 'Passo', en: 'Step', es: 'Paso' },
    th_alles: { de: 'Alles läuft', fr: 'Tout ensemble', it: 'Tutto insieme', en: 'All running', es: 'Todo a la vez' },
    th_s1: { de: '1 Licht', fr: '1 Lumière', it: '1 Luce', en: '1 Light', es: '1 Luz' },
    th_s2: { de: '2 Wasser', fr: '2 Eau', it: '2 Acqua', en: '2 Water', es: '2 Agua' },
    th_s3: { de: '3 Elektronen', fr: '3 Électrons', it: '3 Elettroni', en: '3 Electrons', es: '3 Electrones' },
    th_s4: { de: '4 Protonen', fr: '4 Protons', it: '4 Protoni', en: '4 Protons', es: '4 Protones' },
    th_s5: { de: '5 NADPH', fr: '5 NADPH', it: '5 NADPH', en: '5 NADPH', es: '5 NADPH' },
    th_s6: { de: '6 ATP', fr: '6 ATP', it: '6 ATP', en: '6 ATP', es: '6 ATP' },
    th_r_licht: { de: 'Licht', fr: 'Lumière', it: 'Luce', en: 'Light', es: 'Luz' },
    th_l_aus: { de: 'Aus', fr: 'Éteinte', it: 'Spenta', en: 'Off', es: 'Apagada' },
    th_l_schwach: { de: 'Schwach', fr: 'Faible', it: 'Debole', en: 'Dim', es: 'Débil' },
    th_l_hell: { de: 'Hell', fr: 'Forte', it: 'Forte', en: 'Bright', es: 'Intensa' },
    th_sag_alles: {
      de: 'Alles zusammen: Licht treibt Elektronen vom Wasser bis zum NADPH. Unterwegs stauen sich Protonen, die die ATP-Synthase drehen.',
      fr: 'Tout ensemble : la lumière pousse les électrons de l’eau jusqu’au NADPH. En chemin s’accumulent des protons qui font tourner l’ATP synthase.',
      it: 'Tutto insieme: la luce spinge gli elettroni dall’acqua fino al NADPH. Lungo la via si accumulano protoni che fanno girare l’ATP sintasi.',
      en: 'All together: light drives electrons from water to NADPH. Along the way protons build up and turn the ATP synthase.',
      es: 'Todo a la vez: la luz impulsa los electrones del agua hasta el NADPH. Por el camino se acumulan protones que hacen girar la ATP sintasa.'
    },
    th_sag_s1: {
      de: 'Schritt 1: Licht trifft die Antennen. Seine Energie wandert zum Photosystem und löst dort ein Elektron.',
      fr: 'Étape 1 : la lumière frappe les antennes. Son énergie gagne le photosystème et y libère un électron.',
      it: 'Passo 1: la luce colpisce le antenne. La sua energia raggiunge il fotosistema e lì libera un elettrone.',
      en: 'Step 1: light hits the antennae. Its energy travels to the photosystem and frees an electron there.',
      es: 'Paso 1: la luz llega a las antenas. Su energía pasa al fotosistema y allí libera un electrón.'
    },
    th_sag_s2: {
      de: 'Schritt 2: Die Mangan-Gruppe holt Ersatz aus Wasser. Aus zwei Wassermolekülen werden vier Protonen und ein Sauerstoffmolekül.',
      fr: 'Étape 2 : le groupe de manganèse tire de l’eau des électrons de rechange. Deux molécules d’eau donnent quatre protons et une molécule d’oxygène.',
      it: 'Passo 2: il gruppo di manganese prende dall’acqua elettroni di ricambio. Due molecole d’acqua danno quattro protoni e una molecola di ossigeno.',
      en: 'Step 2: the manganese cluster takes replacement electrons from water. Two water molecules become four protons and one molecule of oxygen.',
      es: 'Paso 2: el grupo de manganeso toma del agua electrones de repuesto. Dos moléculas de agua dan cuatro protones y una molécula de oxígeno.'
    },
    th_sag_s3: {
      de: 'Schritt 3: Die Elektronen wandern von Träger zu Träger: Plastochinon, Cytochrom-Komplex, Plastocyanin, Photosystem I.',
      fr: 'Étape 3 : les électrons passent de porteur en porteur : plastoquinone, cytochrome, plastocyanine, photosystème I.',
      it: 'Passo 3: gli elettroni passano da un trasportatore all’altro: plastochinone, citocromo, plastocianina, fotosistema I.',
      en: 'Step 3: the electrons pass from carrier to carrier: plastoquinone, cytochrome complex, plastocyanin, photosystem I.',
      es: 'Paso 3: los electrones pasan de un transportador a otro: plastoquinona, citocromo, plastocianina, fotosistema I.'
    },
    th_sag_s4: {
      de: 'Schritt 4: Im Innenraum stauen sich die Protonen. Durch die Membran selbst kommen sie nicht zurück.',
      fr: 'Étape 4 : les protons s’accumulent dans l’espace intérieur. Ils ne peuvent pas revenir à travers la membrane elle-même.',
      it: 'Passo 4: nello spazio interno si accumulano i protoni. Attraverso la membrana stessa non possono tornare indietro.',
      en: 'Step 4: protons build up in the inner space. They cannot get back through the membrane itself.',
      es: 'Paso 4: los protones se acumulan en el espacio interior. No pueden volver a través de la propia membrana.'
    },
    th_sag_s5: {
      de: 'Schritt 5: Ferredoxin bringt die Elektronen zum Enzym FNR. Mit einem Proton wird aus NADP⁺ das NADPH.',
      fr: 'Étape 5 : la ferrédoxine apporte les électrons à l’enzyme FNR. Avec un proton, le NADP⁺ devient du NADPH.',
      it: 'Passo 5: la ferredossina porta gli elettroni all’enzima FNR. Con un protone il NADP⁺ diventa NADPH.',
      en: 'Step 5: ferredoxin brings the electrons to the FNR enzyme. With one proton, NADP⁺ becomes NADPH.',
      es: 'Paso 5: la ferredoxina lleva los electrones a la enzima FNR. Con un protón, el NADP⁺ se convierte en NADPH.'
    },
    th_sag_s6: {
      de: 'Schritt 6: Die Protonen strömen durch die ATP-Synthase. Der Rotor dreht sich, und aus ADP und Phosphat wird ATP.',
      fr: 'Étape 6 : les protons traversent l’ATP synthase. Le rotor tourne, et l’ADP et le phosphate deviennent de l’ATP.',
      it: 'Passo 6: i protoni attraversano l’ATP sintasi. Il rotore gira, e da ADP e fosfato si forma ATP.',
      en: 'Step 6: the protons flow through the ATP synthase. The rotor turns, and ADP and phosphate become ATP.',
      es: 'Paso 6: los protones atraviesan la ATP sintasa. El rotor gira, y el ADP y el fosfato se convierten en ATP.'
    },
    th_sag_aus: {
      de: 'Ohne Licht steht die Kette. Die ATP-Synthase läuft noch, bis der Vorrat an Protonen verbraucht ist.',
      fr: 'Sans lumière, la chaîne s’arrête. L’ATP synthase tourne encore jusqu’à épuisement de la réserve de protons.',
      it: 'Senza luce la catena si ferma. L’ATP sintasi gira ancora finché la riserva di protoni non è esaurita.',
      en: 'Without light the chain stops. The ATP synthase keeps running until the store of protons is used up.',
      es: 'Sin luz la cadena se detiene. La ATP sintasa sigue girando hasta agotar la reserva de protones.'
    },
    th_sag_schwach: {
      de: 'Wenig Licht: Alles läuft langsamer, und es stauen sich weniger Protonen.', fr: 'Peu de lumière : tout ralentit, et moins de protons s’accumulent.', it: 'Poca luce: tutto rallenta e si accumulano meno protoni.',
      en: 'Little light: everything slows down, and fewer protons build up.', es: 'Poca luz: todo va más despacio y se acumulan menos protones.'
    },
    th_sag_hell: {
      de: 'Viel Licht: Die Kette läuft zügig, und die ATP-Synthase dreht sich schneller.', fr: 'Beaucoup de lumière : la chaîne avance vite et l’ATP synthase tourne plus vite.', it: 'Molta luce: la catena corre e l’ATP sintasi gira più in fretta.',
      en: 'Plenty of light: the chain runs briskly and the ATP synthase turns faster.', es: 'Mucha luz: la cadena avanza deprisa y la ATP sintasa gira más rápido.'
    },
    th_q1: {
      de: 'Lichtreaktion der Fotosynthese nach gängigen Lehrbüchern (z. B. Strasburger, Lehrbuch der Pflanzenwissenschaften; Taiz und Zeiger, Physiologie der Pflanzen; Campbell, Biologie).',
      fr: 'Phase lumineuse de la photosynthèse d’après les manuels courants (p. ex. Strasburger ; Taiz et Zeiger, Plant Physiology ; Campbell, Biologie).',
      it: 'Fase luminosa della fotosintesi secondo i comuni manuali (ad es. Strasburger; Taiz e Zeiger, Fisiologia vegetale; Campbell, Biologia).',
      en: 'Light reactions of photosynthesis following standard textbooks (e.g. Strasburger; Taiz and Zeiger, Plant Physiology; Campbell, Biology).',
      es: 'Fase luminosa de la fotosíntesis según los manuales habituales (p. ej. Strasburger; Taiz y Zeiger, Fisiología vegetal; Campbell, Biología).'
    },
    th_q2: {
      de: 'Bau der ATP-Synthase des Chloroplasten (Ring aus 14 Bausteinen): Hahn und Mitautoren, Science 360 (2018), eaat4318.',
      fr: 'Structure de l’ATP synthase du chloroplaste (anneau de 14 pièces) : Hahn et coll., Science 360 (2018), eaat4318.',
      it: 'Struttura dell’ATP sintasi del cloroplasto (anello di 14 pezzi): Hahn e coll., Science 360 (2018), eaat4318.',
      en: 'Structure of the chloroplast ATP synthase (ring of 14 units): Hahn et al., Science 360 (2018), eaat4318.',
      es: 'Estructura de la ATP sintasa del cloroplasto (anillo de 14 piezas): Hahn y col., Science 360 (2018), eaat4318.'
    },
    th_q3: {
      de: 'Das Modell ist vereinfacht: Formen, Farben, Abstände und die Grösse der Teilchen sind zur Verdeutlichung gewählt.',
      fr: 'Le modèle est simplifié : formes, couleurs, distances et taille des particules sont choisies pour la clarté.',
      it: 'Il modello è semplificato: forme, colori, distanze e dimensione delle particelle sono scelti per chiarezza.',
      en: 'The model is simplified: shapes, colours, distances and the size of the particles are chosen for clarity.',
      es: 'El modelo está simplificado: las formas, los colores, las distancias y el tamaño de las partículas se han elegido para mayor claridad.'
    }
  });
})();
