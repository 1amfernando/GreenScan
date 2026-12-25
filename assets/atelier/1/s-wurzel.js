/* GreenScan · Atelier · Szene „Die Wurzel" (wurzel)
 *
 * Ein Bodenblock, vorn aufgeschnitten: Streu, dunkler Oberboden, hellerer Unterboden, Steine. Davor liegt das Wurzelwerk
 * frei auf der Schnittflaeche (wie an einer Profilgrube). Fuenf Wurzelformen, dazu Regen.
 *
 *   1. Masse zuerst (`M`): 1 Einheit ≈ 0,45 m. Die Bodenoberflaeche liegt in der Gruppe `welt` bei y = 0, der Wurzelhals im Ursprung.
 *   2. Jede Form wird GERECHNET (Hauptwurzel → Seitenwurzeln → Feinwurzeln, jede erbt ihre Dicke) und gebaut, wenn sie zum
 *      ersten Mal gewaehlt wird. In der Gruppe haengt nur die gezeigte Form; die uebrigen raeumt `weg()`.
 *   3. Regen: Tropfen fallen, eine dunkle Naessefront wandert im Boden nach unten (Shader, eine Zahl), die Poren fuellen sich,
 *      die Wurzeln nehmen mehr Wasser auf. `wechsel` setzt nur Ziele, `bild()` fuehrt nach.
 *
 * Fachlich (Lehrbuch): Wurzeln nehmen Wasser und geloeste Mineralstoffe vor allem ueber die jungen Feinwurzeln auf; sie atmen und
 * brauchen dafuer Sauerstoff aus den luftgefuellten Poren des Bodens. Zucker kommt aus den Blaettern. Wurzelsysteme: allorhiz
 * (Hauptwurzel mit Seitenwurzeln; Pfahl-, Herz-, Senkerwurzel) und homorhiz (Bueschelwurzel der Graeser); Rueben speichern.
 */
