/* GreenScan · Atelier · Szene „Das Myzel" (myzel)
 *
 * Ein Stueck Falllaub von rund 2 mm, von schraeg oben. Zwei Sporen keimen, die Faeden wachsen an der Spitze, verzweigen sich,
 * bilden Querwaende; wo zwei vertraegliche Myzelien sich treffen, verschmelzen sie. Danach waechst das gemeinsame Myzel mit zwei
 * Kernen je Zelle und Schnallen an den Querwaenden, bis sich Faeden zu einer kleinen Fruchtkoerper-Anlage verdichten.
 *
 * Alles Wachstum ist vorab gerechnet (fester Zufall): jeder Knoten eines Fadens hat einen Zeitpunkt. Die Faeden liegen nach
 * Zeit geordnet in EINER Geometrie, `drawRange` deckt sie auf; die wachsenden Spitzen bewegen sich weich zwischen den Knoten.
 * Die Farben der Zellkerne zeigen, aus welcher Spore sie stammen.
 */
(function () {
  'use strict';
  var A = window.GSAtelier;
  if (!A) return;

  A.szene({
    id: 'myzel', reihe: 'pilz', breite: 2e-3, eltern: 'pilz', flaechen: ['blatt', 'boden', 'faser', 'holz'],
    titel: 'mz_titel', satz: 'mz_satz', mehr: 'mz_mehr', quellen: ['mz_q1', 'mz_q3', 'mz_q2'],

    baue: function (w) {
      var T = w.THREE, H = w.H, g = w.gruppe, rnd = w.rnd, q = w.q, st = q.stufe;
      var i, j, k;
      function V(x, y, z) { return new T.Vector3(x, y, z); }
      function klemm(a, b, c) { return H.klemm(a, b, c); }
      function weich(a, b, x) { var t = klemm((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }
      function lin(hex) { return new T.Color(hex).convertSRGBToLinear(); }
      var dm = new T.Object3D(), fc = new T.Color(), PI2 = Math.PI * 2;

      /* ---------- 1 · Masse und Zeiten (Zeit τ: 0 … 1) ---------- */
      var M = { spA: V(-0.62, 0.11, 1.4), spB: V(0.6, 0.11, -1.4), mitte: V(0.0, 0.075, 0.0), halbX: 1.8, halbZ: 2.6, fus: 0.37, anlage: 0.72, y: 0.062 };

      /* ---------- 2 · Wachstum rechnen ---------- */
      var zweige = [], gitter = {}, NS = 0.09, DT = 0.006;
      function zelleK(x, z) { return Math.floor(x / 0.12) + ',' + Math.floor(z / 0.12); }
      function belege(x, z, zw) { var k0 = zelleK(x, z); (gitter[k0] || (gitter[k0] = [])).push([x, z, zw]); }
      function besetzt(x, z, zw, min) {
        var cx = Math.floor(x / 0.12), cz = Math.floor(z / 0.12), a, b, n, l;
        for (a = -1; a <= 1; a++) for (b = -1; b <= 1; b++) {
          l = gitter[(cx + a) + ',' + (cz + b)]; if (!l) continue;
          for (n = 0; n < l.length; n++) { if (l[n][2] === zw || l[n][2] === zw.eltern || (zw.art === 'D' && l[n][2].art !== 'D')) continue; var dx = l[n][0] - x, dz = l[n][1] - z; if (dx * dx + dz * dz < min * min) return true; }
        }
        return false;
      }
      function neuer(o) {
        var z = { art: o.art, x: o.x, z: o.z, y: o.y === undefined ? M.y : o.y, a: o.a, t0: o.t0, v: o.v, r: o.r, ordnung: o.ordnung, ziel: o.ziel || null, eltern: o.eltern || null, ende: o.ende || 1, seit: 0, lang: 0, max: o.max || 9, lebt: true, knoten: [] };
        z.knoten.push({ x: z.x, y: z.y, z: z.z, t: z.t0 });
        z.rest = 0; z.seite = rnd() < 0.5 ? 1 : -1; z.abstand = 0.17 + rnd() * 0.1; z.phase = rnd() * 10;
        zweige.push(z); return z;
      }
      function winkelNach(ax, az, bx, bz) { return Math.atan2(bz - az, bx - ax); }
      var hauptA = neuer({ art: 'A', x: M.spA.x, z: M.spA.z, a: winkelNach(M.spA.x, M.spA.z, 0, 0), t0: 0.035, v: 4.7, r: 0.056, ordnung: 0, ziel: V(M.mitte.x - 0.02, 0, 0.04), ende: 0.6 });
      var hauptB = neuer({ art: 'B', x: M.spB.x, z: M.spB.z, a: winkelNach(M.spB.x, M.spB.z, 0, 0), t0: 0.065, v: 4.9, r: 0.056, ordnung: 0, ziel: V(M.mitte.x + 0.02, 0, -0.04), ende: 0.6 });
      /* weitere Keimfaeden der beiden Sporen */
      var keim = [[M.spA, 'A', 2.75, 0.07], [M.spA, 'A', -0.35, 0.1], [M.spA, 'A', 1.25, 0.12], [M.spB, 'B', -0.4, 0.1], [M.spB, 'B', 3.5, 0.13], [M.spB, 'B', -1.9, 0.14]];
      for (i = 0; i < keim.length; i++) neuer({ art: keim[i][1], x: keim[i][0].x, z: keim[i][0].z, a: keim[i][2], t0: keim[i][3], v: 3.0, r: 0.046, ordnung: 1, ende: 0.5 });
      /* das gemeinsame Myzel waechst von der Verschmelzungsstelle und aus den Kolonien */
      var nD = 9;
      for (i = 0; i < nD; i++) neuer({ art: 'D', x: Math.cos(i / nD * PI2 + 0.35) * 0.2, z: Math.sin(i / nD * PI2 + 0.35) * 0.2, a: i / nD * PI2 + 0.35, t0: M.fus + 0.04 + rnd() * 0.08, v: 3.6 + rnd() * 1.2, r: 0.055, ordnung: 0, ende: 0.99 });

      var maxSeg = st === 0 ? 1100 : (st === 1 ? 1800 : 2600), nSeg = 0, tau, z1;
      for (tau = 0; tau <= 1.0001; tau += DT) {
        for (i = 0; i < zweige.length; i++) {
          z1 = zweige[i];
          if (!z1.lebt || tau < z1.t0 || nSeg >= maxSeg) continue;
          if (tau > z1.ende) { z1.lebt = false; continue; }
          var schritt = z1.v * DT * (z1.art === 'D' ? 1 - 0.45 * weich(0.75, 1, tau) : 1);
          z1.rest += schritt;
          while (z1.rest >= NS && z1.lebt) {
            z1.rest -= NS;
            var na = z1.a + Math.sin(z1.lang * 6 + z1.phase) * 0.13 + (rnd() - 0.5) * 0.28;
            if (z1.ziel) { var zw = winkelNach(z1.x, z1.z, z1.ziel.x, z1.ziel.z); na = z1.a + Math.atan2(Math.sin(zw - z1.a), Math.cos(zw - z1.a)) * 0.45 + (rnd() - 0.5) * 0.22; }
            /* am Rand des Bildfelds nach innen biegen */
            var ex = z1.x / M.halbX, ez = z1.z / M.halbZ, e2 = ex * ex + ez * ez;
            if (e2 > 0.75) { var zm = Math.atan2(-z1.z, -z1.x); na += Math.atan2(Math.sin(zm - na), Math.cos(zm - na)) * klemm((e2 - 0.75) * 1.6, 0, 0.35); }
            var nx = z1.x + Math.cos(na) * NS, nz = z1.z + Math.sin(na) * NS;
            if (!z1.ziel && (e2 > 1.05 || (z1.lang > 0.3 && besetzt(nx, nz, z1, z1.ordnung ? 0.078 : 0.045)))) { z1.lebt = false; break; }
            z1.a = na; z1.x = nx; z1.z = nz; z1.lang += NS; z1.seit += NS;
            var yy = M.y + (H.rausch(nx * 2.3, nz * 2.3, z1.ordnung * 3) * 0.02) + z1.ordnung * 0.004 + (z1.art === 'D' ? 0.035 * weich(0, 0.3, z1.lang) : 0);
            z1.knoten.push({ x: nx, y: yy, z: nz, t: tau + z1.rest / z1.v * 0 });
            belege(nx, nz, z1); nSeg++;
            if (z1.ziel) { var dx = z1.ziel.x - z1.x, dz = z1.ziel.z - z1.z; if (dx * dx + dz * dz < NS * NS * 1.2) { z1.lebt = false; z1.ende = tau; } }
            if (z1.lang > z1.max) z1.lebt = false;
            /* verzweigen: hinter der Spitze, abwechselnd links und rechts */
            if (z1.lebt && z1.ordnung < 3 && z1.seit > z1.abstand && z1.lang > 0.2 && tau < z1.ende - 0.04) {
              z1.seit = 0; z1.abstand = 0.17 + rnd() * 0.14; z1.seite = -z1.seite;
              neuer({ art: z1.art, x: z1.x, z: z1.z, y: yy, a: z1.a + z1.seite * (0.85 + rnd() * 0.45), t0: tau + 0.02, v: z1.v * 0.66, r: z1.r * 0.82, ordnung: z1.ordnung + 1, eltern: z1, ende: z1.art === 'D' ? 1 : 0.62, max: z1.ordnung > 1 ? 0.42 : (z1.ordnung ? 0.7 : 1.3) });
            }
          }
        }
      }

      /* ---------- 3 · Faeden bauen: alle Stuecke nach Zeit geordnet ---------- */
      var stuecke = [];                                      // [zweig, index]
      for (i = 0; i < zweige.length; i++) for (j = 1; j < zweige[i].knoten.length; j++) stuecke.push([zweige[i], j]);
      stuecke.sort(function (a, b) { return a[0].knoten[a[1]].t - b[0].knoten[b[1]].t; });
      var R = st === 0 ? 3 : (st === 1 ? 4 : 6), n = stuecke.length;
      var pos = new Float32Array(n * R * 2 * 3), nor = new Float32Array(n * R * 2 * 3), col = new Float32Array(n * R * 2 * 3), idx = new Uint32Array(n * R * 6), zeit = new Float32Array(n);
      var FARBE = { A: lin('#f4deb0'), B: lin('#cfe4d6'), D: lin('#f8ebc6') };
      function richtung(z, a) {                             // Richtung am Knoten (gemittelt)
        var kn = z.knoten, p = kn[Math.max(0, a - 1)], n2 = kn[Math.min(kn.length - 1, a + 1)], dx = n2.x - p.x, dy = n2.y - p.y, dz = n2.z - p.z, l = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1;
        return [dx / l, dy / l, dz / l];
      }
      function ringe(z, a, o, rad) {
        var d = richtung(z, a), k0 = z.knoten[a];
        /* quer: (-dz, 0, dx) und deren Kreuzprodukt */
        var ux = -d[2], uz = d[0], ul = Math.sqrt(ux * ux + uz * uz) || 1; ux /= ul; uz /= ul;
        var vx = d[1] * uz - 0 * d[2], vy = d[2] * ux - d[0] * uz, vz = 0 * d[0] - d[1] * ux;
        for (var s = 0; s < R; s++) {
          var c = Math.cos(s / R * PI2), si = Math.sin(s / R * PI2), ax = c * ux + si * vx, ay = si * vy, az = c * uz + si * vz, p = (o + s) * 3;
          pos[p] = k0.x + ax * rad; pos[p + 1] = k0.y + ay * rad; pos[p + 2] = k0.z + az * rad;
          nor[p] = ax; nor[p + 1] = ay; nor[p + 2] = az;
          var f = FARBE[z.art]; col[p] = f.r; col[p + 1] = f.g; col[p + 2] = f.b;
        }
      }
      for (i = 0; i < n; i++) {
        var z2 = stuecke[i][0], a2 = stuecke[i][1], o = i * R * 2;
        ringe(z2, a2 - 1, o, z2.r); ringe(z2, a2, o + R, z2.r);
        zeit[i] = z2.knoten[a2].t;
        for (j = 0; j < R; j++) {
          var m0 = o + j, m1 = o + (j + 1) % R, b0 = o + R + j, b1 = o + R + (j + 1) % R, p2 = i * R * 6 + j * 6;
          idx[p2] = m0; idx[p2 + 1] = m1; idx[p2 + 2] = b0; idx[p2 + 3] = m1; idx[p2 + 4] = b1; idx[p2 + 5] = b0;
        }
      }
      var hGeo = new T.BufferGeometry();
      hGeo.setAttribute('position', new T.BufferAttribute(pos, 3)); hGeo.setAttribute('normal', new T.BufferAttribute(nor, 3)); hGeo.setAttribute('color', new T.BufferAttribute(col, 3)); hGeo.setIndex(new T.BufferAttribute(idx, 1));
      var hMat = H.glas({ farbe: '#ffffff', ecken: true, durchsicht: 0.5, rand: 0.5, rau: 0.2, glanz: 0.8, leuchten: '#54461e', leuchtkraft: 0.3 });
      var hyphen = new T.Mesh(hGeo, hMat); hyphen.renderOrder = 3; hyphen.frustumCulled = false; g.add(hyphen);
      function bis(arr, anz, t) { var lo = 0, hi = anz; while (lo < hi) { var m = (lo + hi) >> 1; if (arr[m] <= t) lo = m + 1; else hi = m; } return lo; }

      /* ---------- 4 · Querwaende, Schnallen, Zellkerne ---------- */
      var septen = [], schnallen = [], kerne = [];
      for (i = 0; i < zweige.length; i++) {
        var z3 = zweige[i], len = 0, naechste = 0.34 + (i % 3) * 0.05, zelleNr = 0, kernGesetzt = false, halb = 0.17;
        for (j = 1; j < z3.knoten.length; j++) {
          len += NS; var k1 = z3.knoten[j], d = richtung(z3, j);
          if (!kernGesetzt && len >= halb) {
            kernGesetzt = true;
            var farben = z3.art === 'A' ? ['A'] : (z3.art === 'B' ? ['B'] : ['A', 'B']);
            for (k = 0; k < farben.length; k++) {
              var off = farben.length > 1 ? (k ? 0.052 : -0.052) : 0;
              kerne.push({ x: k1.x + d[0] * off, y: k1.y, z: k1.z + d[2] * off, d: d, s: farben[k], r: z3.r, t: k1.t + 0.01 });
            }
          }
          if (len >= naechste) {
            naechste = len + 0.36; halb = len + 0.18; kernGesetzt = false; zelleNr++;
            var ts = k1.t + 0.025;
            septen.push({ x: k1.x, y: k1.y, z: k1.z, d: d, r: z3.r, t: ts, zw: i });
            if (z3.art === 'D' && z3.ordnung < 2) schnallen.push({ x: k1.x, y: k1.y, z: k1.z, d: d, r: z3.r, t: ts + 0.015, seite: zelleNr % 2 ? 1 : -1, zw: i });
          }
        }
      }
      function nachZeit(l) { l.sort(function (a, b) { return a.t - b.t; }); var t = new Float32Array(l.length); for (var a = 0; a < l.length; a++) t[a] = l[a].t; return t; }
      var tSep = nachZeit(septen), tSch = nachZeit(schnallen), tKern = nachZeit(kerne);
      function quer(obj) { dm.lookAt(obj.x + obj.d[0], obj.y + obj.d[1], obj.z + obj.d[2]); }
      var sepG = new T.RingGeometry(0.28, 1, st === 0 ? 8 : 14, 1);
      var sepMesh = new T.InstancedMesh(sepG, H.haut({ art: null, farbe: '#7a5a22', rau: 0.6, doppelt: true, leuchten: '#4a300a', leuchtkraft: 0.5 }), Math.max(1, septen.length));
      for (i = 0; i < septen.length; i++) { var s1 = septen[i]; dm.position.set(s1.x, s1.y, s1.z); quer(s1); dm.scale.setScalar(s1.r * 0.94); dm.updateMatrix(); sepMesh.setMatrixAt(i, dm.matrix); }
      sepMesh.frustumCulled = false; g.add(sepMesh);
      /* Schnalle: ein kleiner Henkel, der an der Querwand seitlich ueber sie hinweggreift */
      var bogen = new T.TorusGeometry(0.052, 0.02, st === 0 ? 3 : 5, st === 0 ? 7 : 12, Math.PI * 1.15);
      var schMat = H.haut({ art: null, farbe: '#b9904a', rau: 0.45, leuchten: '#4a3008', leuchtkraft: 0.45 });
      var schMesh = new T.InstancedMesh(bogen, schMat, Math.max(1, schnallen.length));
      var quat = new T.Quaternion(), bas = new T.Matrix4(), vx1 = V(0, 0, 0), vy1 = V(0, 0, 0), vz1 = V(0, 0, 0);
      for (i = 0; i < schnallen.length; i++) {
        var s2 = schnallen[i];
        vx1.set(s2.d[0], 0, s2.d[2]).normalize();
        vy1.set(-vx1.z * s2.seite, 0.65, vx1.x * s2.seite).normalize();
        vz1.crossVectors(vx1, vy1);
        bas.makeBasis(vx1, vy1, vz1); quat.setFromRotationMatrix(bas);
        dm.position.set(s2.x + vy1.x * s2.r * 0.8, s2.y + vy1.y * s2.r * 0.8, s2.z + vy1.z * s2.r * 0.8); dm.quaternion.copy(quat); dm.scale.setScalar(s2.r / 0.056); dm.updateMatrix(); schMesh.setMatrixAt(i, dm.matrix);
      }
      schMesh.frustumCulled = false; g.add(schMesh);
      var kernFarbe = { A: lin('#ff7d10'), B: lin('#0ea89c') };
      var kernMesh = new T.InstancedMesh(st === 0 ? new T.IcosahedronGeometry(1, 0) : new T.SphereGeometry(1, st === 1 ? 6 : 7, st === 1 ? 4 : 5), H.haut({ art: null, farbe: '#ffffff', rau: 0.4, leuchten: '#2a1c08', leuchtkraft: 0.7 }), Math.max(1, kerne.length));
      for (i = 0; i < kerne.length; i++) {
        var kk = kerne[i]; dm.position.set(kk.x, kk.y + 0.004, kk.z); quer(kk); dm.scale.set(kk.r * 0.68, kk.r * 0.68, kk.r * 1.3); dm.updateMatrix(); kernMesh.setMatrixAt(i, dm.matrix);
        kernMesh.setColorAt(i, kernFarbe[kk.s]);
      }
      kernMesh.frustumCulled = false; g.add(kernMesh);

      /* ---------- 5 · Wachsende Spitzen ---------- */
      var NT = zweige.length;
      var kegel = new T.CylinderGeometry(0.9, 1, 1, st === 0 ? 4 : 6, 1, true); H.lege(kegel, 0, 0.5, 0);
      var kuppe = new T.SphereGeometry(1, st === 0 ? 5 : (st === 1 ? 6 : 8), st === 2 ? 5 : 3, 0, PI2, 0, Math.PI / 2);
      var spMat = H.glas({ farbe: '#ffffff', durchsicht: 0.34, rand: 0.45, rau: 0.2, glanz: 0.8, leuchten: '#6a5420', leuchtkraft: 0.45 });
      var stumpf = new T.InstancedMesh(kegel, spMat, NT), spitzen = new T.InstancedMesh(kuppe, spMat, NT);
      stumpf.frustumCulled = spitzen.frustumCulled = false; stumpf.renderOrder = spitzen.renderOrder = 3; g.add(stumpf, spitzen);
      var JUNG = lin('#ffe9a8'), ALT = { A: FARBE.A, B: FARBE.B, D: FARBE.D };
      fc.setRGB(1, 1, 1); for (i = 0; i < NT; i++) { stumpf.setColorAt(i, fc); spitzen.setColorAt(i, fc); }
      var korpus = new T.InstancedMesh(new T.IcosahedronGeometry(1, st === 2 ? 1 : 0), H.haut({ art: null, farbe: '#b05a00', rau: 0.5, leuchten: '#8a3c00', leuchtkraft: 0.6 }), NT);
      korpus.frustumCulled = false; g.add(korpus);
      var vA = V(0, 0, 0), vD = V(0, 0, 0), auf = V(0, 1, 0), qu = new T.Quaternion(), mm = new T.Matrix4(), ms = V(1, 1, 1);
      var zeiger = new Int32Array(NT);
      /** Spitze eines Zweigs zur Zeit t; schreibt Ort in vA und Richtung in vD; false, wenn er noch nicht begonnen hat. */
      function spitze(z, t) {
        var kn = z.knoten, L = kn.length, a = 1;
        if (t <= z.t0 || L < 2) return false;
        while (a < L && kn[a].t <= t) a++;
        if (a >= L) { var e = kn[L - 1], v = kn[L - 2]; vA.set(e.x, e.y, e.z); vD.set(e.x - v.x, e.y - v.y, e.z - v.z).normalize(); return 2; }
        var p = kn[a - 1], n3 = kn[a], u = klemm((t - p.t) / Math.max(1e-6, n3.t - p.t), 0, 1);
        vA.set(p.x + (n3.x - p.x) * u, p.y + (n3.y - p.y) * u, p.z + (n3.z - p.z) * u); vD.set(n3.x - p.x, n3.y - p.y, n3.z - p.z).normalize();
        return 1;
      }
      function setzeSpitzen(t) {
        var nn = 0, nk = 0;
        for (var a = 0; a < NT; a++) {
          var z = zweige[a], art = spitze(z, t); if (!art) continue;
          var kn = z.knoten, b = 0;
          while (b + 1 < kn.length && kn[b + 1].t <= t) b++;
          var p = kn[b], l = Math.sqrt((vA.x - p.x) * (vA.x - p.x) + (vA.y - p.y) * (vA.y - p.y) + (vA.z - p.z) * (vA.z - p.z));
          var waechst = art === 1 || t < z.knoten[z.knoten.length - 1].t + 0.02;
          qu.setFromUnitVectors(auf, vD);
          if (l > 0.001) { vD.set(vA.x - p.x, vA.y - p.y, vA.z - p.z).normalize(); qu.setFromUnitVectors(auf, vD); ms.set(z.r, l, z.r); mm.compose(dm.position.set(p.x, p.y, p.z), qu, ms); stumpf.setMatrixAt(nn, mm); }
          else { ms.set(0, 0, 0); mm.compose(vA, qu, ms); stumpf.setMatrixAt(nn, mm); }
          var gr = z.r * (waechst ? 1.04 : 1);
          ms.set(gr, gr * (waechst ? 1.6 : 1), gr); mm.compose(vA, qu, ms); spitzen.setMatrixAt(nn, mm);
          if (waechst) { ms.setScalar(z.r * 0.52); mm.compose(dm.position.set(vA.x + vD.x * z.r * 0.75, vA.y + vD.y * z.r * 0.75, vA.z + vD.z * z.r * 0.75), qu, ms); korpus.setMatrixAt(nk++, mm); }
          var fa = waechst ? JUNG : ALT[z.art]; stumpf.setColorAt(nn, ALT[z.art]); spitzen.setColorAt(nn, fa); nn++;
        }
        korpus.count = nk; korpus.instanceMatrix.needsUpdate = true;
        stumpf.count = spitzen.count = nn; stumpf.instanceMatrix.needsUpdate = spitzen.instanceMatrix.needsUpdate = true; stumpf.instanceColor.needsUpdate = spitzen.instanceColor.needsUpdate = true;
      }

      /* ---------- 6 · Sporen ---------- */
      var sporenMat = H.glas({ farbe: '#c98a4a', durchsicht: 0.28, rand: 0.4, rau: 0.25, glanz: 0.8, leuchten: '#6a3a10', leuchtkraft: 0.4 });
      var sporenG = new T.SphereGeometry(1, st === 0 ? 14 : 24, st === 0 ? 10 : 18); H.verforme(sporenG, 0.03, 3, 2); sporenG.computeVertexNormals();
      var sporen = [];
      [[M.spA, 'A', 0.8], [M.spB, 'B', -0.7]].forEach(function (s) {
        var m = new T.Mesh(sporenG, sporenMat); m.position.copy(s[0]); m.scale.set(0.17, 0.125, 0.13); m.rotation.y = s[2]; m.renderOrder = 4; g.add(m); sporen.push(m);
        var kn1 = new T.Mesh(new T.SphereGeometry(1, 10, 8), H.haut({ art: null, farbe: '#ffffff', rau: 0.4, leuchten: '#2a1a00', leuchtkraft: 0.5 })); kn1.material.color.copy(kernFarbe[s[1]]); kn1.position.copy(s[0]); kn1.scale.setScalar(0.05); g.add(kn1);
        /* Stielchen: die Spore sass an einem Zipfel */
        var sp = new T.Mesh(new T.ConeGeometry(0.03, 0.08, 8), sporenMat); sp.position.set(s[0].x - Math.cos(s[2]) * 0.17, s[0].y - 0.02, s[0].z + Math.sin(s[2]) * 0.17); sp.rotation.set(0, s[2], Math.PI / 2 + 0.3); g.add(sp);
      });

      /* ---------- 7 · Verschmelzung ---------- */
      var fusGeo = new T.SphereGeometry(1, 14, 10); H.verforme(fusGeo, 0.1, 2, 7); fusGeo.computeVertexNormals();
      var fusion = new T.Mesh(fusGeo, H.glas({ farbe: '#ffd880', durchsicht: 0.6, rand: 0.5, rau: 0.2, leuchten: '#b4741a', leuchtkraft: 0.6 })); fusion.position.copy(M.mitte); fusion.renderOrder = 4; g.add(fusion);
      var schein = H.schein({ farbe: '#ffd46a', groesse: 0.9, kraft: 0.55 }); schein.position.set(M.mitte.x, M.mitte.y + 0.08, M.mitte.z); g.add(schein);

      /* ---------- 8 · Fruchtkoerper-Anlage: Faeden steigen auf und verflechten sich zu einem Knoten ---------- */
      var kX = M.mitte.x, kZ = M.mitte.z;
      var profil = [[0.001, 0], [0.2, 0.02], [0.23, 0.14], [0.19, 0.3], [0.24, 0.4], [0.33, 0.5], [0.34, 0.6], [0.28, 0.72], [0.15, 0.8], [0.001, 0.83]];
      function pR(y) { for (var a = 1; a < profil.length; a++) if (profil[a][1] >= y) { var u = (y - profil[a - 1][1]) / Math.max(1e-6, profil[a][1] - profil[a - 1][1]); return H.misch(profil[a - 1][0], profil[a][0], u); } return 0.01; }
      var knopfGeo = H.drehform(profil, { seg: [18, 30, 36][st], glatt: st === 0 ? 2 : 3 }); H.verforme(knopfGeo, 0.016, 7, 5); knopfGeo.computeVertexNormals();
      H.faerbe(knopfGeo, function (x, y, z, c) { c.copy(lin('#efe0c0')).lerp(lin('#b98a52'), weich(0.42, 0.78, y)); });
      var knopfMat = H.haut({ ecken: true, art: 'faser', farbe: '#ffffff', mass: [6, 3], rau: 0.75, relief: 0.035, leuchten: '#5a4826', leuchtkraft: 0.2 });
      var knopf = new T.Mesh(knopfGeo, knopfMat); knopf.position.set(kX, 0.02, kZ); g.add(knopf);
      var webS = [], nWeb = st === 0 ? 24 : (st === 1 ? 34 : 64);
      for (i = 0; i < nWeb; i++) {
        var a4 = i / nWeb * PI2 + rnd() * 0.3, dreh = (rnd() < 0.5 ? -1 : 1) * (0.5 + rnd() * 1.1), hoch = 0.1 + rnd() * 0.38, pts = [];
        var r0 = 0.34 + rnd() * 0.3;
        pts.push(V(kX + Math.cos(a4) * r0, M.y, kZ + Math.sin(a4) * r0));
        for (j = 1; j <= 6; j++) { var u4 = j / 6, y4 = Math.min(0.82, hoch * u4), rr = pR(y4) * 1.04 + 0.008 + (j === 1 ? 0.08 : 0); var aw = a4 + dreh * u4; pts.push(V(kX + Math.cos(aw) * rr, 0.035 + y4, kZ + Math.sin(aw) * rr)); }
        var kurve = H.bahn(pts), L = [10, 14, 18][st], Rw = st === 0 ? 3 : 4;
        webS.push({ geo: H.rohr(kurve, function (u) { return 0.016 * (1 - u * 0.45); }, { lang: L, rund: Rw, kappen: false }), L: L, R: Rw, t: rnd() * 0.1 });
      }
      /* die Faeden wachsen gemeinsam: Dreiecke nach Hoehe ueber alle Faeden verschraenkt ordnen */
      var webGeos = webS.map(function (s) { return s.geo; }), jeAbschnitt = (webS[0].R) * 6, Lw = webS[0].L, offs = [], o4 = 0;
      for (i = 0; i < webGeos.length; i++) { offs.push(o4); o4 += webGeos[i].attributes.position.count; }
      var webIdx = [];
      for (j = 0; j < Lw; j++) for (i = 0; i < webGeos.length; i++) { var ia = webGeos[i].index.array; for (k = 0; k < jeAbschnitt; k++) webIdx.push(ia[j * jeAbschnitt + k] + offs[i]); }
      var webGeo = H.zusammen(webGeos); webGeo.setIndex(webIdx);
      var geflecht = new T.Mesh(webGeo, H.haut({ art: null, farbe: '#f6ecd2', rau: 0.55, leuchten: '#8a7648', leuchtkraft: 0.28 })); geflecht.frustumCulled = false; g.add(geflecht);
      var webN = webIdx.length;

      /* ---------- 9 · Nahrung: ein vermoderndes Blatt und Holzsplitter ---------- */
      var um = [], NU = 40;
      for (i = 0; i < NU; i++) {
        var a5 = i / NU * PI2, zack = 1 + 0.07 * Math.sin(a5 * 9) + 0.11 * H.rausch(Math.cos(a5) * 2, Math.sin(a5) * 2, 4);
        um.push([Math.cos(a5) * 2.05 * zack, Math.sin(a5) * 2.95 * zack]);
      }
      var blattGeo = H.blech(um, { teilung: st === 0 ? 1 : 2, woelbung: 0, form: function (x, y) { var r2 = (x * x) / 4.2 + (y * y) / 8.7; return H.rausch(x * 2.2, y * 2.2, 1) * 0.02 + Math.pow(Math.max(0, r2 - 0.6), 2) * 0.5; } });
      H.faerbe(blattGeo, function (x, y, z, c) {
        var n1 = H.wolke(x * 1.3, y * 1.3, 2, 4), n2 = H.wolke(x * 4, y * 4, 7, 3);
        c.copy(lin('#5c3c1c')).lerp(lin('#2c1c0e'), klemm(0.5 + n1 * 1.4, 0, 1)); if (n2 > 0.22) c.lerp(lin('#7a5724'), klemm((n2 - 0.22) * 2.5, 0, 0.7));
        var r2 = (x * x) / 4.2 + (y * y) / 8.7; if (r2 > 0.6) c.multiplyScalar(1 - klemm((r2 - 0.6) * 0.9, 0, 0.6));
      });
      var blattMat = H.haut({ art: 'blatt', farbe: '#ffffff', ecken: true, mass: 7, rau: 0.85, relief: 0.022, doppelt: true });
      var blatt = new T.Mesh(blattGeo, blattMat); blatt.rotation.x = -Math.PI / 2; blatt.position.y = -0.008; g.add(blatt);
      var adern = [];
      function ader(pts2, r) { adern.push(H.rohr(H.bahn(pts2), function (u) { return r * (1 - u * 0.75); }, { lang: st === 0 ? 10 : 20, rund: st === 0 ? 4 : 6, kappen: false })); }
      ader([V(-0.1, -0.012, 2.95), V(0.05, -0.006, 1.2), V(-0.05, -0.006, -0.6), V(0.1, -0.012, -2.75)], 0.07);
      for (i = 0; i < 5; i++) {
        var zz = 1.9 - i * 0.95;
        for (j = -1; j <= 1; j += 2) ader([V(0.02, -0.012, zz), V(j * 0.55, -0.008, zz - 0.35), V(j * 1.15, -0.008, zz - 0.85), V(j * 1.75, -0.012, zz - 1.15)], 0.036);
      }
      g.add(new T.Mesh(H.zusammen(adern), H.haut({ art: null, farbe: '#4a3014', rau: 0.8, leuchten: '#140a02', leuchtkraft: 0.2 })));
      var holzGeos = [];
      var HOLZ = [[-1.55, 0.1, -1.0, 0.8, 0.24, 0.42, 0.5], [1.55, 0.09, 1.0, 0.7, 0.2, 0.36, -0.7], [1.5, 0.07, -1.95, 0.48, 0.15, 0.24, 0.25], [-1.6, 0.06, 1.9, 0.42, 0.13, 0.22, -0.3]];
      for (i = 0; i < HOLZ.length; i++) {
        var hh = HOLZ[i], hg = H.rundquader(hh[3], hh[4], hh[5], 0.04, st === 0 ? 2 : 4); H.verforme(hg, 0.04, 5, i + 1); hg.computeVertexNormals(); H.lege(hg, hh[0], hh[1], hh[2], 1, 1, 1, 0, hh[6], 0); holzGeos.push(hg);
      }
      var holzMat = H.haut({ art: 'holz', farbe: '#4e2c12', mass: [1, 1], rau: 0.85, relief: 0.03 });
      var holz = new T.Mesh(H.zusammen(holzGeos), holzMat); g.add(holz);
      /* eine feine Baumwurzel am Rand: Andere Pilze leben mit Baeumen, ihr Mantel umhuellt die Wurzelenden (weiter in `mykorrhiza`) */
      var wzHaupt = H.bahn([V(2.95, -0.06, 3.2), V(2.32, 0.08, 2.78), V(1.8, 0.14, 2.38), V(1.32, 0.13, 2.14)]), wzL = [14, 22, 30][st], wzR = [7, 10, 14][st];
      var wzHolz = H.rohr(wzHaupt, function (u) { return 0.165 - 0.06 * u; }, { lang: wzL, rund: wzR }); H.verforme(wzHolz, 0.02, 6, 21); wzHolz.computeVertexNormals();
      var wzMantel = [], wzFaden = [], wzEnden = [[[1.62, 0.14, 2.27], [1.32, 0.13, 2.14], [1.04, 0.12, 2.06]], [[1.74, 0.14, 2.34], [1.63, 0.17, 2.08], [1.54, 0.14, 1.86]], [[1.9, 0.13, 2.45], [1.7, 0.14, 2.62], [1.47, 0.11, 2.72]]];
      for (i = 0; i < wzEnden.length; i++) {
        var wzB = H.bahn(wzEnden[i].map(function (p) { return V(p[0], p[1], p[2]); }));
        var wzG = H.rohr(wzB, function (u) { return (0.1 + 0.04 * u) * Math.sqrt(Math.max(0.02, 1 - Math.pow(Math.max(0, (u - 0.72) / 0.28), 2))); }, { lang: st === 0 ? 10 : 20, rund: wzR }); H.verforme(wzG, 0.02, 8, 30 + i); wzG.computeVertexNormals(); wzMantel.push(wzG);
        for (j = 0; j < [9, 16, 26][st]; j++) {
          var wzU = 0.25 + 0.75 * rnd(), wzP = wzB.getPointAt(wzU), wzT = wzB.getTangentAt(wzU), wzS = rnd() < 0.5 ? -1 : 1, wzA = Math.atan2(wzT.z, wzT.x) + wzS * (0.7 + rnd() * 0.8), wzLg = 0.14 + rnd() * 0.3, wzK = (rnd() - 0.5) * 0.26;
          var wzE = V(wzP.x + Math.cos(wzA) * (0.1 + wzLg), 0.03, wzP.z + Math.sin(wzA) * (0.1 + wzLg));
          wzFaden.push(H.rohr(H.bahn([V(wzP.x + Math.cos(wzA) * 0.07, wzP.y + 0.03, wzP.z + Math.sin(wzA) * 0.07), V((wzP.x + wzE.x) / 2 - Math.sin(wzA) * wzK, 0.1, (wzP.z + wzE.z) / 2 + Math.cos(wzA) * wzK), wzE]), function (u) { return 0.0105 * (1 - 0.6 * u); }, { lang: st === 0 ? 6 : 11, rund: 4, kappen: false }));
        }
      }
      var wurzel = new T.Mesh(wzHolz, H.haut({ art: 'faser', farbe: '#3a2210', mass: [5, 2], rau: 0.9, relief: 0.03 }));
      var mantel = new T.Mesh(H.zusammen(wzMantel), H.haut({ art: 'faser', farbe: '#7d5c2e', mass: [7, 4], rau: 0.8, relief: 0.035 }));
      var mantelFaden = new T.Mesh(H.zusammen(wzFaden), H.haut({ art: null, farbe: '#80683e', rau: 0.7 }));
      g.add(wurzel, mantel, mantelFaden);
      var kruN = [50, 100, 130][st], kru = new T.InstancedMesh(new T.IcosahedronGeometry(1, 0), H.haut({ art: null, farbe: '#ffffff', rau: 0.95 }), kruN), kc = 0;
      for (i = 0; i < kruN * 2 && kc < kruN; i++) {
        var a6 = rnd() * PI2, f6 = 0.9 + rnd() * 0.45, cr = 0.02 + rnd() * rnd() * 0.12;
        dm.position.set(Math.cos(a6) * 2.05 * f6, -0.02 + cr * 0.4, Math.sin(a6) * 2.95 * f6); dm.rotation.set(rnd() * 6, rnd() * 6, rnd() * 6); dm.scale.set(cr * 1.3, cr * 0.7, cr); dm.updateMatrix(); kru.setMatrixAt(kc, dm.matrix);
        fc.copy(lin(['#5a3f26', '#3e2b1a', '#745032'][i % 3])).multiplyScalar(1 + rnd() * 0.6); kru.setColorAt(kc, fc); kc++;
      }
      kru.count = kc; kru.frustumCulled = false; g.add(kru);
      var erdMat = H.rand(H.haut({ art: 'boden', farbe: '#0d0904', mass: 6, rau: 0.95 }), { mitte: [0, 0], halb: [1.8, 2.6], weich: 1.6, vorn: false });
      var erde = new T.Mesh(new T.CircleGeometry(5.2, 40), erdMat); erde.rotation.x = -Math.PI / 2; erde.position.y = -0.08; g.add(erde);

      /* ---------- 10 · Verdauen und aufnehmen: Teilchen vom Blatt in die Faeden ---------- */
      var zuWege = [], miWege = [];
      (function () {
        var kand = [], a, b;
        for (a = 0; a < zweige.length; a++) { var z = zweige[a]; for (b = 3; b < z.knoten.length - 1; b += 5) if (z.knoten[b].t < 0.55) kand.push([z, b]); }
        var soll = st === 0 ? 14 : 26, schr = Math.max(1, Math.floor(kand.length / soll));
        for (a = 0; a < kand.length && zuWege.length + miWege.length < soll; a += schr) {
          var z6 = kand[a][0], m6 = kand[a][1], k6 = z6.knoten[m6], sg = a % 2 ? 1 : -1, d6 = richtung(z6, m6);
          var start = V(k6.x - d6[2] * sg * 0.24, 0.015, k6.z + d6[0] * sg * 0.24), pts6 = [start, V((start.x + k6.x) / 2, k6.y + 0.04, (start.z + k6.z) / 2), V(k6.x, k6.y + z6.r * 0.9, k6.z)];
          for (b = m6 - 1; b >= Math.max(0, m6 - 10); b--) pts6.push(V(z6.knoten[b].x, z6.knoten[b].y + z6.r * 0.9, z6.knoten[b].z));       // danach fliessen sie im Faden weiter, obenauf gezeichnet, damit man sie sieht
          (zuWege.length <= miWege.length * 2 ? zuWege : miWege).push(H.bahn(pts6, { spannung: 0.35 }));
        }
      })();
      var sZu = H.strom({ stoff: 'zucker', bahn: zuWege, n: 84, tempo: 0.16, streuung: 0.01, groesse: 0.05, ende: 0.12, samen: 7 });
      var sMi = H.strom({ stoff: 'mineral', bahn: miWege.length ? miWege : zuWege, n: 54, tempo: 0.14, streuung: 0.01, groesse: 0.055, ende: 0.12, samen: 9 });
      g.add(sZu.objekt, sMi.objekt);
      var stroeme = [sZu, sMi];

      /* ---------- 11 · Zustand ---------- */
      var Zs = { tau: 0, ziel: 0.64, gesetzt: -1, erst: true, teil: null, hand: false };
      var BEDARF = { keim: 0.16, spitze: 0.3, wand: 0.34, zweig: 0.34, fusion: 0.45, schnalle: 0.7, kerne: 0.66, anlage: 0.97, nahrung: 0.4, spore: 0, wurzel: 0 };
      function setze_(t) {
        hyphen.geometry.setDrawRange(0, bis(zeit, zeit.length, t) * R * 6);
        sepMesh.count = bis(tSep, septen.length, t); schMesh.count = bis(tSch, schnallen.length, t); kernMesh.count = bis(tKern, kerne.length, t);
        setzeSpitzen(t);
        var f = weich(M.fus - 0.015, M.fus + 0.05, t); fusion.visible = f > 0.01; fusion.scale.set(0.125 * f, 0.085 * f, 0.125 * f);
        schein.material.opacity = 0.75 * weich(M.fus - 0.02, M.fus + 0.02, t) * (1 - (Zs.teil === 'fusion' ? 0.35 : 0.8) * weich(M.fus + 0.05, M.fus + 0.22, t));
        schein.visible = schein.material.opacity > 0.01;
        var a = weich(M.anlage, 0.92, t); geflecht.geometry.setDrawRange(0, Math.floor(webN * a / jeAbschnitt / nWeb) * jeAbschnitt * nWeb); geflecht.visible = a > 0.01;
        var b = weich(0.77, 1.0, t); knopf.visible = b > 0.01; knopf.scale.set(0.4 + 0.6 * b, b, 0.4 + 0.6 * b);
        var nahr = weich(0.12, 0.32, t); sZu.staerke = nahr; sMi.staerke = nahr;
        Zs.gesetzt = t;
      }
      function ziel() {
        var s = klemm(Number(w.regler.zeit) / 100, 0, 1);
        Zs.ziel = Math.max(s, BEDARF[Zs.teil] || 0);
      }

      /* ---------- 12 · Orte der Teile ---------- */
      /** Ort eines Teils: erst sichtbar, wenn es zur Zeit τ da ist (oder gewaehlt wurde und gerade waechst). */
      function ab_(id, t0, x, y, z) { return function (v) { return Zs.tau >= t0 || Zs.teil === id ? v.set(x, y, z) : v.set(0, -60, 0); }; }
      function findeZweig(pred, ab) { var a, n7 = 0; for (a = 0; a < zweige.length; a++) if (pred(zweige[a])) { if (n7++ >= (ab || 0)) return zweige[a]; } return zweige[0]; }
      var spitzZ = findeZweig(function (z) { return z.art === 'D' && z.ordnung === 0 && z.knoten.length > 12; }, 1);
      var spitzBesten = null, wenig = 1e9;
      for (i = 0; i < zweige.length; i++) {            /* ein Faden, der zur Startzeit noch waechst und moeglichst frei liegt */
        var zz7 = zweige[i];
        if (zz7.art !== 'D' || zz7.knoten[zz7.knoten.length - 1].t < 0.68 || !spitze(zz7, 0.64)) continue;
        var dicht = vA.z < -0.3 ? 6 : 0;
        for (j = 0; j < zweige.length; j++) for (k = 0; k < zweige[j].knoten.length; k++) {
          var kn7 = zweige[j].knoten[k], qx = kn7.x - vA.x, qz = kn7.z - vA.z;
          if (zweige[j] !== zz7 && kn7.t <= 0.64 && qx * qx + qz * qz < 0.08) dicht++;
        }
        if (dicht < wenig) { wenig = dicht; spitzBesten = zz7; }
      }
      if (spitzBesten) spitzZ = spitzBesten;
      var sepW = null, schW = null, verzweig = null;
      for (i = 0; i < septen.length; i++) { var sp7 = septen[i], za7 = zweige[sp7.zw]; if (za7.art === 'A' && sp7.t < 0.32 && sp7.zw === 0 && !sepW) sepW = sp7; }
      if (!sepW) sepW = septen[0];
      var besteS = 9;
      for (i = 0; i < schnallen.length; i++) { var s7 = schnallen[i]; if (s7.t > 0.62) continue; var dd = Math.abs(s7.x - 0.55) + Math.abs(s7.z - 0.55); if (dd < besteS) { besteS = dd; schW = s7; } }
      if (!schW) schW = schnallen[0] || { x: 0.4, y: M.y, z: 0.4 };
      var besteV = 9;
      for (i = 0; i < zweige.length; i++) { var z8 = zweige[i]; if (z8.eltern && z8.art === 'B' && z8.t0 < 0.3 && z8.knoten.length > 3) { var dv = Math.abs(z8.knoten[0].x - 0.3) + Math.abs(z8.knoten[0].z + 0.8); if (dv < besteV) { besteV = dv; verzweig = z8.knoten[0]; } } }
      if (!verzweig) verzweig = zweige[1].knoten[4];
      var kernW = null, besteK = 9;
      for (i = 0; i < kerne.length; i += 1) { var ke = kerne[i]; if (ke.t > 0.6 || zweige.length < 1) continue; var dk = Math.abs(ke.x + 0.6) + Math.abs(ke.z - 0.3); if (dk < besteK && ke.t > 0.45) { besteK = dk; kernW = ke; } }
      if (!kernW) kernW = kerne[kerne.length - 1];
      var kg_ = hauptA.knoten[Math.min(3, hauptA.knoten.length - 1)];
      function spitzeBei(v, t) { if (!spitze(spitzZ, Math.min(Math.max(t, 0.3), 1))) spitze(spitzZ, 0.99); return v.copy(vA); }
      function spitzOrt(v) { return spitzeBei(v, Zs.tau); }
      function blickAuf(o, ab, win, ho) { return { auf: [o.x, o.y || M.y, o.z], abstand: ab, winkel: win || 0, hoehe: ho || 55 }; }

      return {
        kamera: { auf: [0, 0.0, 0.05], abstand: 6.1, winkel: 0, hoehe: 60, min: 0.9, max: 11, hoeheMin: 18, hoeheMax: 80, boden: 0.0, schwenk: 2.2 },
        stoffe: ['zucker', 'mineral'],
        teile: [
          { id: 'spore', titel: 'mz_spore', satz: 'mz_spore_s', mehr: 'mz_spore_m', ort: V(M.spA.x, 0.25, M.spA.z), rang: 1, hell: [sporen[0]],
            blick: blickAuf(M.spA, 1.45, -12, 48) },
          { id: 'keim', titel: 'mz_keim', satz: 'mz_keim_s', ort: ab_('keim', 0.1, kg_.x, kg_.y + 0.05, kg_.z), rang: 2,
            blick: blickAuf({ x: kg_.x, z: kg_.z }, 1.5, -6, 58) },
          { id: 'spitze', titel: 'mz_spitze', satz: 'mz_spitze_s', mehr: 'mz_spitze_m', ort: function (v) { if (!(Zs.tau > 0.45 || Zs.teil === 'spitze')) return v.set(0, -60, 0); spitzOrt(v); v.x -= vD.x * 0.17; v.z -= vD.z * 0.17; v.y += 0.05; return v; }, rang: 1, hell: [spitzen, stumpf],
            blick: { get auf() { var v = spitzeBei(V(0, 0, 0), Math.max(Zs.ziel, 0.5)); return [v.x, v.y, v.z]; }, abstand: 1.0, winkel: 0, hoehe: 56 } },
          { id: 'wand', titel: 'mz_wand', satz: 'mz_wand_s', mehr: 'mz_wand_m', ort: ab_('wand', sepW.t, sepW.x, sepW.y + 0.04, sepW.z), rang: 2, hell: [sepMesh],
            blick: blickAuf(sepW, 0.72, -8, 66) },
          { id: 'zweig', titel: 'mz_zweig', satz: 'mz_zweig_s', ort: ab_('zweig', verzweig.t + 0.05, verzweig.x, verzweig.y + 0.04, verzweig.z), rang: 2,
            blick: blickAuf(verzweig, 1.6, 4, 60) },
          { id: 'fusion', titel: 'mz_fusion', satz: 'mz_fusion_s', mehr: 'mz_fusion_m', ort: ab_('fusion', M.fus, M.mitte.x, M.mitte.y + 0.09, M.mitte.z), rang: 1, hell: [fusion],
            blick: blickAuf(M.mitte, 1.6, 8, 62) },
          { id: 'schnalle', titel: 'mz_schnalle', satz: 'mz_schnalle_s', mehr: 'mz_schnalle_m', ort: ab_('schnalle', schW.t || 0.6, schW.x, schW.y + 0.09, schW.z), rang: 2, hell: [schMesh],
            blick: blickAuf(schW, 0.72, -14, 58) },
          { id: 'kerne', titel: 'mz_kerne', satz: 'mz_kerne_s', mehr: 'mz_kerne_m', ort: ab_('kerne', kernW.t, kernW.x, kernW.y + 0.04, kernW.z), rang: 2, hell: [kernMesh],
            blick: blickAuf(kernW, 1.0, 6, 62) },
          { id: 'anlage', titel: 'mz_anlage', satz: 'mz_anlage_s', mehr: 'mz_anlage_m', ort: function (v) { return Zs.tau > 0.78 || Zs.teil === 'anlage' ? v.set(kX, 0.14 + 0.76 * (knopf.visible ? knopf.scale.y : 0), kZ) : v.set(0, -60, 0); }, rang: 1, hell: [knopf],
            blick: { auf: [kX, 0.38, kZ], abstand: 2.3, winkel: 12, hoehe: 28 } },
          { id: 'nahrung', titel: 'mz_nahrung', satz: 'mz_nahrung_s', mehr: 'mz_nahrung_m', ort: V(-1.5, 0.26, -1.0), rang: 2, hell: [holz],
            blick: { auf: [-1.15, 0.05, -0.7], abstand: 2.1, winkel: 14, hoehe: 48 } },
          { id: 'wurzel', titel: 'mz_wurzel', satz: 'mz_wurzel_s', mehr: 'mz_wurzel_m', ort: V(1.3, 0.26, 2.13), rang: 1, tiefer: 'mykorrhiza', hell: [mantel, mantelFaden],
            blick: { auf: [1.52, 0.1, 2.28], abstand: 1.7, winkel: 10, hoehe: 46 } }
        ],
        regler: [
          { id: 'zeit', titel: 'mz_r_zeit', art: 'schieber', min: 0, max: 100, schritt: 1, start: 64, wechsel: function () { if (!Zs.erst) Zs.hand = true; ziel(); } }
        ],
        bild: function (dt, t) {
          if (Zs.erst) { Zs.erst = false; ziel(); Zs.tau = w.ruhig ? Zs.ziel : Math.max(0, Zs.ziel - 0.3); setze_(Zs.tau); }
          if (Zs.tau !== Zs.ziel) {
            /* beim Oeffnen laeuft die Zeitraffer gemaechlich ab, danach folgt sie der Hand rasch */
            var s = dt * (w.ruhig ? 100 : (Zs.hand ? 0.15 + 0.7 * Math.abs(Zs.ziel - Zs.tau) : 0.085));
            Zs.tau = Zs.ziel > Zs.tau ? Math.min(Zs.ziel, Zs.tau + s) : Math.max(Zs.ziel, Zs.tau - s);
          }
          if (Zs.tau !== Zs.gesetzt) setze_(Zs.tau);
          /* die Spitzen und die junge Anlage atmen leise */
          spMat.emissiveIntensity = 0.42 + 0.14 * Math.sin(t * 2.6);
          for (var n8 = 0; n8 < stroeme.length; n8++) stroeme[n8].takt(dt);
        },
        zeigen: function (id) { Zs.teil = id; if (id) Zs.hand = true; Zs.gesetzt = -1; ziel(); },
        /* Die Zellkerne treten zurueck, solange man einem Stoff folgt: Orange saehe sonst aus wie Zucker */
        folge: function (stoff) { H.folge(stroeme, stoff); kernMesh.material.color.set(stoff ? '#38332b' : '#ffffff'); kernMesh.material.emissiveIntensity = stoff ? 0.06 : 0.7; }
      };
    }
  });

  /* ================================================================ Texte (de · fr · it · en · es) */
  A.texte({
    mz_titel: { de: 'Das Myzel', fr: 'Le mycélium', it: 'Il micelio', en: 'The mycelium', es: 'El micelio' },
    mz_satz: { de: 'Von der Spore zum Geflecht.', fr: 'De la spore au mycélium.', it: 'Dalla spora al micelio.', en: 'From spore to mycelium.', es: 'De la espora al micelio.' },
    mz_mehr: {
      de: 'Das Myzel ist der eigentliche Pilz: ein Geflecht feiner Fäden im Boden und im Holz. Die Fäden sind hier stark verdickt und die Zeit ist gerafft.',
      fr: 'Le mycélium est le champignon lui-même : un réseau de filaments fins dans le sol et le bois. Les filaments sont ici très épaissis et le temps est accéléré.',
      it: 'Il micelio è il fungo vero e proprio: una rete di filamenti sottili nel suolo e nel legno. Qui i filamenti sono molto ingrossati e il tempo è accelerato.',
      en: 'The mycelium is the actual fungus: a web of fine threads in soil and wood. Here the threads are much thicker than in life and time is sped up.',
      es: 'El micelio es el hongo en sí: una red de filamentos finos en el suelo y la madera. Aquí los filamentos están muy engrosados y el tiempo acelerado.'
    },
    mz_spore: { de: 'Spore', fr: 'Spore', it: 'Spora', en: 'Spore', es: 'Espora' },
    mz_spore_s: {
      de: 'Eine winzige Zelle, die ein Pilz in grosser Zahl abgibt. Findet sie Feuchtigkeit und Nahrung, keimt sie.',
      fr: 'Une minuscule cellule qu’un champignon libère en grand nombre. Si elle trouve de l’humidité et de la nourriture, elle germe.',
      it: 'Una minuscola cellula che un fungo rilascia in gran numero. Se trova umidità e nutrimento, germina.',
      en: 'A tiny cell that a fungus releases in large numbers. If it finds moisture and food, it germinates.',
      es: 'Una célula diminuta que un hongo libera en gran número. Si encuentra humedad y alimento, germina.'
    },
    mz_spore_m: {
      de: 'In Wirklichkeit sind Sporen wenige Tausendstelmillimeter gross.',
      fr: 'En réalité, les spores mesurent quelques millièmes de millimètre.',
      it: 'In realtà le spore misurano pochi millesimi di millimetro.',
      en: 'In reality spores are a few thousandths of a millimetre across.',
      es: 'En realidad las esporas miden unas milésimas de milímetro.'
    },
    mz_keim: { de: 'Keimschlauch', fr: 'Tube germinatif', it: 'Tubo germinativo', en: 'Germ tube', es: 'Tubo germinativo' },
    mz_keim_s: {
      de: 'Aus der Spore wächst ein erster Schlauch. Er wird zum ersten Faden des Myzels.',
      fr: 'Un premier tube sort de la spore. Il devient le premier filament du mycélium.',
      it: 'Dalla spora cresce un primo tubo. Diventa il primo filamento del micelio.',
      en: 'A first tube grows out of the spore. It becomes the first thread of the mycelium.',
      es: 'De la espora sale un primer tubo. Se convierte en el primer filamento del micelio.'
    },
    mz_spitze: { de: 'Hyphenspitze', fr: 'Pointe de l’hyphe', it: 'Apice dell’ifa', en: 'Hyphal tip', es: 'Punta de la hifa' },
    mz_spitze_s: {
      de: 'Ein Pilzfaden (Hyphe) wächst an seiner Spitze. Dort wird die Zellwand neu gebaut und gedehnt.',
      fr: 'Un filament (hyphe) grandit par sa pointe. C’est là que la paroi se construit et s’étire.',
      it: 'Un filamento (ifa) cresce all’apice. È lì che la parete si costruisce e si distende.',
      en: 'A fungal thread (hypha) grows at its tip. That is where the cell wall is built and stretched.',
      es: 'Un filamento (hifa) crece por la punta. Allí se construye y se estira la pared.'
    },
    mz_spitze_m: {
      de: 'Kleine Bläschen liefern Baumaterial an die Spitze; der farbige Punkt zeigt ihre Ansammlung. So schiebt sich der Faden durch Laub und Holz zu neuer Nahrung.',
      fr: 'De petites vésicules apportent des matériaux à la pointe ; le point coloré montre leur amas. Le filament avance ainsi dans les feuilles et le bois vers de nouvelles sources de nourriture.',
      it: 'Piccole vescicole portano materiale all’apice; il punto colorato mostra il loro accumulo. Così il filamento avanza tra foglie e legno verso nuovo nutrimento.',
      en: 'Small vesicles bring building material to the tip; the coloured dot shows where they gather. This lets the thread push through leaves and wood to new food.',
      es: 'Pequeñas vesículas llevan material a la punta; el punto de color muestra su acumulación. Así el filamento avanza entre hojas y madera hacia alimento nuevo.'
    },
    mz_wand: { de: 'Querwand (Septum)', fr: 'Cloison (septum)', it: 'Setto', en: 'Cross-wall (septum)', es: 'Tabique (septo)' },
    mz_wand_s: {
      de: 'Querwände teilen den Faden in Zellen. Durch eine Öffnung in der Mitte bleiben sie verbunden.',
      fr: 'Des cloisons divisent le filament en cellules. Un pore au centre les garde reliées.',
      it: 'I setti dividono il filamento in cellule. Un poro al centro le tiene collegate.',
      en: 'Cross-walls divide the thread into cells. A pore in the middle keeps them connected.',
      es: 'Los tabiques dividen el filamento en células. Un poro central las mantiene unidas.'
    },
    mz_wand_m: {
      de: 'Nicht alle Pilze haben Querwände. Bei Ständerpilzen, zu denen viele Hutpilze gehören, sind sie typisch.',
      fr: 'Tous les champignons n’ont pas de cloisons. Elles sont typiques des basidiomycètes, dont font partie beaucoup de champignons à chapeau.',
      it: 'Non tutti i funghi hanno setti. Sono tipici dei basidiomiceti, di cui fanno parte molti funghi a cappello.',
      en: 'Not all fungi have cross-walls. They are typical of basidiomycetes, which include many cap mushrooms.',
      es: 'No todos los hongos tienen tabiques. Son típicos de los basidiomicetos, que incluyen muchas setas con sombrero.'
    },
    mz_zweig: { de: 'Verzweigung', fr: 'Ramification', it: 'Ramificazione', en: 'Branching', es: 'Ramificación' },
    mz_zweig_s: {
      de: 'Hinter der Spitze entstehen Seitenäste. So bedeckt das Myzel rasch eine grosse Fläche.',
      fr: 'Des branches naissent derrière la pointe. Le mycélium couvre ainsi vite une grande surface.',
      it: 'Dietro l’apice nascono rami laterali. Così il micelio copre presto una grande superficie.',
      en: 'Side branches form behind the tip. This is how the mycelium quickly covers a large area.',
      es: 'Detrás de la punta nacen ramas laterales. Así el micelio cubre pronto una gran superficie.'
    },
    mz_fusion: { de: 'Verschmelzung', fr: 'Fusion', it: 'Fusione', en: 'Fusion', es: 'Fusión' },
    mz_fusion_s: {
      de: 'Treffen sich Fäden von zwei verträglichen Myzelien, verschmelzen sie zu einer gemeinsamen Zelle.',
      fr: 'Quand des filaments de deux mycéliums compatibles se rencontrent, ils fusionnent en une cellule commune.',
      it: 'Quando filamenti di due miceli compatibili si incontrano, si fondono in una cellula comune.',
      en: 'When threads of two compatible mycelia meet, they fuse into one shared cell.',
      es: 'Cuando se encuentran filamentos de dos micelios compatibles, se funden en una célula común.'
    },
    mz_fusion_m: {
      de: 'Die Zellkerne wandern mit, verschmelzen aber noch nicht.',
      fr: 'Les noyaux passent aussi, mais ne fusionnent pas encore.',
      it: 'I nuclei si spostano anch’essi, ma non si fondono ancora.',
      en: 'The nuclei move along, but do not fuse yet.',
      es: 'Los núcleos se desplazan, pero todavía no se fusionan.'
    },
    mz_schnalle: { de: 'Schnalle', fr: 'Boucle', it: 'Unione a fibbia', en: 'Clamp connection', es: 'Fíbula' },
    mz_schnalle_s: {
      de: 'Ein kleiner Henkel neben der Querwand. Er hilft, dass jede neue Zelle beide Kerne bekommt.',
      fr: 'Une petite anse à côté de la cloison. Elle aide chaque nouvelle cellule à recevoir les deux noyaux.',
      it: 'Un piccolo gancio accanto al setto. Aiuta ogni nuova cellula a ricevere entrambi i nuclei.',
      en: 'A small loop beside the cross-wall. It helps each new cell receive both nuclei.',
      es: 'Una pequeña asa junto al tabique. Ayuda a que cada nueva célula reciba los dos núcleos.'
    },
    mz_schnalle_m: {
      de: 'Schnallen kommen bei vielen Ständerpilzen vor, aber nicht bei allen.',
      fr: 'On trouve des boucles chez beaucoup de basidiomycètes, mais pas chez tous.',
      it: 'Le unioni a fibbia si trovano in molti basidiomiceti, ma non in tutti.',
      en: 'Clamp connections occur in many basidiomycetes, but not in all.',
      es: 'Las fíbulas aparecen en muchos basidiomicetos, pero no en todos.'
    },
    mz_kerne: { de: 'Zellkerne', fr: 'Noyaux', it: 'Nuclei', en: 'Nuclei', es: 'Núcleos' },
    mz_kerne_s: {
      de: 'Zuerst hat jede Zelle einen Kern. Nach der Verschmelzung sind es zwei, je einer von jeder Spore.',
      fr: 'Au début chaque cellule a un noyau. Après la fusion elle en a deux, un de chaque spore.',
      it: 'All’inizio ogni cellula ha un nucleo. Dopo la fusione ne ha due, uno da ciascuna spora.',
      en: 'At first each cell has one nucleus. After fusion it has two, one from each spore.',
      es: 'Al principio cada célula tiene un núcleo. Tras la fusión hay dos, uno de cada espora.'
    },
    mz_kerne_m: {
      de: 'Die Farben zeigen hier, aus welcher Spore ein Kern stammt.',
      fr: 'Ici les couleurs indiquent de quelle spore vient un noyau.',
      it: 'Qui i colori indicano da quale spora viene un nucleo.',
      en: 'The colours show which spore a nucleus comes from.',
      es: 'Aquí los colores indican de qué espora procede cada núcleo.'
    },
    mz_anlage: { de: 'Fruchtkörper-Anlage', fr: 'Ébauche du sporophore', it: 'Abbozzo del corpo fruttifero', en: 'Fruit body primordium', es: 'Primordio de la seta' },
    mz_anlage_s: {
      de: 'Aus dem gemeinsamen Myzel verflechten sich viele Fäden zu einem Knoten. Daraus wird ein Fruchtkörper.',
      fr: 'Dans le mycélium commun, de nombreux filaments se tressent en un nœud. Il deviendra un sporophore.',
      it: 'Nel micelio comune molti filamenti si intrecciano in un nodo. Ne nasce un corpo fruttifero.',
      en: 'In the shared mycelium many threads weave into a knot. It becomes a fruit body.',
      es: 'En el micelio común muchos filamentos se trenzan en un nudo. De él sale el cuerpo fructífero.'
    },
    mz_anlage_m: {
      de: 'Dafür braucht es passende Bedingungen, etwa genug Feuchtigkeit und die richtige Temperatur.',
      fr: 'Il faut pour cela des conditions adaptées, comme assez d’humidité et la bonne température.',
      it: 'Servono condizioni adatte, come umidità sufficiente e la giusta temperatura.',
      en: 'This needs suitable conditions, such as enough moisture and the right temperature.',
      es: 'Requiere condiciones adecuadas, como suficiente humedad y la temperatura apropiada.'
    },
    mz_nahrung: { de: 'Nahrung: Holz und Laub', fr: 'Nourriture : bois, feuilles', it: 'Cibo: legno e foglie', en: 'Food: wood and leaves', es: 'Alimento: madera y hojas' },
    mz_nahrung_s: {
      de: 'Der Pilz scheidet Stoffe (Enzyme) aus, die Holz und Laub ausserhalb seines Körpers zerlegen. Die Bruchstücke nimmt er auf.',
      fr: 'Le champignon libère des enzymes qui décomposent bois et feuilles à l’extérieur de son corps. Il absorbe ensuite les fragments.',
      it: 'Il fungo rilascia enzimi che scompongono legno e foglie fuori dal suo corpo. Poi assorbe i frammenti.',
      en: 'The fungus releases enzymes that break down wood and leaves outside its body. Then it takes up the pieces.',
      es: 'El hongo libera enzimas que descomponen madera y hojas fuera de su cuerpo. Luego absorbe los fragmentos.'
    },
    mz_nahrung_m: {
      de: 'So machen Pilze aus totem Holz und Laub wieder Stoffe, die andere Lebewesen nutzen können.',
      fr: 'Les champignons rendent ainsi les matières du bois mort et des feuilles de nouveau utilisables par d’autres êtres vivants.',
      it: 'Così i funghi rendono di nuovo utilizzabili per altri esseri viventi le sostanze di legno morto e foglie.',
      en: 'In this way fungi turn dead wood and leaves back into substances other living things can use.',
      es: 'Así los hongos devuelven a otros seres vivos las sustancias de la madera muerta y las hojas.'
    },
    mz_wurzel: { de: 'Feine Baumwurzel', fr: 'Fine racine d’arbre', it: 'Radice sottile di albero', en: 'Fine tree root', es: 'Raíz fina de árbol' },
    mz_wurzel_s: {
      de: 'Viele Pilze des Waldes leben mit Bäumen zusammen: Ihre Fäden umhüllen die feinen Wurzelenden und tauschen mit ihnen.',
      fr: 'Beaucoup de champignons de la forêt vivent avec des arbres : leurs filaments enveloppent le bout des fines racines et font des échanges avec elles.',
      it: 'Molti funghi del bosco vivono insieme agli alberi: i loro filamenti avvolgono le punte delle radici sottili e fanno scambi con esse.',
      en: 'Many forest fungi live together with trees: their threads wrap the tips of the fine roots and trade with them.',
      es: 'Muchos hongos del bosque viven junto con los árboles: sus filamentos envuelven las puntas de las raíces finas y hacen intercambios con ellas.'
    },
    mz_wurzel_m: {
      de: 'Der Pilz liefert Wasser und Mineralstoffe, der Baum gibt Zucker. Geh hinein und sieh dir den Tausch an.',
      fr: 'Le champignon fournit de l’eau et des minéraux, l’arbre donne du sucre. Entre et observe l’échange.',
      it: 'Il fungo fornisce acqua e minerali, l’albero dà zucchero. Entra e osserva lo scambio.',
      en: 'The fungus supplies water and minerals, the tree gives sugar. Go in and watch the exchange.',
      es: 'El hongo aporta agua y minerales, el árbol da azúcar. Entra y observa el intercambio.'
    },
    mz_r_zeit: { de: 'Zeit', fr: 'Temps', it: 'Tempo', en: 'Time', es: 'Tiempo' },
    mz_q1: {
      de: 'Wachstum, Septen, Zweikern-Myzel und Fruchtkörper nach Webster und Weber, Introduction to Fungi (3. Auflage), und dem Strasburger.',
      fr: 'Croissance, cloisons, mycélium à deux noyaux et sporophores d’après Webster et Weber, Introduction to Fungi (3e édition), et Strasburger.',
      it: 'Crescita, setti, micelio binucleato e corpi fruttiferi secondo Webster e Weber, Introduction to Fungi (3ª edizione), e Strasburger.',
      en: 'Growth, septa, two-nucleus mycelium and fruit bodies following Webster and Weber, Introduction to Fungi (3rd edition), and Strasburger.',
      es: 'Crecimiento, septos, micelio binucleado y cuerpos fructíferos según Webster y Weber, Introduction to Fungi (3.ª edición), y Strasburger.'
    },
    mz_q3: {
      de: 'Pilze an Baumwurzeln nach Smith und Read, Mycorrhizal Symbiosis (3. Auflage).',
      fr: 'Champignons des racines d’arbres d’après Smith et Read, Mycorrhizal Symbiosis (3e édition).',
      it: 'Funghi delle radici degli alberi secondo Smith e Read, Mycorrhizal Symbiosis (3ª edizione).',
      en: 'Fungi on tree roots following Smith and Read, Mycorrhizal Symbiosis (3rd edition).',
      es: 'Hongos de las raíces de los árboles según Smith y Read, Mycorrhizal Symbiosis (3.ª edición).'
    },
    mz_q2: {
      de: 'Das Modell ist vereinfacht: Grössen, Zeit, Zahl der Fäden und die Farben der Kerne sind zur Verdeutlichung gewählt.',
      fr: 'Le modèle est simplifié : tailles, temps, nombre de filaments et couleurs des noyaux sont choisis pour la clarté.',
      it: 'Il modello è semplificato: dimensioni, tempi, numero di filamenti e colori dei nuclei sono scelti per chiarezza.',
      en: 'The model is simplified: sizes, time, number of threads and colours of the nuclei are chosen for clarity.',
      es: 'El modelo está simplificado: tamaños, tiempo, número de filamentos y colores de los núcleos se han elegido para mayor claridad.'
    }
  });
})();