(function () {
  'use strict';
  var A = window.GSAtelier;
  if (!A) return;

  A.szene({
    id: 'wurzel', reihe: 'pflanze', breite: 2, eltern: 'baum', flaechen: ['boden', 'borke', 'faser', 'glatt', 'holz'],
    titel: 'wz_titel', satz: 'wz_satz', mehr: 'wz_mehr', quellen: ['wz_q1', 'wz_q2', 'wz_q3'],

    baue: function (w) {
      var T = w.THREE, H = w.H, g = w.gruppe, q = w.q;

      /* ---------- 1 · Masse ---------- */
      var M = { halb: 1.75, tief: 3.0, dick: 1.2, oben: 1.0, streu: 0.05, ober: 0.6, unter: 2.4 };   // Block: halbe Breite, Tiefe, Dicke nach hinten; Hoehe der Oberflaeche in der Szene; Grenzen der Schichten
      function V(x, y, z) { return new T.Vector3(x, y, z); }
      var welt = new T.Group(); welt.position.y = M.oben; g.add(welt);
      var Y = V(0, 1, 0), _t = V(0, 0, 0), _n = V(0, 0, 0), _b = V(0, 0, 0), _fc = { r: 1, g: 1, b: 1 };
      function lin(c, r, gg, b) { c.r = Math.pow(r, 2.2); c.g = Math.pow(gg, 2.2); c.b = Math.pow(b, 2.2); }   // Bildschirmfarbe → Rechenfarbe

      /* ---------- 2 · Rohre und Netze ---------- */
      function Bau() { return { p: [], n: [], u: [], c: [], i: [] }; }
      function rohrIn(B, pts, rad, rund, farbe, uRep, vMass) {
        var n = pts.length, basis = B.p.length / 3, i, j, lang = 0, R1 = rund + 1, c, s, nx, ny, nz, wk, p;
        _t.subVectors(pts[1], pts[0]).normalize();
        if (Math.abs(_t.z) < 0.9) _n.set(0, 0, 1); else _n.set(1, 0, 0);
        for (i = 0; i < n; i++) {
          p = pts[i];
          if (i === 0) _t.subVectors(pts[1], p); else if (i === n - 1) _t.subVectors(p, pts[n - 2]); else _t.subVectors(pts[i + 1], pts[i - 1]);
          _t.normalize(); _n.addScaledVector(_t, -_n.dot(_t)).normalize(); _b.crossVectors(_t, _n);
          if (i) lang += p.distanceTo(pts[i - 1]);
          farbe(_fc, p, rad[i], i / (n - 1));
          for (j = 0; j <= rund; j++) {
            wk = j / rund * Math.PI * 2; c = Math.cos(wk); s = Math.sin(wk);
            nx = c * _n.x + s * _b.x; ny = c * _n.y + s * _b.y; nz = c * _n.z + s * _b.z;
            B.p.push(p.x + nx * rad[i], p.y + ny * rad[i], p.z + nz * rad[i]); B.n.push(nx, ny, nz); B.u.push(j / rund * uRep, lang * vMass); B.c.push(_fc.r, _fc.g, _fc.b);
          }
        }
        for (i = 0; i < n - 1; i++) for (j = 0; j < rund; j++) { var a = basis + i * R1 + j, b2 = a + R1; B.i.push(a, b2, a + 1, b2, b2 + 1, a + 1); }
      }
      function netz(B, mat) {
        var geo = new T.BufferGeometry();
        geo.setAttribute('position', new T.Float32BufferAttribute(B.p, 3));
        if (B.n.length) geo.setAttribute('normal', new T.Float32BufferAttribute(B.n, 3));
        if (B.u.length) geo.setAttribute('uv', new T.Float32BufferAttribute(B.u, 2));
        if (B.c.length) geo.setAttribute('color', new T.Float32BufferAttribute(B.c, 3));
        if (B.i.length) geo.setIndex(B.i);
        if (!B.n.length) geo.computeVertexNormals();
        var m = new T.Mesh(geo, mat); m.castShadow = q.schatten; m.receiveShadow = q.schatten; return m;
      }
      /** Ein Viereck-Gitter in die Liste: punkt(u, v, ziel{x,y,z}), farbe(c, x, y, z). */
      function gitter(B, nu, nv, punkt, farbe, uvMass, wenden) {
        var basis = B.p.length / 3, iu, iv, o = { x: 0, y: 0, z: 0 };
        for (iu = 0; iu <= nu; iu++) for (iv = 0; iv <= nv; iv++) {
          punkt(iu / nu, iv / nv, o); B.p.push(o.x, o.y, o.z); B.u.push((o.x + o.z) * uvMass, o.y * uvMass + o.z * uvMass * 0.3);
          farbe(_fc, o.x, o.y, o.z); B.c.push(_fc.r, _fc.g, _fc.b);
        }
        for (iu = 0; iu < nu; iu++) for (iv = 0; iv < nv; iv++) { var a = basis + iu * (nv + 1) + iv, b2 = a + nv + 1; if (wenden) B.i.push(a, b2, a + 1, a + 1, b2, b2 + 1); else B.i.push(a, a + 1, b2, a + 1, b2 + 1, b2); }
      }

      /* ---------- 3 · Der Bodenblock ---------- */
      var NASS = { gsFront: { value: 9 }, gsStark: { value: 0 } };   // Naessefront (Hoehe in der Szene) und ihre Staerke
      function nassFlick(m, name) {
        m.onBeforeCompile = function (sh) {
          sh.uniforms.gsFront = NASS.gsFront; sh.uniforms.gsStark = NASS.gsStark;
          sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 gsOrt;')
            .replace('#include <begin_vertex>', '#include <begin_vertex>\ngsOrt = ( modelMatrix * vec4( transformed, 1.0 ) ).xyz;');
          sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 gsOrt;\nuniform float gsFront, gsStark;')
            .replace('#include <color_fragment>', '#include <color_fragment>\nfloat gsN = gsStark * smoothstep( gsFront - 0.1, gsFront + 0.1, gsOrt.y + 0.07 * sin( gsOrt.x * 4.3 ) + 0.04 * sin( gsOrt.x * 11.0 + gsOrt.z * 7.0 ) );\ndiffuseColor.rgb *= mix( vec3( 1.0 ), vec3( 0.5, 0.52, 0.6 ), gsN );');
        };
        m.customProgramCacheKey = function () { return 'gs-wurzel-nass-' + name; };
        return m;
      }
      function bodenRand(x) { return -M.tief - 0.1 * H.rausch(x * 1.3, 3.3, 2) - 0.05 * H.rausch(x * 4, 1, 5); }       // der untere Rand ist gebrochen, nicht gesaegt
      function obenBei(x, z) { return 0.035 * H.rausch(x * 1.7, z * 1.7, 3) * Math.min(1, Math.abs(z) * 5); }          // sanfte Wellen, an der Schnittkante eben
      function erdfarbe(c, x, y, z) {                              // y = Hoehe (0 = Oberflaeche): Streu → Oberboden → Unterboden → Gestein
        var d = -y, wl = 0.05 * H.rausch(x * 1.6, z * 1.6 + 4, 7), n = 0.84 + 0.32 * H.wolke(x * 2.4, y * 5, z * 2.4 + 2, 3);
        var a = H.klemm((d - M.streu) / 0.03, 0, 1), b = H.klemm((d - M.ober - wl) / 0.16, 0, 1), e = H.klemm((d - M.unter - wl * 2) / 0.3, 0, 1);
        var r = 0.4 - 0.1 * a, gg = 0.26 - 0.06 * a, bb = 0.14 - 0.01 * a;                       // Streu (rotbraun) → Oberboden (schwarzbraun)
        r += (0.6 - r) * b; gg += (0.45 - gg) * b; bb += (0.29 - bb) * b;                         // → Unterboden (ocker)
        r += (0.6 - r) * e; gg += (0.56 - gg) * e; bb += (0.48 - bb) * e;                         // → verwittertes Gestein (graubeige)
        var fleck = b * (1 - e) * Math.max(0, H.rausch(x * 5, y * 5, z * 5 + 9) - 0.25) * 0.5;       // Rostflecken im Unterboden
        lin(c, (r + fleck * 0.12) * n, (gg - fleck * 0.04) * n, (bb - fleck * 0.1) * n);
      }
      var erdMat = nassFlick(H.haut({ art: 'boden', ecken: true, rau: 1, relief: 0.035, mass: [1, 1] }), 'erde');
      var obenMat = nassFlick(H.haut({ art: 'boden', ecken: true, rau: 1, relief: 0.03, mass: [1, 1] }), 'oben');
      var erde, deckel;
      (function () {
        var B = Bau(), nx = q.seg(56), ny = q.seg(26), nz = q.seg(10), Hb = M.halb;
        /* Schnittflaeche vorn (z = 0): fein geteilt, leicht uneben */
        gitter(B, nx, ny, function (u, v, o) { o.x = -Hb + 2 * Hb * u; o.y = v * bodenRand(o.x); o.z = 0.02 * H.rausch(o.x * 6, o.y * 6, 4) * Math.sin(Math.min(1, v * 4) * Math.PI / 2) * Math.sin(Math.min(1, Math.min(u, 1 - u) * 14) * Math.PI / 2); }, function (c, x, y, z) { erdfarbe(c, x, y, z); }, 0.5, true);
        /* Seiten, Rueckwand, Unterseite */
        gitter(B, nz, ny, function (u, v, o) { o.x = Hb; o.z = -M.dick * u; o.y = obenBei(o.x, o.z) * (1 - v) + v * bodenRand(o.x + o.z); }, function (c, x, y, z) { erdfarbe(c, x, y, z); c.r *= 0.8; c.g *= 0.8; c.b *= 0.8; }, 0.5, true);
        gitter(B, nz, ny, function (u, v, o) { o.x = -Hb; o.z = -M.dick * u; o.y = obenBei(o.x, o.z) * (1 - v) + v * bodenRand(o.x - o.z); }, function (c, x, y, z) { erdfarbe(c, x, y, z); c.r *= 0.8; c.g *= 0.8; c.b *= 0.8; }, 0.5, false);
        gitter(B, nx, ny, function (u, v, o) { o.x = -Hb + 2 * Hb * u; o.z = -M.dick; o.y = obenBei(o.x, o.z) * (1 - v) + v * bodenRand(o.x + (u > 0.5 ? -1 : 1) * M.dick * 0 + 0.0) ; }, function (c, x, y, z) { erdfarbe(c, x, y, z); c.r *= 0.7; c.g *= 0.7; c.b *= 0.7; }, 0.5, false);
        gitter(B, nx, 2, function (u, v, o) { o.x = -Hb + 2 * Hb * u; o.z = -M.dick * v; o.y = bodenRand(o.x); }, function (c, x, y, z) { erdfarbe(c, x, y, z); c.r *= 0.5; c.g *= 0.5; c.b *= 0.5; }, 0.5, false);
        erde = netz(B, erdMat); erde.castShadow = false; erde.receiveShadow = false; welt.add(erde);   // die Wand nimmt keinen Schatten: Stamm und Ruebe wuerfen sonst dunkle Flecken weit neben sich
        /* Oberflaeche: Streu */
        var D = Bau();
        gitter(D, q.seg(30), nz, function (u, v, o) { o.x = -Hb + 2 * Hb * u; o.z = -M.dick * v; o.y = obenBei(o.x, o.z); }, function (c, x, y, z) { var n = 0.75 + 0.5 * H.wolke(x * 3, z * 3, 6, 3); lin(c, 0.36 * n, 0.25 * n, 0.15 * n); }, 0.8, false);
        deckel = netz(D, obenMat); deckel.castShadow = false; welt.add(deckel);
      })();

      /* Steine: im Unterboden mehr, im Oberboden kaum */
      var zs = H.zufall(53), steinOrte = [];
      var steinMat = nassFlick(H.haut({ art: 'glatt', farbe: '#5e5a50', rau: 0.95, relief: 0.012 }), 'stein');
      var steine = H.zellen({
        form: 'kugel', n: [16, 22, 28][q.stufe], material: steinMat, unruhe: 0.24, samen: 6,
        setze: function (n, o) {
          var x = (zs() * 2 - 1) * (M.halb - 0.15), d = n < 3 ? 0.25 + zs() * 0.3 : 0.8 + Math.pow(zs(), 0.6) * 2.0, gr = 0.045 + zs() * 0.1 * (0.4 + d / 2.4);
          if (d > M.tief - 0.2) d = M.tief - 0.2;
          o.position.set(x, -d, gr * 0.15); o.scale.set(gr * (1.1 + zs() * 0.9), gr * (0.6 + zs() * 0.5), gr * 0.75); o.rotation.set(0, 0, (zs() - 0.5) * 0.9);
          steinOrte.push({ x: x, y: -d, r: gr * 1.6 });
        },
        farbe: function (n, c) { var f = 0.7 + zs() * 0.45; c.setRGB(f, f * 0.97, f * 0.9); }
      });
      steine.receiveShadow = q.schatten; welt.add(steine);

      /* Poren: kleine Hohlraeume in der Schnittflaeche. Trocken sind sie dunkel (Luft), bei Regen fuellen sie sich mit Wasser. */
      var zp = H.zufall(77), poren = [];
      var porenMat = new T.MeshBasicMaterial({ color: 0x0e0906 }), PORE_LUFT = new T.Color(0x0e0906), PORE_WASSER = new T.Color(0x2a5a86), PORE_HELL = new T.Color(0x6a5030);   // unbeleuchtet: liest sich als Loch
      var porenNetz = H.zellen({
        form: 'kugel', n: [26, 36, 46][q.stufe], material: porenMat, unruhe: 0.3, samen: 9, seg: 6,
        setze: function (n, o) {
          var x = (zp() * 2 - 1) * (M.halb - 0.2), d = n % 3 === 0 ? 0.65 + zp() * 1.9 : 0.1 + zp() * 0.5, gr = (d < M.ober ? 0.04 + zp() * 0.04 : 0.022 + zp() * 0.026);
          o.position.set(x, -d, 0.004); o.scale.set(gr * (1 + zp() * 1.4), gr * (0.5 + zp() * 0.5), 0.012); o.rotation.set(0, 0, (zp() - 0.5) * 2.4);
          poren.push(V(x, -d, 0.03));
        }
      });
      porenNetz.castShadow = false; steine.castShadow = false; welt.add(porenNetz);

      /* Streu: Laub und Zweiglein auf der Oberflaeche */
      var streuMat = nassFlick(new T.MeshLambertMaterial({ color: 0xffffff, side: T.DoubleSide }), 'streu');
      (function () {
        var P = [], z = H.zufall(41), i, geo, d = new T.Object3D(), fc = new T.Color();
        var U3 = [[0, 0, 0], [0.3, 0.07, 0.3], [0.34, 0.08, 0.62], [0, 0, 1], [-0.34, 0.08, 0.62], [-0.3, 0.07, 0.3], [0.02, 0, -0.22], [-0.02, 0, -0.22]], F3 = [0, 1, 2, 0, 2, 3, 0, 3, 4, 0, 4, 5, 0, 7, 6], k3;   // Blattform: Spreite mit Mittelfalz und Stiel
        for (k3 = 0; k3 < F3.length; k3++) P.push(U3[F3[k3]][0], U3[F3[k3]][1], U3[F3[k3]][2]);
        geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute(P, 3)); geo.computeVertexNormals();
        var n = [110, 180, 260][q.stufe], m = new T.InstancedMesh(geo, streuMat, n);
        for (i = 0; i < n; i++) {
          var x = (z() * 2 - 1) * (M.halb - 0.06), zz = -z() * (M.dick - 0.06) - 0.01, nah = Math.sqrt(x * x + zz * zz);
          if (nah < 0.3) x += x < 0 ? -0.3 : 0.3;
          d.position.set(x, obenBei(x, zz) + 0.008 + z() * 0.02, zz); d.rotation.set((z() - 0.5) * 0.5, z() * 6.3, (z() - 0.5) * 0.5); d.scale.setScalar(0.13 + z() * 0.1); d.updateMatrix(); m.setMatrixAt(i, d.matrix);
          var f = 0.5 + z() * 0.6; fc.setRGB(Math.pow(0.5 * f, 2.2), Math.pow((0.27 + z() * 0.12) * f, 2.2), Math.pow(0.13 * f, 2.2)); m.setColorAt(i, fc);
        }
        m.frustumCulled = false; m.receiveShadow = q.schatten; welt.add(m);
      })();

      /* ---------- 4 · Die Wurzelformen ---------- */
      var pflanzeG = new T.Group(); welt.add(pflanzeG);
      var gebaut = {}, stroeme = [], folgeStoff = null;
      var RUND = [[6, 4, 3], [8, 5, 3], [12, 6, 4]][q.stufe];
      var FEIN = [0.55, 0.9, 1.5][q.stufe];

      function baueForm(id) {
        var rnd = H.zufall({ pfahl: 3, herz: 7, flach: 12, buschel: 19, speicher: 23 }[id]), i, k;
        var bH = Bau(), bS = Bau(), bF = Bau(), wurzeln = [], G = new T.Group(), spross = new T.Group(); G.add(spross);
        function farbeW(c, p, r, u) {                                // dicke Wurzeln braun verkorkt, junge Spitzen hell
          var k2 = H.klemm(r / 0.05, 0, 1), n = 0.88 + 0.24 * H.rausch(p.x * 7, p.y * 7, 3), sp = Math.pow(u, 3) * (1 - k2);
          lin(c, (0.88 - 0.14 * k2 + 0.08 * sp) * n, (0.78 - 0.18 * k2 + 0.1 * sp) * n, (0.6 - 0.2 * k2 + 0.14 * sp) * n);
        }
        function farbeFein(c, p, r, u) { var n = 0.9 + 0.2 * H.rausch(p.x * 9, p.y * 9, 5); lin(c, (0.9 + 0.08 * u) * n, (0.82 + 0.12 * u) * n, (0.64 + 0.22 * u) * n); }
        /** Eine Wurzel: von start in Richtung dir (in der Bildebene), lang, Anfangsradius r0. o: glieder, krumm, zug (zieht nach unten), eb (1 Haupt, 2 Seite, 3 fein), flach */
        function wurzel(start, dir, lang, r0, o, elt, bei) {
          var n = o.glieder, pts = [start.clone()], rad = [r0], d = dir.clone().normalize(), p = start.clone(), ph = rnd() * 50, j, u, zLage = (o.eb === 1 ? 0 : rnd() * 0.07);
          for (j = 1; j <= n; j++) {
            u = j / n;
            d.x += H.rausch(ph + u * 3, 2.2, o.eb) * o.krumm; d.y += H.rausch(ph + u * 3, 5.5, o.eb) * o.krumm * 0.8 - (o.zug || 0) / n;
            if (o.flach) d.y += (-0.05 - d.y) * 0.5;
            d.z = 0; d.normalize(); p = p.clone().addScaledVector(d, lang / n);
            if (Math.abs(p.x) > M.halb - 0.1) { p.x = (M.halb - 0.1) * (p.x < 0 ? -1 : 1); d.x *= -0.3; d.y = -Math.abs(d.y) - 0.3; }
            var grund = bodenRand(p.x) + 0.14; if (p.y < grund) { p.y = grund; d.y = 0.05; }
            if (p.y > -0.045) { p.y = -0.045; d.y = -Math.abs(d.y) - 0.05; }
            for (k = 0; k < steinOrte.length; k++) {                  // Steinen weicht die Wurzel aus
              var s = steinOrte[k], dx = p.x - s.x, dy = p.y - s.y, ab = Math.sqrt(dx * dx + dy * dy), frei = s.r + rad[j - 1] + 0.02;
              if (ab < frei) { p.x = s.x + dx / (ab || 1) * frei; p.y = s.y + dy / (ab || 1) * frei; }
            }
            pts.push(p); rad.push(Math.max(0.0045, r0 * (1 - u * (1 - (o.spitz || 0.15)))));
          }
          for (j = 0; j < pts.length; j++) pts[j].z = rad[j] * 0.55 + 0.01 + zLage * Math.min(1, j / 2) + (o.eb > 1 ? 0.02 : 0);        // liegt als Relief auf der Schnittflaeche
          var ich = wurzeln.length, a = { pts: pts, rad: rad, elt: elt, bei: bei, eb: o.eb }; wurzeln.push(a);
          rohrIn(o.eb === 1 ? bH : (o.eb === 2 ? bS : bF), pts, rad, RUND[o.eb - 1], o.eb === 3 ? farbeFein : farbeW, 1, 2.5);
          return ich;
        }
        var ort = {};
        function aufAst(a, u) { var n = a.pts.length - 1, f = H.klemm(u, 0, 0.999) * n, i0 = Math.floor(f); f -= i0; ort.p = a.pts[i0].clone().lerp(a.pts[i0 + 1], f); ort.t = a.pts[i0 + 1].clone().sub(a.pts[i0]).normalize(); ort.r = a.rad[i0] + (a.rad[i0 + 1] - a.rad[i0]) * f; ort.i = i0; return ort; }
        /** Seitenwurzeln an einer Wurzel: n Stueck, abwechselnd links und rechts, jede mit Feinwurzeln */
        function seiten(ich, n, von, bis, langVon, langBis, dick, winkel, feinJe) {
          var a = wurzeln[ich], j, m;
          for (j = 0; j < n; j++) {
            aufAst(a, von + (bis - von) * (j + 0.2 + 0.6 * rnd()) / n);
            var se = (j % 2 ? 1 : -1), wk = (winkel + (rnd() - 0.5) * 0.5) * se, cs = Math.cos(wk), sn = Math.sin(wk);
            var dir = V(ort.t.x * cs - ort.t.y * sn, ort.t.x * sn + ort.t.y * cs, 0), u = j / Math.max(1, n - 1);
            var s = wurzel(ort.p, dir, (langVon + (langBis - langVon) * u) * (0.8 + 0.4 * rnd()), Math.max(0.008, ort.r * dick), { glieder: 6, krumm: 0.22, zug: 0.35, eb: 2, spitz: 0.2 }, ich, ort.i);
            fein(s, feinJe);
          }
        }
        function fein(ich, n) {
          var a = wurzeln[ich], j; n = Math.max(1, Math.round(n * FEIN));
          for (j = 0; j < n; j++) {
            aufAst(a, 0.25 + 0.75 * (j + rnd()) / n);
            var wk = (0.6 + rnd() * 0.8) * (j % 2 ? 1 : -1), cs = Math.cos(wk), sn = Math.sin(wk);
            wurzel(ort.p, V(ort.t.x * cs - ort.t.y * sn, ort.t.x * sn + ort.t.y * cs - 0.2, 0), 0.1 + rnd() * 0.16, Math.min(0.009, ort.r * 0.7), { glieder: 3, krumm: 0.3, zug: 0.2, eb: 3, spitz: 0.5 }, ich, ort.i);
          }
        }

        var O = {}, hauptIdx = [], hals = 0.26, sprossHoch = 1.05;
        /* ----- unter der Erde ----- */
        if (id === 'pfahl') {
          hauptIdx.push(wurzel(V(0, -0.02, 0), V(0.02, -1, 0), 2.75, 0.2, { glieder: q.seg(14), krumm: 0.06, zug: 0.5, eb: 1, spitz: 0.06 }, -1, 0));
          seiten(hauptIdx[0], 15, 0.05, 0.93, 1.2, 0.3, 0.42, 1.25, 4);
        } else if (id === 'herz') {
          for (i = 0; i < 7; i++) {
            var wh = (-1.15 + 2.3 * (i + 0.5) / 7) + (rnd() - 0.5) * 0.12;
            var h = wurzel(V(Math.sin(wh) * 0.09, -0.03, 0), V(Math.sin(wh), -Math.cos(wh), 0), 1.8 + rnd() * 0.6 - Math.abs(wh) * 0.45, 0.1 + rnd() * 0.035, { glieder: q.seg(10), krumm: 0.1, zug: 0.25, eb: 1, spitz: 0.1 }, -1, 0);
            hauptIdx.push(h); seiten(h, 5, 0.25, 0.95, 0.6, 0.3, 0.5, 0.75, 3);
          }
        } else if (id === 'flach') {
          for (i = 0; i < 6; i++) {
            var li = i % 2 ? 1 : -1, st = Math.floor(i / 2), wf = 1.57 - 0.1 - st * 0.22;
            var f = wurzel(V(li * 0.1, -0.05 - st * 0.03, 0), V(li * Math.sin(wf), -Math.cos(wf), 0), 1.7 - st * 0.35 + rnd() * 0.15, 0.13 - st * 0.025, { glieder: q.seg(11), krumm: 0.07, zug: 0.02, eb: 1, spitz: 0.12, flach: true }, -1, 0);
            hauptIdx.push(f);
            var a = wurzeln[f], nSenk = 3 - st;
            for (k = 0; k < nSenk; k++) {                              // Senker: senkrecht nach unten
              aufAst(a, 0.22 + 0.66 * (k + 0.3 + 0.4 * rnd()) / nSenk);
              var s2 = wurzel(ort.p, V((rnd() - 0.5) * 0.25, -1, 0), 0.9 + rnd() * 0.8, ort.r * 0.6, { glieder: 6, krumm: 0.12, zug: 0.5, eb: 2, spitz: 0.15 }, f, ort.i);
              fein(s2, 4);
            }
            fein(f, 7);
          }
        } else if (id === 'buschel') {
          hals = 0.2; var nB = [34, 46, 60][q.stufe];
          for (i = 0; i < nB; i++) {
            var wb = (-1.25 + 2.5 * (i + rnd()) / nB), b0 = wurzel(V(Math.sin(wb) * 0.16 * rnd() + (rnd() - 0.5) * 0.2, -0.03, 0), V(Math.sin(wb), -Math.cos(wb), 0), 0.9 + rnd() * 1.3, 0.012 + rnd() * 0.006, { glieder: 7, krumm: 0.16, zug: 0.55, eb: 1, spitz: 0.4 }, -1, 0);
            hauptIdx.push(b0); wurzeln[b0].zart = true;
            if (i % 2 === 0) fein(b0, 3);
          }
        } else {                                                    // speicher: die Ruebe (halbiert, damit das Speichergewebe sichtbar wird)
          hals = 0.3;
        }

        var mats = {
          haupt: H.haut({ art: 'faser', ecken: true, rau: 0.9, relief: 0.014, mass: [1, 1] }), seite: H.haut({ art: 'faser', ecken: true, rau: 0.9, relief: 0.008, mass: [1, 1] }),
          fein: H.haut({ art: null, ecken: true, rau: 0.8 }), spross: null, speicher: null
        };
        var kHell = ['haupt', 'seite', 'fein'];
        for (i = 0; i < 3; i++) { mats[kHell[i]].emissive = new T.Color('#c9a25c'); mats[kHell[i]].emissiveIntensity = 0; }

        /* ----- die Ruebe ----- */
        var ruebe = null;
        function ruebenRadius(d) { return d < 0 ? 0.3 * Math.sqrt(Math.max(0, 1 + d / 0.09)) * 0.9 + 0.03 : 0.3 * Math.pow(Math.max(0, 1 - d / 2.0), 0.72) * (1 + 0.04 * Math.sin(d * 16)) + 0.012; }   // d = Tiefe unter der Schulter
        if (id === 'speicher') {
          var nR = q.seg(26), nU = q.seg(14), R = Bau(), F = Bau(), schulter = 0.1, sp = [];
          /* Rueckhaelfte der Ruebe (ein halber Drehkoerper) */
          gitter(R, nR, nU, function (u, v, o) { var d = -0.09 + 2.09 * Math.pow(u, 1.15), r = ruebenRadius(d), wk = Math.PI + Math.PI * v; o.x = r * Math.cos(wk); o.z = r * Math.sin(wk) * 0.8 + 0.035; o.y = schulter - d; }, function (c, x, y, z) { var n = 0.88 + 0.22 * H.rausch(x * 8, y * 14, 2), gr = H.klemm((y - schulter + 0.08) / 0.1, 0, 1); lin(c, (0.86 - 0.3 * gr) * n, (0.78 - 0.14 * gr) * n, (0.56 - 0.26 * gr) * n); }, 1, false);
          ruebe = netz(R, H.haut({ art: 'glatt', ecken: true, rau: 0.85, relief: 0.008, doppelt: true }));
          /* Schnittflaeche: aussen Rinde, breites Speichergewebe mit Ringen, innen der Zentralzylinder */
          gitter(F, nR, 12, function (u, v, o) { var d = -0.09 + 2.09 * Math.pow(u, 1.15), r = ruebenRadius(d); o.x = r * (v * 2 - 1); o.z = 0.035 + 0.012 * Math.sin(v * Math.PI); o.y = schulter - d; }, function (c, x, y, z) {
            var d = schulter - y, r = ruebenRadius(d), a = Math.abs(x) / Math.max(0.001, r), ring = 0.5 + 0.5 * Math.sin(a * 21), kern = 1 - H.klemm((a - 0.2) / 0.06, 0, 1), rand = H.klemm((a - 0.9) / 0.08, 0, 1);
            var hell = 0.9 - 0.17 * ring * (1 - kern) * (0.4 + 0.6 * a); lin(c, (hell + 0.02 * kern) * (1 - 0.3 * rand), (hell - 0.04 - 0.05 * kern) * (1 - 0.32 * rand), (hell - 0.2 - 0.14 * kern) * (1 - 0.42 * rand));
          }, 1, true);
          mats.speicher = H.haut({ art: 'glatt', ecken: true, rau: 0.55, relief: 0.004 }); mats.speicher.emissive = new T.Color('#d9c27a'); mats.speicher.emissiveIntensity = 0;
          var flaeche = netz(F, mats.speicher); flaeche.castShadow = false;
          ruebe.castShadow = false; G.add(ruebe); G.add(flaeche);
          /* die Pfahlwurzel laeuft unter der Ruebe duenn weiter; Seitenwurzeln sitzen in Reihen an den Flanken */
          for (i = 0; i <= 8; i++) sp.push(V(0, schulter - 2.0 * i / 8, 0));
          wurzeln.push({ pts: sp, rad: [0.02, 0.02, 0.02, 0.02, 0.02, 0.02, 0.02, 0.02, 0.02], elt: -1, bei: 0, eb: 1, innen: true });
          hauptIdx.push(0);
          var endeI = wurzel(V(0, schulter - 1.97, 0), V(0.05, -1, 0), 0.62, 0.02, { glieder: 6, krumm: 0.12, zug: 0.5, eb: 2, spitz: 0.25 }, 0, 8);
          fein(endeI, 5);
          for (i = 0; i < 14; i++) {
            var li2 = i % 2 ? 1 : -1, dd = 0.2 + 1.65 * (i + rnd()) / 14, rr = ruebenRadius(dd);
            var s3 = wurzel(V(li2 * rr * 0.92, schulter - dd, 0), V(li2, -0.25 - rnd() * 0.3, 0), 0.3 + rnd() * 0.5, 0.011, { glieder: 5, krumm: 0.25, zug: 0.3, eb: 2, spitz: 0.4 }, 0, Math.min(7, Math.round(dd / 2.0 * 8)));
            fein(s3, 2);
          }
        }
        var nH = netz(bH, mats.haupt), nS = netz(bS, mats.seite), nF = netz(bF, mats.fein);
        if (bH.p.length) G.add(nH); if (bS.p.length) G.add(nS); if (bF.p.length) G.add(nF);

        /* ----- ueber der Erde ----- */
        if (id === 'pfahl' || id === 'herz' || id === 'flach') {      // Stammfuss, oben abgesaegt
          var bSt = Bau(), stP = [], stR = [], nSt = q.seg(12);
          for (i = 0; i <= nSt; i++) { var u = i / nSt, y = -0.12 + (sprossHoch + 0.12) * u; stP.push(V(0.015 * Math.sin(u * 3), y, 0)); stR.push(0.23 + 0.12 * Math.exp(-Math.max(0, y + 0.02) / 0.12) - 0.02 * u); }
          rohrIn(bSt, stP, stR, q.seg(18), function (c, p, r) { var n = 0.85 + 0.3 * H.rausch(p.y * 7, r * 30, 4); lin(c, 0.62 * n, 0.5 * n, 0.4 * n); }, 3, 2);
          mats.spross = H.haut({ art: 'borke', ecken: true, rau: 0.95, relief: 0.02 });
          var stN = netz(bSt, mats.spross); stN.castShadow = false; spross.add(stN);
          var kappe = new T.Mesh(new T.CircleGeometry(stR[nSt], q.seg(18)), H.haut({ art: 'holz', farbe: '#d9b98a', rau: 0.7, relief: 0.01 }));
          kappe.rotation.x = -Math.PI / 2; kappe.position.set(stP[nSt].x, sprossHoch - 0.001, 0); kappe.receiveShadow = q.schatten; spross.add(kappe);
        } else {
          /* Blaetter als Baender: Grashalme (Horst) oder breite Blaetter (Rosette) */
          var P = [], C = [], rosette = id === 'speicher', nBl = rosette ? 17 : [70, 110, 150][q.stufe], seg = rosette ? q.seg(7) : (q.stufe ? 4 : 3);
          var a1 = V(0, 0, 0), a2 = V(0, 0, 0), b1 = V(0, 0, 0), b2 = V(0, 0, 0), f1 = { r: 0, g: 0, b: 0 }, f2 = { r: 0, g: 0, b: 0 };
          for (i = 0; i < nBl; i++) {
            var az = rosette ? i * 2.39996 : rnd() * 6.3, neig = rosette ? 0.2 + 0.8 * Math.pow(i / nBl, 0.8) : 0.05 + 0.5 * Math.pow(rnd(), 1.6), L = rosette ? 1.3 - 0.45 * (i / nBl) + rnd() * 0.15 : 0.6 + rnd() * 0.75, breit = rosette ? 0.15 + rnd() * 0.04 : 0.014 + rnd() * 0.008;
            var fuss = rosette ? 0.05 : 0.17 * Math.sqrt(rnd()), fx = Math.cos(az), fz = Math.sin(az), px = fx * fuss, pz = fz * fuss * 0.8, py = rosette ? 0.1 : 0, ne = neig, welk = !rosette && rnd() < 0.16, j;
            for (j = 0; j <= seg; j++) {
              var u2 = j / seg, bw = rosette ? breit * (u2 < 0.34 ? 0.16 : Math.pow(Math.sin(Math.PI * Math.pow((u2 - 0.34) / 0.66, 0.75)), 0.7) + 0.02) * (1 + 0.12 * Math.sin(u2 * 23 + i)) : breit * (1 - Math.pow(u2, 2.5));
              b1.set(px - fz * bw, py, pz + fx * bw); b2.set(px + fz * bw, py, pz - fx * bw);
              if (rosette && u2 >= 0.34) { b1.y += bw * 0.55; b2.y += bw * 0.55; }                 // Blatt leicht gefaltet
              var hell = (0.55 + 0.45 * u2) * (rosette ? 0.75 + 0.3 * ((i * 7) % 5) / 4 : 1), gruen = welk ? 0.0 : 1; lin(f2, (0.3 + 0.38 * (1 - gruen)) * hell + 0.1, (0.56 - 0.1 * (1 - gruen)) * hell + 0.1, (0.2 + 0.05 * (1 - gruen)) * hell + 0.04);
              if (rosette && u2 < 0.34) lin(f2, 0.6, 0.72, 0.42);                                 // Blattstiel heller
              if (j) { P.push(a1.x, a1.y, a1.z, a2.x, a2.y, a2.z, b1.x, b1.y, b1.z, a2.x, a2.y, a2.z, b2.x, b2.y, b2.z, b1.x, b1.y, b1.z); C.push(f1.r, f1.g, f1.b, f1.r, f1.g, f1.b, f2.r, f2.g, f2.b, f1.r, f1.g, f1.b, f2.r, f2.g, f2.b, f2.r, f2.g, f2.b); }
              a1.copy(b1); a2.copy(b2); f1.r = f2.r; f1.g = f2.g; f1.b = f2.b;
              ne += (rosette ? 0.22 : 0.16 + 0.5 * neig) * (welk ? 2 : 1); var st2 = L / seg; px += fx * Math.sin(ne) * st2; pz += fz * Math.sin(ne) * st2 * 0.8; py += Math.cos(ne) * st2;
              if (py < 0.03 && j > 0) py = 0.03;
            }
            sprossHoch = rosette ? 0.75 : 0.95;
          }
          var geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute(P, 3)); geo.setAttribute('color', new T.Float32BufferAttribute(C, 3)); geo.computeVertexNormals();
          mats.spross = new T.MeshLambertMaterial({ color: 0xffffff, vertexColors: true, side: T.DoubleSide, emissive: 0x3a5a20, emissiveIntensity: 0.18 });
          var bl = new T.Mesh(geo, mats.spross); spross.add(bl);
        }
        if (id === 'pfahl' || id === 'herz' || id === 'flach') { mats.spross.emissive = new T.Color('#b08a48'); mats.spross.emissiveIntensity = 0; }

        /* ----- Orte der Teile ----- */
        function mitte(a, u) { aufAst(a, u); return ort.p.clone().add(V(0, 0, ort.r)); }
        var seitenL = wurzeln.filter(function (a) { return a.eb === 2; }), feinL = wurzeln.filter(function (a) { return a.eb === 3; });
        function beste(liste, mass) { var b = liste[0], bw = -1e9, n, wv; for (n = 0; n < liste.length; n++) { wv = mass(liste[n]); if (wv > bw) { bw = wv; b = liste[n]; } } return b; }
        if (id === 'speicher') { O.haupt = V(0, -0.35, 0.06); O.speicher = V(0.13, -0.8, 0.06); }
        else {
          var hw = beste(hauptIdx.map(function (n) { return wurzeln[n]; }), function (a) { var e = a.pts[a.pts.length - 1]; return id === 'pfahl' ? 1 : (id === 'flach' ? -e.x - e.y : -Math.abs(e.x + 0.5)); });
          O.haupt = mitte(hw, id === 'buschel' ? 0.55 : 0.4); O.speicher = mitte(hw, id === 'buschel' ? 0.2 : 0.16);
        }
        var sw = beste(seitenL.length ? seitenL : feinL, function (a) { var m = a.pts[Math.floor(a.pts.length / 2)]; return m.x * 1.0 - Math.abs(m.y + 0.9) * 0.8; });
        O.seite = mitte(sw, 0.5);
        var fw = beste(feinL.length ? feinL : seitenL, function (a) { var e = a.pts[a.pts.length - 1]; return -e.x * 0.8 - Math.abs(e.y + 1.5) * 0.6 - (Math.abs(e.x) < 0.5 ? 1 : 0); });
        O.fein = fw.pts[fw.pts.length - 1].clone();
        O.hals = V(id === 'speicher' ? 0.2 : hals * 0.5, id === 'speicher' ? 0.09 : 0.0, id === 'speicher' ? 0.06 : hals * 0.9);
        O.spross = V(id === 'buschel' ? -0.2 : (id === 'speicher' ? 0.3 : 0), sprossHoch * (id === 'pfahl' || id === 'herz' || id === 'flach' ? 0.6 : 0.62), id === 'pfahl' || id === 'herz' || id === 'flach' ? 0.15 : 0.2);

        /* ----- Stroeme: Wasser und Mineralstoffe von den Spitzen zum Wurzelhals und hinauf; Zucker hinab; Sauerstoff aus den Poren ----- */
        function kette(a) { var Pk = [], bis = a.pts.length - 1, j, s; while (a) { s = a.innen ? 0.045 : a.rad[0] * 0.5 + 0.02; for (j = bis; j >= 0; j--) Pk.push(a.pts[j].clone().setZ((a.innen ? 0.05 : a.pts[j].z + a.rad[j] * 0.9) + 0.016)); void s; if (a.elt < 0) break; bis = a.bei; a = wurzeln[a.elt]; } return Pk; }
        function duenn(liste, n) { var out = [], j; for (j = 0; j < liste.length; j++) if (j % n === 0 || j === liste.length - 1) out.push(liste[j]); return out; }
        var enden = (feinL.length ? feinL : seitenL), wAuf = [], wAb = [], wMin = [], wO2 = [], nW = Math.min(9, enden.length);
        var obenZ = id === 'speicher' ? 0.2 : (id === 'buschel' ? 0.2 : 0.18);
        for (i = 0; i < nW; i++) {
          var e1 = enden[Math.floor((i + 0.5) / nW * enden.length)], weg = kette(e1), hoch = [V(-0.05, 0.02, obenZ), V(-0.05, sprossHoch * 0.45, obenZ), V(-0.05, sprossHoch * 0.9, obenZ)];
          wAuf.push(H.bahn(duenn(weg, 2).concat(hoch)));
          if (i < 4) wMin.push(H.bahn(duenn(weg, 2).concat(hoch.slice(0, 2))));
          if (i % 2 === 0) { var e2 = enden[Math.floor((i + 0.9) / nW * enden.length) % enden.length], ab = duenn(kette(e2), 2).reverse(); wAb.push(H.bahn([V(0.06, sprossHoch * 0.9, obenZ), V(0.06, sprossHoch * 0.4, obenZ), V(0.06, 0.02, obenZ)].concat(id === 'speicher' ? [V(0.1, -0.3, 0.07), V(0.14, -0.7, 0.07), V(0.08, -1.1, 0.07)] : ab))); }
        }
        for (i = 0; i < poren.length && wO2.length < 12; i += 2) {    // jede zweite Pore schickt Luft zur naechsten Feinwurzel
          var po = poren[i], nah = null, nd = 1e9;
          for (k = 0; k < enden.length; k++) { var ep = enden[k].pts[enden[k].pts.length - 1], dq = ep.distanceToSquared(po); if (dq < nd) { nd = dq; nah = ep; } }
          if (nah && nd < 1.2) wO2.push(H.bahn([po.clone(), po.clone().lerp(nah, 0.5).add(V(0, 0.05, 0.03)), nah.clone().setZ(nah.z + 0.02)]));
        }
        if (!wO2.length) wO2.push(H.bahn([poren[0].clone(), poren[0].clone().add(V(0.1, -0.1, 0.02)), poren[0].clone().add(V(0.2, -0.15, 0.02))]));
        var gr = 0.042;
        var St = {
          wasser: H.strom({ stoff: 'wasser', bahn: wAuf, n: 34, tempo: 0.3, streuung: 0.008, groesse: gr, ende: 0.04, samen: 3 }),
          mineral: H.strom({ stoff: 'mineral', bahn: wMin, n: 9, tempo: 0.24, streuung: 0.008, groesse: gr * 1.05, ende: 0.08, samen: 4 }),
          zucker: H.strom({ stoff: 'zucker', bahn: wAb, n: 14, tempo: 0.22, streuung: 0.008, groesse: gr * 1.1, ende: 0.06, samen: 5 }),
          o2: H.strom({ stoff: 'o2', bahn: wO2, n: 16, tempo: 0.2, streuung: 0.02, zittern: 0.02, groesse: gr, ende: 0.1, samen: 6 })
        };
        var liste = [];
        for (k in St) { G.add(St[k].objekt); liste.push(St[k]); stroeme.push(St[k]); }
        H.folge(liste, folgeStoff);
        G.traverse(function (o) { if (o.isPoints || o.isSprite || (o.material && o.material.transparent)) o.castShadow = false; });
        return { id: id, G: G, spross: spross, mats: mats, O: O, St: St, liste: liste, wiegt: id === 'buschel' || id === 'speicher' };
      }

      /* ---------- 5 · Regen ---------- */
      var zr = H.zufall(88), wTropfen = [], wSicker = [], i;
      for (i = 0; i < 12; i++) { var rx = (zr() * 2 - 1) * (M.halb - 0.1), rz = -zr() * (M.dick - 0.15) + 0.02; wTropfen.push(new T.LineCurve3(V(rx + 0.25, 2.3, rz), V(rx, 0.02, rz))); }
      for (i = 0; i < 12; i++) {
        var sx = -M.halb + 0.2 + (i + zr()) / 12 * (2 * M.halb - 0.4), tief = 0.9 + zr() * 1.4, pk = [V(sx, -0.02, 0.05)], j2;
        for (j2 = 1; j2 <= 4; j2++) pk.push(V(sx + (zr() - 0.5) * 0.28, -tief * j2 / 4, 0.05));
        wSicker.push(H.bahn(pk));
      }
      var regen = H.strom({ stoff: 'wasser', bahn: wTropfen, n: 36, tempo: 1.6, streuung: 0.05, groesse: 0.05, ende: 0.05, samen: 21, staerke: 0 });
      var sicker = H.strom({ stoff: 'wasser', bahn: wSicker, n: 44, tempo: 0.16, streuung: 0.06, zittern: 0.012, groesse: 0.04, ende: 0.12, samen: 22, staerke: 0 });
      var sickerMin = H.strom({ stoff: 'mineral', bahn: wSicker, n: 10, tempo: 0.14, streuung: 0.06, zittern: 0.012, groesse: 0.042, ende: 0.12, samen: 23, staerke: 0 });
      welt.add(regen.objekt); welt.add(sicker.objekt); welt.add(sickerMin.objekt);
      stroeme.push(regen, sicker, sickerMin);

      /* ---------- 6 · Zustand ---------- */
      var Zs = { art: null, ziel: 'pfahl', wachs: 1, regenZiel: 0, regen: 0, front: 0, nass: 0, bereit: false };
      var orte = { haupt: V(0, 0, 0.1), seite: V(0.5, -0.2, 0.1), fein: V(-0.8, -0.6, 0.1), hals: V(0.1, M.oben, 0.15), spross: V(0, 1.3, 0.15), speicher: V(0, 0.4, 0.1),
        ober: V(-1.35, M.oben - 0.32, 0.03), unter: V(1.3, M.oben - 1.6, 0.03), luft: V(0, 0, 0.03), streu: V(1.1, M.oben + 0.02, -0.25) };
      (function () { var b = poren[0], bw = -1e9, n; for (n = 0; n < poren.length; n++) { var p = poren[n], wv = -Math.abs(p.x - 1.1) - Math.abs(p.y + 0.3) * 2; if (wv > bw) { bw = wv; b = p; } } orte.luft.set(b.x, b.y + M.oben, 0.03); })();
      function zeige(id) {
        var alt = Zs.art ? gebaut[Zs.art] : null, B = gebaut[id], k;
        if (alt) pflanzeG.remove(alt.G);
        pflanzeG.add(B.G); Zs.art = id;
        for (k in B.O) { orte[k].copy(B.O[k]); orte[k].y += M.oben; }
      }
      function waehleForm(id) {
        if (['pfahl', 'herz', 'flach', 'buschel', 'speicher'].indexOf(id) < 0) id = 'pfahl';
        if (!gebaut[id]) gebaut[id] = baueForm(id);
        Zs.ziel = id;
        if (!Zs.art) { zeige(id); Zs.wachs = 1; } else if (Zs.bereit && id !== Zs.art) w.sag('wz_sag_' + id);
      }
      function ortVon(name) { return function (v) { return v.copy(orte[name]); }; }
      var AN = { haupt: 0, seite: 0, fein: 0, spross: 0, speicher: 0, erde: 0, luft: 0 };
      var HELL = { hauptwurzel: ['haupt'], seitenwurzeln: ['seite'], feinwurzeln: ['fein'], wurzelhals: ['haupt', 'spross'], spross: ['spross'], speicher: ['speicher', 'haupt'], bodenluft: ['luft'] };
      erdMat.emissive = new T.Color('#a07848'); erdMat.emissiveIntensity = 0;

      /* ---------- 7 · Rueckgabe an den Kern ---------- */
      return {
        kamera: { auf: [0, -0.45, 0], abstand: 6.5, winkel: 10, hoehe: 7, min: 0.9, max: 13, hoeheMin: -12, hoeheMax: 60, schwenk: 2.4, nebel: [0.35, 5] },
        stoffe: ['wasser', 'mineral', 'o2', 'zucker'],
        teile: [
          { id: 'hauptwurzel', titel: 'wz_haupt', satz: 'wz_haupt_s', mehr: 'wz_haupt_m', ort: ortVon('haupt'), rang: 1, blick: { abstand: 3.4, winkel: 8, hoehe: 3 } },
          { id: 'feinwurzeln', titel: 'wz_fein', satz: 'wz_fein_s', mehr: 'wz_fein_m', ort: ortVon('fein'), rang: 1, tiefer: 'wurzelspitze', blick: { abstand: 1.5, winkel: -6, hoehe: 3 } },
          { id: 'oberboden', titel: 'wz_ober', satz: 'wz_ober_s', mehr: 'wz_ober_m', ort: ortVon('ober'), rang: 1, blick: { abstand: 2.6, winkel: -10, hoehe: 5 } },
          { id: 'bodenluft', titel: 'wz_luft', satz: 'wz_luft_s', mehr: 'wz_luft_m', ort: ortVon('luft'), rang: 2, blick: { abstand: 1.3, winkel: 8, hoehe: 3 } },
          { id: 'seitenwurzeln', titel: 'wz_seite', satz: 'wz_seite_s', ort: ortVon('seite'), rang: 2, blick: { abstand: 2.2, winkel: 10, hoehe: 3 } },
          { id: 'unterboden', titel: 'wz_unter', satz: 'wz_unter_s', mehr: 'wz_unter_m', ort: ortVon('unter'), rang: 2, blick: { abstand: 2.8, winkel: 12, hoehe: 2 } },
          { id: 'wurzelhals', titel: 'wz_hals', satz: 'wz_hals_s', ort: ortVon('hals'), rang: 2, blick: { abstand: 1.8, winkel: 12, hoehe: 8 } },
          { id: 'speicher', titel: 'wz_speicher', satz: 'wz_speicher_s', mehr: 'wz_speicher_m', ort: ortVon('speicher'), rang: 3, blick: { abstand: 2.0, winkel: 6, hoehe: 3 } },
          { id: 'spross', titel: 'wz_spross', satz: 'wz_spross_s', ort: ortVon('spross'), rang: 3, blick: { abstand: 2.6, winkel: 14, hoehe: 8 } },
          { id: 'streu', titel: 'wz_streu', satz: 'wz_streu_s', ort: ortVon('streu'), rang: 3, blick: { abstand: 2.0, winkel: 16, hoehe: 22 } }
        ],
        regler: [
          { id: 'form', titel: 'wz_r_form', art: 'wahl', start: 'pfahl', wechsel: function (wert) { waehleForm(wert); },
            werte: [{ id: 'pfahl', titel: 'wz_pfahl' }, { id: 'herz', titel: 'wz_herz' }, { id: 'flach', titel: 'wz_flach' }, { id: 'buschel', titel: 'wz_buschel' }, { id: 'speicher', titel: 'wz_speicherform' }] },
          { id: 'regen', titel: 'wz_r_regen', art: 'schalter', start: false, wechsel: function (wert) {
            Zs.regenZiel = wert ? 1 : 0;
            if (wert && Zs.nass < 0.05) Zs.front = 0;
            if (!Zs.bereit && wert) { Zs.regen = 1; Zs.front = 1.3; Zs.nass = 1; }
            if (Zs.bereit) w.sag(wert ? 'wz_sag_regen' : 'wz_sag_trocken');
            w.stimmung(wert ? { hell: 0.86, ton: '#c4d4f0' } : { hell: 1 });
            Zs.bereit = true;
          } }
        ],

        bild: function (dt, t) {
          var i, B, s;
          if (Zs.art !== Zs.ziel) { Zs.wachs = Math.max(0, Zs.wachs - dt * 3.4); if (Zs.wachs <= 0.002) zeige(Zs.ziel); }
          else if (Zs.wachs < 1) Zs.wachs = Math.min(1, Zs.wachs + dt * (w.ruhig ? 4 : 1.2));
          s = H.gleiten(Zs.wachs); pflanzeG.scale.set(0.05 + 0.95 * s, 0.01 + 0.99 * s, 0.05 + 0.95 * s);
          B = gebaut[Zs.art]; if (!B) return;
          /* Regen: Tropfen sofort, die Naessefront wandert langsam; nach dem Regen trocknet der Boden von selbst ab */
          Zs.regen = H.geh(Zs.regen, Zs.regenZiel, 2.2, dt);
          if (Zs.regenZiel) { Zs.front = Math.min(M.tief + 0.4, Zs.front + dt * 0.32); Zs.nass = H.geh(Zs.nass, 1, 1.6, dt); }
          else Zs.nass = H.geh(Zs.nass, 0, 0.22, dt);
          NASS.gsFront.value = M.oben - Zs.front; NASS.gsStark.value = Zs.nass;
          regen.staerke = Zs.regen; sicker.staerke = Math.min(1, Zs.nass * 1.2) * (0.35 + 0.65 * Zs.regen); sickerMin.staerke = sicker.staerke;
          regen.takt(dt); sicker.takt(dt); sickerMin.takt(dt);
          var voll = Zs.nass * H.klemm(Zs.front / 0.6, 0, 1);         // so voll stehen die Poren
          porenMat.color.copy(PORE_LUFT).lerp(PORE_WASSER, voll); if (AN.luft) porenMat.color.lerp(PORE_HELL, 0.2 + 0.2 * Math.sin(t * 2.6));
          B.St.wasser.staerke = 0.3 + 0.7 * voll; B.St.wasser.tempo = 0.22 + 0.16 * voll; B.St.mineral.staerke = 0.35 + 0.65 * voll;
          B.St.o2.staerke = 1 - 0.8 * voll; B.St.zucker.staerke = 0.8;
          for (i = 0; i < B.liste.length; i++) B.liste[i].takt(dt);
          if (B.wiegt) { B.spross.rotation.z = (w.ruhig ? 0.004 : 0.014) * Math.sin(t * 1.1) + 0.012 * Zs.regen * Math.sin(t * 7.3); B.spross.rotation.x = 0.008 * Math.sin(t * 0.8 + 1); }
          /* Hervorhebung */
          var puls = 0.5 + 0.5 * Math.sin(t * 2.6);
          B.mats.haupt.emissiveIntensity = AN.haupt * (0.12 + 0.16 * puls); B.mats.seite.emissiveIntensity = AN.seite * (0.16 + 0.2 * puls); B.mats.fein.emissiveIntensity = AN.fein * (0.2 + 0.25 * puls);
          if (B.mats.speicher) B.mats.speicher.emissiveIntensity = AN.speicher * (0.1 + 0.14 * puls);
          B.mats.spross.emissiveIntensity = B.wiegt ? 0.18 + AN.spross * (0.15 + 0.2 * puls) : AN.spross * (0.12 + 0.14 * puls);
        },
        folge: function (stoff) { folgeStoff = stoff; H.folge(stroeme, stoff); },
        zeigen: function (id) { var k, hl = id ? HELL[id] : null; for (k in AN) AN[k] = hl && hl.indexOf(k) >= 0 ? 1 : 0; },
        weg: function () {
          for (var k in gebaut) if (gebaut[k].G.parent !== pflanzeG) gebaut[k].G.traverse(function (o) { if (o.geometry) o.geometry.dispose(); if (o.material && o.material.dispose) o.material.dispose(); });
        }
      };
    }
  });

  /* ================================================================ Texte (de · fr · it · en · es) */
  A.texte({
    wz_titel: { de: 'Die Wurzel', fr: 'La racine', it: 'La radice', en: 'The root', es: 'La raíz' },
    wz_satz: {
      de: 'Ein Bodenblock, vorn aufgeschnitten. Wähle die Wurzelform und lass es regnen.',
      fr: 'Un bloc de sol, coupé à l’avant. Choisis la forme de racine et fais pleuvoir.',
      it: 'Un blocco di suolo, tagliato sul davanti. Scegli la forma della radice e fai piovere.',
      en: 'A block of soil, cut open at the front. Choose the root form and let it rain.',
      es: 'Un bloque de suelo, cortado por delante. Elige la forma de la raíz y haz que llueva.'
    },
    wz_mehr: {
      de: 'Die Wurzeln liegen frei auf der Schnittfläche, damit du sie siehst; in Wirklichkeit wachsen sie rundum im Boden. Poren und Stoffe sind stark vergrössert gezeichnet. Wie tief eine Pflanze wurzelt, hängt stark vom Boden ab.',
      fr: 'Les racines sont dégagées sur la coupe pour que tu les voies ; en réalité, elles poussent tout autour dans le sol. Les pores et les substances sont dessinés très agrandis. La profondeur d’enracinement dépend beaucoup du sol.',
      it: 'Le radici sono scoperte sulla sezione perché tu le veda; in realtà crescono tutt’intorno nel suolo. Pori e sostanze sono disegnati molto ingranditi. La profondità delle radici dipende molto dal suolo.',
      en: 'The roots lie exposed on the cut face so that you can see them; in reality they grow all around in the soil. Pores and substances are drawn greatly enlarged. How deep a plant roots depends strongly on the soil.',
      es: 'Las raíces quedan al descubierto en el corte para que las veas; en realidad crecen en el suelo por todos lados. Los poros y las sustancias están dibujados muy ampliados. La profundidad de las raíces depende mucho del suelo.'
    },
    wz_q1: {
      de: 'Lehrbuch: Strasburger, Lehrbuch der Pflanzenwissenschaften (Springer)', fr: 'Manuel : Strasburger, Lehrbuch der Pflanzenwissenschaften (Springer)', it: 'Manuale: Strasburger, Lehrbuch der Pflanzenwissenschaften (Springer)',
      en: 'Textbook: Strasburger, Lehrbuch der Pflanzenwissenschaften (Springer)', es: 'Manual: Strasburger, Lehrbuch der Pflanzenwissenschaften (Springer)'
    },
    wz_q2: {
      de: 'Kutschera & Lichtenegger: Wurzelatlas mitteleuropäischer Waldbäume und Sträucher (Stocker)', fr: 'Kutschera & Lichtenegger : Wurzelatlas mitteleuropäischer Waldbäume und Sträucher (Stocker)', it: 'Kutschera & Lichtenegger: Wurzelatlas mitteleuropäischer Waldbäume und Sträucher (Stocker)',
      en: 'Kutschera & Lichtenegger: Wurzelatlas mitteleuropäischer Waldbäume und Sträucher (Stocker)', es: 'Kutschera & Lichtenegger: Wurzelatlas mitteleuropäischer Waldbäume und Sträucher (Stocker)'
    },
    wz_q3: {
      de: 'Lehrbuch: Scheffer/Schachtschabel, Lehrbuch der Bodenkunde (Springer)', fr: 'Manuel : Scheffer/Schachtschabel, Lehrbuch der Bodenkunde (Springer)', it: 'Manuale: Scheffer/Schachtschabel, Lehrbuch der Bodenkunde (Springer)',
      en: 'Textbook: Scheffer/Schachtschabel, Lehrbuch der Bodenkunde (Springer)', es: 'Manual: Scheffer/Schachtschabel, Lehrbuch der Bodenkunde (Springer)'
    },

    wz_haupt: { de: 'Hauptwurzel', fr: 'Racine principale', it: 'Radice principale', en: 'Main root', es: 'Raíz principal' },
    wz_haupt_s: {
      de: 'Aus der Keimwurzel wächst die Hauptwurzel nach unten. Bei Gräsern stirbt sie früh ab; viele gleich starke Wurzeln ersetzen sie.',
      fr: 'La racine principale naît de la radicule et pousse vers le bas. Chez les graminées, elle meurt tôt ; de nombreuses racines de même force la remplacent.',
      it: 'Dalla radichetta nasce la radice principale, che cresce verso il basso. Nelle graminacee muore presto; la sostituiscono molte radici di uguale forza.',
      en: 'The main root grows downwards from the seedling root. In grasses it dies early; many roots of equal strength replace it.',
      es: 'De la radícula nace la raíz principal, que crece hacia abajo. En las gramíneas muere pronto; la sustituyen muchas raíces de igual grosor.'
    },
    wz_haupt_m: {
      de: 'Wächst die Hauptwurzel kräftig senkrecht weiter, heisst sie Pfahlwurzel. Bei der Herzwurzel wachsen mehrere starke Wurzeln schräg nach unten. Beim Flachwurzler laufen sie nahe der Oberfläche, einzelne Senker reichen tiefer.',
      fr: 'Si la racine principale continue de pousser fortement à la verticale, on parle de racine pivotante. Dans un système en cœur, plusieurs fortes racines descendent en oblique. Chez les espèces à enracinement superficiel, elles courent près de la surface et quelques pivots secondaires descendent plus bas.',
      it: 'Se la radice principale continua a crescere robusta in verticale, si chiama fittone. Nell’apparato a cuore più radici robuste scendono oblique. Nelle specie a radici superficiali corrono vicino alla superficie e solo alcune scendono più in profondità.',
      en: 'If the main root keeps growing strongly straight down, it is called a taproot. In a heart root system several strong roots grow down at an angle. In shallow-rooted plants they run close to the surface, and a few sinker roots reach deeper.',
      es: 'Si la raíz principal sigue creciendo con fuerza en vertical, se llama raíz pivotante. En el sistema en corazón varias raíces fuertes bajan en diagonal. En las plantas de raíz superficial corren cerca de la superficie y algunas raíces verticales llegan más hondo.'
    },
    wz_fein: { de: 'Feinwurzeln', fr: 'Racines fines', it: 'Radici fini', en: 'Fine roots', es: 'Raíces finas' },
    wz_fein_s: {
      de: 'Die jüngsten, dünnsten Wurzeln nehmen das meiste Wasser auf. Kurz hinter ihrer Spitze sitzen die Wurzelhaare.',
      fr: 'Les racines les plus jeunes et les plus fines absorbent la plus grande part de l’eau. Juste derrière leur pointe se trouvent les poils absorbants.',
      it: 'Le radici più giovani e sottili assorbono la maggior parte dell’acqua. Poco dietro la punta si trovano i peli radicali.',
      en: 'The youngest, thinnest roots take up most of the water. Just behind their tips sit the root hairs.',
      es: 'Las raíces más jóvenes y finas absorben la mayor parte del agua. Justo detrás de la punta están los pelos radicales.'
    },
    wz_fein_m: {
      de: 'Feinwurzeln leben oft nur kurz und werden laufend neu gebildet. Bei den meisten Pflanzen sind sie zudem mit Pilzen verbunden (Mykorrhiza); das zeigt dieses Bild nicht.',
      fr: 'Les racines fines vivent souvent peu de temps et se renouvellent sans cesse. Chez la plupart des plantes, elles sont en outre associées à des champignons (mycorhize) ; cette image ne le montre pas.',
      it: 'Le radici fini vivono spesso poco e si rinnovano di continuo. Nella maggior parte delle piante sono inoltre associate a funghi (micorriza); questa immagine non lo mostra.',
      en: 'Fine roots often live only a short time and are constantly renewed. In most plants they are also associated with fungi (mycorrhiza); this picture does not show that.',
      es: 'Las raíces finas suelen vivir poco y se renuevan sin cesar. En la mayoría de las plantas están además asociadas a hongos (micorriza); esta imagen no lo muestra.'
    },
    wz_ober: { de: 'Oberboden', fr: 'Couche supérieure du sol', it: 'Suolo superficiale', en: 'Topsoil', es: 'Suelo superficial' },
    wz_ober_s: {
      de: 'Der Oberboden ist dunkel von Humus, den Resten abgestorbener Pflanzen und Tiere. Hier wachsen die meisten Feinwurzeln.',
      fr: 'La couche supérieure est sombre à cause de l’humus, issu des restes de plantes et d’animaux morts. La plupart des racines fines y poussent.',
      it: 'Lo strato superficiale è scuro per l’humus, i resti di piante e animali morti. Qui cresce la maggior parte delle radici fini.',
      en: 'The topsoil is dark with humus, the remains of dead plants and animals. Most fine roots grow here.',
      es: 'El suelo superficial es oscuro por el humus, los restos de plantas y animales muertos. Aquí crece la mayoría de las raíces finas.'
    },
    wz_ober_m: {
      de: 'Regenwürmer, Pilze und Bakterien bauen die Pflanzenreste ab. Dabei werden Mineralstoffe frei, die die Wurzeln wieder aufnehmen.',
      fr: 'Vers de terre, champignons et bactéries décomposent les restes de plantes. Des sels minéraux sont ainsi libérés et les racines les absorbent de nouveau.',
      it: 'Lombrichi, funghi e batteri decompongono i resti vegetali. Così si liberano sali minerali che le radici assorbono di nuovo.',
      en: 'Earthworms, fungi and bacteria break down the plant remains. This releases minerals, which the roots take up again.',
      es: 'Lombrices, hongos y bacterias descomponen los restos vegetales. Así se liberan sales minerales que las raíces vuelven a absorber.'
    },
    wz_unter: { de: 'Unterboden', fr: 'Sous-sol', it: 'Sottosuolo', en: 'Subsoil', es: 'Subsuelo' },
    wz_unter_s: {
      de: 'Der Unterboden ist heller, denn er enthält wenig Humus. Tiefe Wurzeln finden hier noch Wasser, wenn es oben trocken ist.',
      fr: 'Le sous-sol est plus clair, car il contient peu d’humus. Les racines profondes y trouvent encore de l’eau quand la surface est sèche.',
      it: 'Il sottosuolo è più chiaro perché contiene poco humus. Le radici profonde vi trovano ancora acqua quando in alto è asciutto.',
      en: 'The subsoil is lighter because it contains little humus. Deep roots still find water here when it is dry higher up.',
      es: 'El subsuelo es más claro porque contiene poco humus. Las raíces profundas aún encuentran agua aquí cuando arriba está seco.'
    },
    wz_unter_m: {
      de: 'Darunter folgt das Gestein, aus dem der Boden durch Verwitterung entstanden ist. Die Steine im Bild sind Bruchstücke davon.',
      fr: 'En dessous vient la roche dont le sol est issu par altération. Les pierres de l’image en sont des fragments.',
      it: 'Sotto si trova la roccia da cui il suolo si è formato per alterazione. Le pietre nell’immagine ne sono frammenti.',
      en: 'Below it lies the rock from which the soil formed by weathering. The stones in the picture are fragments of it.',
      es: 'Debajo está la roca de la que se formó el suelo por meteorización. Las piedras de la imagen son fragmentos de ella.'
    },
    wz_luft: { de: 'Bodenluft', fr: 'Air du sol', it: 'Aria del suolo', en: 'Soil air', es: 'Aire del suelo' },
    wz_luft_s: {
      de: 'Zwischen den Bodenteilchen liegen Poren. Die groben führen Luft: Wurzeln atmen und brauchen den Sauerstoff daraus.',
      fr: 'Entre les particules du sol se trouvent des pores. Les plus gros contiennent de l’air : les racines respirent et ont besoin de cet oxygène.',
      it: 'Tra le particelle del suolo ci sono pori. I più grandi contengono aria: le radici respirano e hanno bisogno di quell’ossigeno.',
      en: 'Between the soil particles there are pores. The large ones hold air: roots breathe and need the oxygen from it.',
      es: 'Entre las partículas del suelo hay poros. Los más grandes contienen aire: las raíces respiran y necesitan ese oxígeno.'
    },
    wz_luft_m: {
      de: 'Bei Regen füllen sich die Poren mit Wasser. Aus den groben Poren sickert es bald weiter, und Luft strömt nach. Bleibt ein Boden lange nass, fehlt den Wurzeln der Sauerstoff.',
      fr: 'Quand il pleut, les pores se remplissent d’eau. Elle s’écoule bientôt des gros pores et l’air revient. Si un sol reste longtemps détrempé, les racines manquent d’oxygène.',
      it: 'Quando piove i pori si riempiono d’acqua. Dai pori grandi defluisce presto e torna l’aria. Se un suolo resta a lungo bagnato, alle radici manca l’ossigeno.',
      en: 'When it rains, the pores fill with water. It soon drains from the large pores and air flows back in. If a soil stays wet for long, the roots run short of oxygen.',
      es: 'Cuando llueve, los poros se llenan de agua. De los poros grandes escurre pronto y vuelve a entrar aire. Si un suelo permanece mojado mucho tiempo, a las raíces les falta oxígeno.'
    },
    wz_seite: { de: 'Seitenwurzeln', fr: 'Racines latérales', it: 'Radici laterali', en: 'Lateral roots', es: 'Raíces laterales' },
    wz_seite_s: {
      de: 'Seitenwurzeln zweigen von der Hauptwurzel ab und verzweigen sich weiter. So erschliessen sie den Boden nach allen Seiten.',
      fr: 'Les racines latérales partent de la racine principale et se ramifient encore. Elles explorent ainsi le sol dans toutes les directions.',
      it: 'Le radici laterali partono dalla radice principale e si ramificano ancora. Così esplorano il suolo in tutte le direzioni.',
      en: 'Lateral roots branch off the main root and branch again. In this way they explore the soil in all directions.',
      es: 'Las raíces laterales salen de la raíz principal y se ramifican de nuevo. Así exploran el suelo en todas las direcciones.'
    },
    wz_hals: { de: 'Wurzelhals', fr: 'Collet', it: 'Colletto', en: 'Root collar', es: 'Cuello de la raíz' },
    wz_hals_s: {
      de: 'Am Wurzelhals geht die Wurzel in den Spross über. Er liegt an der Oberfläche des Bodens.',
      fr: 'Au collet, la racine se prolonge par la tige. Il se trouve à la surface du sol.',
      it: 'Al colletto la radice continua nel fusto. Si trova alla superficie del suolo.',
      en: 'At the root collar the root merges into the shoot. It lies at the surface of the soil.',
      es: 'En el cuello la raíz se continúa en el tallo. Se encuentra en la superficie del suelo.'
    },
    wz_speicher: { de: 'Speichergewebe', fr: 'Tissu de réserve', it: 'Tessuto di riserva', en: 'Storage tissue', es: 'Tejido de reserva' },
    wz_speicher_s: {
      de: 'Wurzeln speichern Vorräte, vor allem Stärke und Zucker. Bei der Rübe ist die Hauptwurzel dafür stark verdickt.',
      fr: 'Les racines stockent des réserves, surtout de l’amidon et du sucre. Dans une racine tubérisée, la racine principale est très épaissie pour cela.',
      it: 'Le radici accumulano riserve, soprattutto amido e zucchero. Nella radice tuberizzata la radice principale è molto ispessita per questo.',
      en: 'Roots store reserves, mainly starch and sugar. In a storage taproot the main root is greatly thickened for this.',
      es: 'Las raíces almacenan reservas, sobre todo almidón y azúcar. En la raíz engrosada la raíz principal está muy ensanchada para ello.'
    },
    wz_speicher_m: {
      de: 'In der Form „Speicherwurzel“ ist die Rübe längs halbiert. Ihr oberster Teil gehört streng genommen zum Spross. Viele Rübenpflanzen leben zwei Jahre: Im ersten füllen sie den Speicher, im zweiten treiben sie daraus aus und blühen.',
      fr: 'Dans la forme « racine de réserve », la racine est coupée en long. Sa partie supérieure appartient en toute rigueur à la tige. Beaucoup de ces plantes vivent deux ans : la première année elles remplissent la réserve, la seconde elles repartent grâce à elle et fleurissent.',
      it: 'Nella forma «radice di riserva» la radice è tagliata per il lungo. La sua parte più alta appartiene, a rigore, al fusto. Molte di queste piante vivono due anni: nel primo riempiono la riserva, nel secondo ne ripartono e fioriscono.',
      en: 'In the form “storage root” the root is cut in half lengthwise. Strictly speaking, its uppermost part belongs to the shoot. Many such plants live for two years: in the first they fill the store, in the second they sprout from it and flower.',
      es: 'En la forma «raíz de reserva» la raíz está cortada a lo largo. Su parte más alta pertenece, en rigor, al tallo. Muchas de estas plantas viven dos años: en el primero llenan la reserva y en el segundo rebrotan de ella y florecen.'
    },
    wz_spross: { de: 'Sprossbasis', fr: 'Base de la tige', it: 'Base del fusto', en: 'Shoot base', es: 'Base del tallo' },
    wz_spross_s: {
      de: 'Über dem Boden beginnt der Spross: ein Stammfuss, ein Grashorst oder eine Blattrosette. Seine Blätter liefern den Zucker, von dem die Wurzel lebt.',
      fr: 'Au-dessus du sol commence la tige : une base de tronc, une touffe d’herbe ou une rosette de feuilles. Ses feuilles fournissent le sucre dont vit la racine.',
      it: 'Sopra il suolo comincia il fusto: la base di un tronco, un cespo d’erba o una rosetta di foglie. Le sue foglie forniscono lo zucchero di cui vive la radice.',
      en: 'Above the ground the shoot begins: the foot of a trunk, a tuft of grass or a rosette of leaves. Its leaves supply the sugar the root lives on.',
      es: 'Sobre el suelo empieza el tallo: la base de un tronco, una mata de hierba o una roseta de hojas. Sus hojas aportan el azúcar del que vive la raíz.'
    },
    wz_streu: { de: 'Streu', fr: 'Litière', it: 'Lettiera', en: 'Litter', es: 'Hojarasca' },
    wz_streu_s: {
      de: 'Abgefallene Blätter und Zweige bilden die Streu. Bodenlebewesen bauen sie nach und nach zu Humus ab.',
      fr: 'Les feuilles et rameaux tombés forment la litière. Les organismes du sol la transforment peu à peu en humus.',
      it: 'Foglie e rametti caduti formano la lettiera. Gli organismi del suolo la trasformano a poco a poco in humus.',
      en: 'Fallen leaves and twigs form the litter. Soil organisms gradually break it down into humus.',
      es: 'Las hojas y ramillas caídas forman la hojarasca. Los organismos del suelo la convierten poco a poco en humus.'
    },

    wz_r_form: { de: 'Form', fr: 'Forme', it: 'Forma', en: 'Form', es: 'Forma' },
    wz_pfahl: { de: 'Pfahlwurzel', fr: 'Pivotante', it: 'Fittone', en: 'Taproot', es: 'Pivotante' },
    wz_herz: { de: 'Herzwurzel', fr: 'En cœur', it: 'A cuore', en: 'Heart root', es: 'En corazón' },
    wz_flach: { de: 'Flachwurzel', fr: 'Superficielle', it: 'Superficiale', en: 'Shallow root', es: 'Superficial' },
    wz_buschel: { de: 'Büschelwurzel', fr: 'Fasciculée', it: 'Fascicolata', en: 'Fibrous roots', es: 'Fasciculada' },
    wz_speicherform: { de: 'Speicherwurzel', fr: 'De réserve', it: 'Di riserva', en: 'Storage root', es: 'De reserva' },
    wz_r_regen: { de: 'Regen', fr: 'Pluie', it: 'Pioggia', en: 'Rain', es: 'Lluvia' },

    wz_sag_pfahl: {
      de: 'Pfahlwurzel: Die Hauptwurzel wächst kräftig senkrecht in die Tiefe, zum Beispiel bei Eiche und Kiefer.',
      fr: 'Racine pivotante : la racine principale plonge fortement à la verticale, par exemple chez le chêne et le pin.',
      it: 'Fittone: la radice principale scende robusta in verticale, per esempio nella quercia e nel pino.',
      en: 'Taproot: the main root grows strongly straight down, as in oak and pine.',
      es: 'Raíz pivotante: la raíz principal baja con fuerza en vertical, como en el roble y el pino.'
    },
    wz_sag_herz: {
      de: 'Herzwurzel: Mehrere starke Wurzeln wachsen schräg nach unten, zum Beispiel bei Buche und Birke.',
      fr: 'Racines en cœur : plusieurs fortes racines descendent en oblique, par exemple chez le hêtre et le bouleau.',
      it: 'Radici a cuore: più radici robuste scendono oblique, per esempio nel faggio e nella betulla.',
      en: 'Heart root system: several strong roots grow down at an angle, as in beech and birch.',
      es: 'Raíces en corazón: varias raíces fuertes bajan en diagonal, como en el haya y el abedul.'
    },
    wz_sag_flach: {
      de: 'Flachwurzel: Starke Wurzeln laufen nahe der Oberfläche, einzelne Senker wachsen nach unten, zum Beispiel bei der Fichte.',
      fr: 'Racines superficielles : de fortes racines courent près de la surface et quelques pivots secondaires descendent, par exemple chez l’épicéa.',
      it: 'Radici superficiali: radici robuste corrono vicino alla superficie e alcune scendono in verticale, per esempio nell’abete rosso.',
      en: 'Shallow roots: strong roots run close to the surface and a few sinkers grow downwards, as in spruce.',
      es: 'Raíces superficiales: raíces fuertes corren cerca de la superficie y algunas bajan en vertical, como en la pícea.'
    },
    wz_sag_buschel: {
      de: 'Büschelwurzel: viele gleich starke Wurzeln ohne Hauptwurzel, typisch für Gräser.',
      fr: 'Racines fasciculées : de nombreuses racines de même force, sans racine principale, typiques des graminées.',
      it: 'Radici fascicolate: molte radici di uguale forza, senza radice principale, tipiche delle graminacee.',
      en: 'Fibrous roots: many roots of equal strength and no main root, typical of grasses.',
      es: 'Raíces fasciculadas: muchas raíces de igual grosor, sin raíz principal, típicas de las gramíneas.'
    },
    wz_sag_speicher: {
      de: 'Speicherwurzel: Die Hauptwurzel ist zur Rübe verdickt und lagert Vorräte ein.',
      fr: 'Racine de réserve : la racine principale est épaissie et accumule des réserves.',
      it: 'Radice di riserva: la radice principale è ingrossata e accumula riserve.',
      en: 'Storage root: the main root is thickened and lays down reserves.',
      es: 'Raíz de reserva: la raíz principal está engrosada y acumula reservas.'
    },
    wz_sag_regen: {
      de: 'Regen: Wasser sickert ein, darin sind Mineralstoffe gelöst. Die Feinwurzeln nehmen beides auf.',
      fr: 'Pluie : l’eau s’infiltre, des sels minéraux y sont dissous. Les racines fines absorbent les deux.',
      it: 'Pioggia: l’acqua si infiltra e vi sono disciolti sali minerali. Le radici fini assorbono entrambi.',
      en: 'Rain: water seeps in, with minerals dissolved in it. The fine roots take up both.',
      es: 'Lluvia: el agua se infiltra y lleva sales minerales disueltas. Las raíces finas absorben ambas.'
    },
    wz_sag_trocken: {
      de: 'Der Regen hört auf: Aus den groben Poren sickert das Wasser weiter, Luft strömt nach.',
      fr: 'La pluie cesse : l’eau s’écoule des gros pores et l’air revient.',
      it: 'La pioggia smette: l’acqua defluisce dai pori grandi e torna l’aria.',
      en: 'The rain stops: water drains from the large pores and air flows back in.',
      es: 'Deja de llover: el agua escurre de los poros grandes y vuelve a entrar aire.'
    }
  });
})();
