/* GreenScan · Atelier · Szene „Die Pflanzenzelle" (zelle)
 *
 * Eine Palisadenzelle aus dem Blatt, rund 20 µm breit und 37 µm hoch, vorn aufgeschnitten: Zellwand, Zellmembran,
 * das wandstaendige Zellplasma, der grosse Zellsaftraum, der Zellkern mit Kernkoerperchen, Chloroplasten, Mitochondrien,
 * dezent ER und Golgi-Apparat, Plasmodesmen zur Nachbarzelle. Links liegt ein Zwischenzellraum (Luft), rechts eine
 * Nachbarzelle.
 *
 * Aufbau wie in s-blatt-innen.js: Masse zuerst, Abschnitte, Bewegung nur in bild(), Ziele in EINER Funktion (lage).
 *
 * Fachlich (Lehrbuch): Chloroplasten wandern mit dem Licht. Bei schwachem Licht sammeln sie sich an den Waenden quer
 * zum Licht und zeigen ihm die breite Seite; bei sehr starkem Licht weichen sie an die Seitenwaende aus und zeigen dem
 * Licht die Kante. Das Zellplasma stroemt und traegt Mitochondrien und Koernchen mit. CO₂ kommt aus dem
 * Zwischenzellraum, Sauerstoff geht dorthin zurueck; Mitochondrien verbrauchen Sauerstoff (Atmung). Zucker wandert
 * ueber Plasmodesmen weiter.
 *
 * Vereinfacht (steht in `ze_mehr`): Wand und Plasmaschicht sind dicker gezeichnet, es sind weniger Chloroplasten und
 * Mitochondrien als in Wirklichkeit, ER und Golgi-Apparat sind angedeutet; die Wanderung der Chloroplasten dauert in
 * Wirklichkeit viele Minuten.
 */
(function () {
  'use strict';
  var A = window.GSAtelier;
  if (!A) return;

  A.szene({
    id: 'zelle', reihe: 'pflanze', breite: 4e-5, eltern: 'blatt-innen', flaechen: ['gewebe'],
    titel: 'ze_titel', satz: 'ze_satz', mehr: 'ze_mehr', quellen: ['ze_q1', 'ze_q2', 'ze_q3'],

    baue: function (w) {
      var T = w.THREE, H = w.H, q = w.q, i, j, k;
      var g = w.gruppe;

      /* ---------- 1 · Masse (1 Einheit ≈ 7,7 µm) ---------- */
      var M = {
        a: 1.3, b: 2.35, c: 1.3, n: 3.6,                         // Halbachsen und Rundung der Zelle (Superellipsoid)
        schnitt: 0.22,                                           // alles vor z = schnitt ist weggenommen
        wand: 0.09, haut: 0.108, plasma: 0.25, strom: 0.385, saft: 0.45,   // Tiefen unter der Aussenflaeche
        cr: 0.275, cd: 0.1,                                      // Chloroplast: Halbmesser und halbe Dicke
        nachbar: 2.64, luft: -3.5,                               // Mitte der Nachbarzelle rechts · der Zelle hinter dem Luftraum links
        kern: { x: 0.56, y: -1.12, r: 0.42 }
      };
      var N_CHL = [20, 24, 26][q.stufe];
      function V(x, y, z) { return new T.Vector3(x, y, z); }
      function pot(v, e) { return Math.pow(Math.abs(v), e); }
      /** Punkt auf der Flaeche in Richtung d, `tief` unter der Aussenflaeche. */
      function flaeche(dx, dy, dz, tief, ziel) {
        var t = Math.pow(pot(dx / (M.a - tief), M.n) + pot(dy / (M.b - tief), M.n) + pot(dz / (M.c - tief), M.n), -1 / M.n);
        return ziel.set(dx * t, dy * t, dz * t);
      }
      /** Normale nach aussen an einem Punkt der Flaeche. */
      function normale(p, tief, ziel) {
        var e = M.n - 1, A1 = M.a - tief, B1 = M.b - tief, C1 = M.c - tief;
        return ziel.set((p.x < 0 ? -1 : 1) * pot(p.x / A1, e) / A1, (p.y < 0 ? -1 : 1) * pot(p.y / B1, e) / B1, (p.z < 0 ? -1 : 1) * pot(p.z / C1, e) / C1).normalize();
      }
      /** Punkt auf dem Umriss in der Ebene z (Winkel phi), `tief` unter der Aussenflaeche. */
      function umriss(phi, tief, z, ziel) {
        var A1 = M.a - tief, B1 = M.b - tief, C1 = M.c - tief, rest = 1 - pot(z / C1, M.n), cx = Math.cos(phi), sy = Math.sin(phi);
        var t = Math.pow(Math.max(rest, 0.0001) / (pot(cx / A1, M.n) + pot(sy / B1, M.n)), 1 / M.n);
        return ziel.set(cx * t, sy * t, z);
      }

      /* ---------- 2 · Schalen und Schnittflaechen ---------- */
      /** Schale `tief` unter der Aussenflaeche, vorn an der Schnittebene sauber abgeschnitten. */
      function schale(tief, segB, segH) {
        var geo = new T.SphereGeometry(1, segB, segH), p = geo.attributes.position, nn = geo.attributes.normal, idx = geo.index.array, weg = new Uint8Array(p.count), neu = [], v = new T.Vector3(), m, n;
        for (n = 0; n < p.count; n++) {
          flaeche(p.getX(n), p.getY(n), p.getZ(n), tief, v); weg[n] = v.z > M.schnitt ? 1 : 0;
          if (weg[n]) umriss(Math.atan2(v.y, v.x), tief, M.schnitt, v);
          p.setXYZ(n, v.x, v.y, v.z); m = normale(v, tief, new T.Vector3()); nn.setXYZ(n, m.x, m.y, m.z);
        }
        for (n = 0; n < idx.length; n += 3) if (!(weg[idx[n]] && weg[idx[n + 1]] && weg[idx[n + 2]])) neu.push(idx[n], idx[n + 1], idx[n + 2]);
        geo.setIndex(neu);
        return geo;
      }
      /** Band in der Schnittebene zwischen zwei Tiefen (innen null = volle Flaeche), ein Haar vor der Ebene. */
      function band(aussen, innen, hub) {
        var N = q.seg(120), pos = [], nor = [], idx = [], va = new T.Vector3(), vi = new T.Vector3(), n, phi, z = M.schnitt + (hub || 0);
        for (n = 0; n <= N; n++) {
          phi = n / N * Math.PI * 2; umriss(phi, aussen, M.schnitt, va);
          if (innen === null) vi.set(0, 0, 0); else umriss(phi, innen, M.schnitt, vi);
          pos.push(va.x, va.y, z, vi.x, vi.y, z); nor.push(0, 0, 1, 0, 0, 1);
          if (n < N) idx.push(n * 2, n * 2 + 2, n * 2 + 1, n * 2 + 1, n * 2 + 2, n * 2 + 3);
        }
        var geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); geo.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); geo.setIndex(idx);
        return geo;
      }
      var sb = q.seg(64), sh = q.seg(48);
      /* Zellwand: aussen rau und faserig, an der Schnittflaeche hell */
      var matWand = H.haut({ art: 'gewebe', mass: [5, 8], farbe: '#8fae5c', rau: 0.85, relief: 0.012, glanz: 0.15 });
      var gWand = schale(0, sb, sh), wand = new T.Mesh(gWand, matWand); g.add(wand);
      var matWandS = H.haut({ art: 'gewebe', mass: [14, 14], farbe: '#93ac5a', rau: 0.9, relief: 0.004 });
      var gWandS = band(0, M.wand, 0), wandS = new T.Mesh(gWandS, matWandS); g.add(wandS);
      /* Zellmembran: eine duenne dunkle Linie gleich unter der Wand */
      var matHaut = H.haut({ art: null, farbe: '#b8742c', rau: 0.5, leuchten: '#7a4612', leuchtkraft: 0.3 });
      var hautS = new T.Mesh(band(M.wand, M.haut + 0.012, 0.002), matHaut); g.add(hautS);
      /* Zellplasma: die Auskleidung innen und ihr Band an der Schnittflaeche */
      var matPlasma = H.haut({ art: null, farbe: '#5c7c36', rau: 0.9, doppelt: true, glanz: 0.1, leuchten: '#22380f', leuchtkraft: 0.2 });
      var gFutter = schale(M.haut, sb, sh), futter = new T.Mesh(gFutter, matPlasma); g.add(futter);
      var matPlasmaS = H.haut({ art: null, farbe: '#f0ec9a', rau: 0.9, durchsicht: 0.78, leuchten: '#8a9440', leuchtkraft: 0.25 });
      var plasmaS = new T.Mesh(band(M.haut + 0.012, M.saft, 0), matPlasmaS); plasmaS.renderOrder = 5; g.add(plasmaS);
      /* Zellsaftraum: klar wie Wasser; seine Haut (Tonoplast) als feine Linie */
      var matSaft = H.glas({ farbe: '#9cc8ea', durchsicht: 0.965, rand: 0.5, rau: 0.1, glanz: 0.9 });
      var saft = new T.Mesh(schale(M.saft, q.seg(48), q.seg(36)), matSaft); saft.renderOrder = 3; g.add(saft);
      var matSaftS = H.glas({ farbe: '#5aa8f0', durchsicht: 0.92, rand: 0.0, rau: 0.1, glanz: 1.0, doppelt: true });
      var saftS = new T.Mesh(band(M.saft + 0.014, null, 0.001), matSaftS); saftS.renderOrder = 4; g.add(saftS);
      var matTono = H.haut({ art: null, farbe: '#5a9ac4', rau: 0.5 });
      var tonoS = new T.Mesh(band(M.saft, M.saft + 0.014, 0.003), matTono); g.add(tonoS);

      /* Nachbarzellen: rechts anliegend, links hinter dem Luftraum — gedaempft, damit die Mitte fuehrt */
      var matWandN = H.haut({ art: 'gewebe', mass: [5, 8], farbe: '#5c7440', rau: 0.9, relief: 0.01, glanz: 0.1 });
      var matWandSN = H.haut({ art: null, farbe: '#566a3a', rau: 0.9 }), matPlasmaSN = H.haut({ art: null, farbe: '#4a6030', rau: 0.9 }), matSaftSN = H.haut({ art: null, farbe: '#2f5266', rau: 0.6 });
      var gPlasmaSN = band(M.wand, M.saft, 0), gSaftSN = band(M.saft, null, 0), nachbarn = [];
      [M.nachbar, M.luft].forEach(function (nx) {
        var gr = new T.Group(); gr.position.x = nx;
        gr.add(new T.Mesh(gWand, matWandN)); gr.add(new T.Mesh(gWandS, matWandSN)); gr.add(new T.Mesh(gPlasmaSN, matPlasmaSN)); gr.add(new T.Mesh(gSaftSN, matSaftSN));
        g.add(gr); nachbarn.push(gr);
      });

      /* ---------- 3 · Chloroplasten: drei Anordnungen, eine je Lichtstaerke ---------- */
      var cz = H.zufall(17), pv = new T.Vector3(), nv = new T.Vector3();
      /** Sucht N Plaetze an der Wand, die `passt` erfuellen und einander nicht beruehren. */
      function plaetze(passt, samen) {
        var z = H.zufall(samen), liste = [], abstand = M.cr * 2.12, versuche = 0, dx, dy, dz, l, n, frei;
        while (liste.length < N_CHL && versuche < 90000) {
          versuche++; if (versuche % 4000 === 0) abstand *= 0.95;
          dx = z() * 2 - 1; dy = z() * 2 - 1; dz = z() * 2 - 1; l = Math.sqrt(dx * dx + dy * dy + dz * dz); if (l > 1 || l < 0.1) continue;
          flaeche(dx / l, dy / l, dz / l, M.plasma, pv); if (pv.z > M.schnitt - M.cr - 0.03) continue;
          normale(pv, M.plasma, nv); if (!passt(pv, nv)) continue;
          for (frei = true, n = 0; n < liste.length; n++) if (liste[n].distanceTo(pv) < abstand) { frei = false; break; }
          if (frei) liste.push(pv.clone());
        }
        for (n = 0; liste.length < N_CHL; n++) liste.push(liste[n].clone());                 // Notnagel, damit jede Anordnung gleich viele Plaetze hat
        liste.sort(function (p, r) { return p.y - r.y; });
        return liste;
      }
      var ORT = [
        plaetze(function (p, n) { return Math.abs(n.y) > 0.5; }, 3),                                   // schwach: oben und unten, quer zum Licht
        plaetze(function () { return true; }, 5),                                                      // mittel: ringsum
        plaetze(function (p, n) { return Math.abs(n.y) < 0.2 && Math.abs(p.y) < M.b - 0.75; }, 7)       // stark: an den Seitenwaenden, Kante zum Licht
      ];
      /* Der Chloroplast, an dem man den Stoffwechsel sieht: links an der Wand, nahe am Schnitt (bei schwachem Licht oben links) */
      var HELD = 0;
      (function () {
        var ziel = [V(-0.75, M.b - M.plasma, -0.2), V(-M.a + M.plasma, 0.55, -0.2), V(-M.a + M.plasma, 0.75, -0.2)], best, d, n, m, t;
        for (m = 0; m < 3; m++) {
          for (best = 0, d = 1e9, n = 0; n < ORT[m].length; n++) if (ORT[m][n].distanceTo(ziel[m]) < d) { d = ORT[m][n].distanceTo(ziel[m]); best = n; }
          t = ORT[m][0]; ORT[m][0] = ORT[m][best]; ORT[m][best] = t;          // der Held steht in jeder Anordnung an Stelle 0
        }
      })();
      var linse = new T.SphereGeometry(1, q.seg(18), q.seg(10)); linse.scale(M.cr, M.cd, M.cr); H.verforme(linse, 0.012, 5, 4);
      H.faerbe(linse, function (x, y, z, f) { var s = 0.66 + 0.5 * H.wolke(x * 16, y * 16, z * 16, 2) + (y < 0 ? -0.08 : 0.06); f.setRGB(s * 0.8, s, s * 0.62); });   // die Koernung deutet die Grana an
      var matChl = H.haut({ art: null, farbe: '#2c9a18', rau: 0.5, ecken: true, glanz: 0.4, leuchten: '#146a08', leuchtkraft: 0.3 });
      var chl = new T.InstancedMesh(linse, matChl, N_CHL); chl.instanceMatrix.setUsage(T.DynamicDrawUsage); chl.frustumCulled = false; g.add(chl);
      var dummy = new T.Object3D(), fc = new T.Color(), HOCH = V(0, 1, 0), chlPhase = [];
      for (i = 0; i < N_CHL; i++) { var ct = 0.86 + cz() * 0.28; fc.setRGB(ct, ct, ct * 0.96); chl.setColorAt(i, fc); chlPhase.push(cz() * 6.28); }
      /* Chloroplasten der Nachbarzellen sieht man nicht: Ihre Schnittflaeche ist geschlossen gezeichnet. */
      var heldOrt = V(0, 0, 0);

      /* ---------- 4 · Zellkern mit Kernkoerperchen ---------- */
      var K = M.kern, kz = M.schnitt - 0.04;
      var kernGeo = new T.SphereGeometry(K.r, q.seg(32), q.seg(22)); kernGeo.rotateX(Math.PI / 2);
      (function () {                                           // vorn abgeschnitten: Was vor der Ebene laege, rueckt auf den Schnittrand
        var p = kernGeo.attributes.position, n, x, y, l, rr = Math.sqrt(K.r * K.r - 0.0016);
        for (n = 0; n < p.count; n++) if (p.getZ(n) > 0.04) { x = p.getX(n); y = p.getY(n); l = Math.sqrt(x * x + y * y); if (l < 0.0001) { x = 0; y = 0; } else { x = x / l * rr; y = y / l * rr; } p.setXYZ(n, x, y, 0.04); }
        kernGeo.computeVertexNormals();
      })();
      var matKern = H.haut({ art: 'gewebe', mass: [6, 4], farbe: '#8f78c4', rau: 0.6, relief: 0.01, glanz: 0.4 });
      var kern = new T.Mesh(kernGeo, matKern); kern.position.set(K.x, K.y, kz); g.add(kern);
      var kernS = new T.Mesh(new T.CircleGeometry(Math.sqrt(K.r * K.r - 0.0016) - 0.028, q.seg(40)), H.haut({ art: 'gewebe', mass: [9, 9], farbe: '#b8a6e0', rau: 0.9, relief: 0.004 }));
      kernS.position.set(K.x, K.y, kz + 0.043); g.add(kernS);                                           // die Schnittflaeche: das Erbgut als lockeres Geflecht
      var matKoerper = H.haut({ art: null, farbe: '#5a3e9a', rau: 0.5, leuchten: '#3a2278', leuchtkraft: 0.4 });
      var koerperGeo = new T.SphereGeometry(0.14, q.seg(18), q.seg(12)); H.verforme(koerperGeo, 0.012, 7, 2);
      var koerper = new T.Mesh(koerperGeo, matKoerper); koerper.position.set(K.x - 0.06, K.y + 0.05, kz + 0.05); g.add(koerper);

      /* ---------- 5 · Mitochondrien, ER, Golgi-Apparat, Plasmodesmen ---------- */
      var mitoGeo = H.kapsel(0.05, 0.24, q.seg(8), q.seg(4)); H.verforme(mitoGeo, 0.008, 9, 6);
      var matMito = H.haut({ art: null, farbe: '#d85a28', rau: 0.5, leuchten: '#8a2a0a', leuchtkraft: 0.35 });
      var N_MITO = [8, 11, 14][q.stufe], mito = new T.InstancedMesh(mitoGeo, matMito, N_MITO + 2), mz = H.zufall(31), mitoBahn = [];
      mito.instanceMatrix.setUsage(T.DynamicDrawUsage); mito.frustumCulled = false; g.add(mito);
      for (i = 0; i < N_MITO; i++) mitoBahn.push({ phi: mz() * 6.28, z: -M.c + 0.55 + mz() * (M.c + M.schnitt - 0.75), tempo: 0.8 + mz() * 0.4, dreh: mz() * 3.1 });
      /* zwei Mitochondrien liegen fest an der Schnittflaeche: An ihnen sieht man die Atmung */
      var mitoFest = [umriss(Math.PI * 1.13, M.plasma + 0.06, M.schnitt, V(0, 0, 0)).setZ(M.schnitt + 0.03), umriss(Math.PI * 0.3, M.plasma + 0.06, M.schnitt, V(0, 0, 0)).setZ(M.schnitt + 0.03)];
      /* Koernchen im Plasma: Sie zeigen die Stroemung */
      var N_KORN = [50, 90, 140][q.stufe], kornGeo = new T.IcosahedronGeometry(0.017, q.stufe === 2 ? 1 : 0), korn = new T.InstancedMesh(kornGeo, H.haut({ art: null, farbe: '#f4efc4', rau: 0.6, leuchten: '#a89a50', leuchtkraft: 0.5 }), N_KORN), kornBahn = [];
      korn.instanceMatrix.setUsage(T.DynamicDrawUsage); korn.frustumCulled = false; g.add(korn);
      for (i = 0; i < N_KORN; i++) kornBahn.push({ phi: mz() * 6.28, z: -M.c + 0.5 + mz() * (M.c + M.schnitt - 0.52), tempo: 0.7 + mz() * 0.7, tief: M.strom - 0.03 + mz() * 0.07, gr: 0.7 + mz() * 0.8 });
      /* ER: flache Schlaeuche, die vom Kern ausgehen */
      var erTeile = [], ez = H.zufall(43);
      for (i = 0; i < 5; i++) {
        var ea = -1.25 + i * 0.5, er0 = K.r + 0.05 + i % 2 * 0.07, punkte = [];
        for (j = 0; j < 6; j++) { var eb = ea + (j - 2.5) * 0.24; punkte.push([K.x + Math.cos(eb) * (er0 + Math.sin(j * 1.7 + i) * 0.018), K.y + Math.sin(eb) * (er0 + Math.sin(j * 1.7 + i) * 0.018), M.schnitt + 0.012 + ez() * 0.01]); }
        if (Math.abs(punkte[0][0]) > M.a - M.haut - 0.06 || Math.abs(punkte[5][0]) > M.a - M.haut - 0.06) continue;
        var eg = H.rohr(H.bahn(punkte), 0.022, { lang: 14, rund: 6 }), ep = eg.attributes.position; for (j = 0; j < ep.count; j++) ep.setZ(j, M.schnitt + (ep.getZ(j) - M.schnitt) * 0.6);
        erTeile.push(eg);
      }
      var matEr = H.haut({ art: null, farbe: '#7fb4c8', rau: 0.6 });
      var er = new T.Mesh(H.zusammen(erTeile), matEr); er.geometry.computeVertexNormals(); g.add(er);
      /* Golgi-Apparat: ein kleiner Stapel gebogener Scheiben, unten im Plasma */
      var golgiOrt = V(-0.18, -M.b + M.haut + 0.2, M.schnitt + 0.02), goTeile = [];
      for (i = 0; i < 5; i++) { var gb = [], gw = 0.13 - Math.abs(i - 2) * 0.012; for (j = 0; j < 5; j++) gb.push([golgiOrt.x + (j - 2) * gw / 2, golgiOrt.y - 0.09 + i * 0.045 + Math.pow((j - 2) / 2, 2) * 0.03, golgiOrt.z]); goTeile.push(H.rohr(H.bahn(gb), 0.017, { lang: 10, rund: 6 })); }
      for (i = 0; i < 4; i++) { var gk = new T.SphereGeometry(0.022, 8, 6); goTeile.push(H.lege(gk, golgiOrt.x + (i < 2 ? -0.17 : 0.17), golgiOrt.y - 0.05 + (i % 2) * 0.1, golgiOrt.z)); }
      var matGolgi = H.haut({ art: null, farbe: '#e0b84a', rau: 0.5, leuchten: '#8a6a12', leuchtkraft: 0.25 });
      var golgi = new T.Mesh(H.zusammen(goTeile), matGolgi); g.add(golgi);
      /* Plasmodesmen: feine Kanaele durch beide Zellwaende zur Nachbarzelle */
      var pdTeile = [], pdY = [0.95, 0.72, 0.1, -0.12, -0.34], pdOrt = V(M.nachbar / 2, 0.1, M.schnitt + 0.01), pu = new T.Vector3();
      for (i = 0; i < pdY.length; i++) { var px0 = umriss(Math.asin(pdY[i] / (M.b - M.haut)) * 0.62, M.haut + 0.03, M.schnitt, pu).x, pg = new T.CylinderGeometry(0.013, 0.013, (M.nachbar / 2 - px0) * 2, 8); pg.rotateZ(Math.PI / 2); pdTeile.push(H.lege(pg, M.nachbar / 2, pdY[i], M.schnitt + 0.004)); }
      var matPd = H.haut({ art: null, farbe: '#c98a3a', rau: 0.5, leuchten: '#8a5212', leuchtkraft: 0.4 });
      var pd = new T.Mesh(H.zusammen(pdTeile), matPd); g.add(pd);

      /* ---------- 6 · Stroeme (je Anordnung ein Satz, weil der Chloroplast wandert) ---------- */
      var gr = 0.075, saetze = [], alleStroeme = [];
      function wegImPlasma(von, bisPhi, schritte) {                 // entlang der Plasmaschicht an der Schnittflaeche, obenherum
        var p0 = Math.atan2(von.y / (M.b - M.plasma), von.x / (M.a - M.plasma)), liste = [von.clone()], n, u = new T.Vector3();
        for (n = 1; n <= schritte; n++) { umriss(p0 + (bisPhi - p0) * n / schritte, M.plasma + 0.05, M.schnitt, u); liste.push(V(u.x, u.y, M.schnitt - 0.06 * (1 - n / schritte) + 0.03)); }
        return liste;
      }
      for (k = 0; k < 3; k++) {
        var P = ORT[k][0].clone(), aus = normale(P, M.plasma, V(0, 0, 0)), Pv = V(P.x, P.y, P.z + 0.12);
        var tor = V(P.x + aus.x * 0.42 - (k === 0 ? 0.25 : 0), P.y + aus.y * 0.42, M.schnitt - 0.02);                       // hier geht es durch Membran und Wand
        var sC = H.strom({ stoff: 'co2', bahn: H.bahn([V(-2.35, tor.y - 0.9, M.schnitt + 0.5), V(-1.9, tor.y - 0.35, M.schnitt + 0.2), tor, Pv]), n: 11, tempo: 0.24, streuung: 0.035, zittern: 0.03, groesse: gr * 0.9, samen: 3 + k, ende: 0.12, staerke: 0 });
        var sO = H.strom({ stoff: 'o2', bahn: H.bahn([Pv, V(tor.x, tor.y + 0.12, tor.z + 0.05), V(-1.95, tor.y + 0.75, M.schnitt + 0.3), V(-2.3, tor.y + 1.7, M.schnitt + 0.7)]), n: 11, tempo: 0.22, streuung: 0.04, zittern: 0.035, groesse: gr, samen: 13 + k, ende: 0.12, staerke: 0 });
        var zielM = mitoFest[k === 0 ? 1 : 0], sA = H.strom({ stoff: 'o2', bahn: H.bahn(k === 0 ? [Pv, V((Pv.x + zielM.x) / 2, Pv.y - 0.15, M.schnitt + 0.1), zielM] : [Pv, V(Pv.x + 0.12, (Pv.y + zielM.y) / 2, M.schnitt + 0.1), zielM]), n: 5, tempo: 0.2, streuung: 0.02, groesse: gr * 0.85, samen: 23 + k, ende: 0.16, staerke: 0 });
        var zw = wegImPlasma(V(Pv.x, Pv.y, M.schnitt), Math.asin(pdY[1] / (M.b - M.plasma)) * 0.62, 9); zw.push(V(M.nachbar / 2, pdY[1], M.schnitt + 0.03), V(M.nachbar - M.a + 0.3, pdY[1] - 0.1, M.schnitt + 0.04), V(M.nachbar - M.a + 0.5, pdY[1] - 0.6, M.schnitt + 0.04));
        var sZ = H.strom({ stoff: 'zucker', bahn: H.bahn(zw), n: 12, tempo: 0.12, streuung: 0.016, groesse: gr * 1.05, samen: 33 + k, ende: 0.08, staerke: 0 });
        saetze.push([sC, sO, sA, sZ]);
      }
      var lichtWege = [], lz = H.zufall(51);
      for (i = 0; i < 14; i++) { var lx = -M.a + 0.2 + lz() * (M.a * 2 - 0.4), lzz = -M.c + 0.3 + lz() * (M.c + M.schnitt - 0.4), lu = lz() < 0.5 ? M.b - M.plasma - 0.05 : -0.6 + lz() * 2.2; lichtWege.push(new T.LineCurve3(V(lx - 0.25, M.b + 2.4, lzz), V(lx, lu, lzz))); }
      var sLicht = H.strom({ stoff: 'licht', bahn: lichtWege, n: 26, tempo: 2.0, streuung: 0.02, groesse: 0.36, ende: 0.1, samen: 9 });
      /* Atmung: Das Mitochondrium gibt CO₂ ab */
      var sAtmen = H.strom({ stoff: 'co2', bahn: H.bahn([mitoFest[0], V(mitoFest[0].x - 0.3, mitoFest[0].y - 0.1, M.schnitt + 0.1), V(-1.9, mitoFest[0].y - 0.5, M.schnitt + 0.35), V(-2.3, mitoFest[0].y - 1.2, M.schnitt + 0.6)]), n: 4, tempo: 0.16, streuung: 0.03, zittern: 0.03, groesse: gr * 0.9, samen: 61, ende: 0.14 });
      for (k = 0; k < 3; k++) for (i = 0; i < 4; i++) { g.add(saetze[k][i].objekt); alleStroeme.push(saetze[k][i]); }
      g.add(sLicht.objekt); g.add(sAtmen.objekt); alleStroeme.push(sLicht, sAtmen);

      /* ---------- 7 · Zustand ---------- */
      var STUFE = { schwach: 0, mittel: 1, stark: 2 }, Zs = { ort: 1, ziel: 1, lauf: 0 };
      /** Die EINE Stelle, an der die Lichtstaerke wirkt. */
      function lage(melden) {
        var s = STUFE[w.regler.licht]; if (s === undefined) s = 1;
        Zs.ziel = s;
        for (var m = 0; m < 3; m++) for (var n = 0; n < 4; n++) saetze[m][n].staerke = m === s ? [0.45, 0.85, 1][s] : 0;
        sLicht.staerke = [0.22, 0.6, 1][s];
        w.stimmung({ hell: [0.62, 1, 1.3][s] });
        if (melden) w.sag('ze_sag_' + w.regler.licht);
      }
      var a3 = new T.Vector3(), b3 = new T.Vector3(), c3 = new T.Vector3(), qz = new T.Quaternion(), qy = new T.Quaternion();
      /** Setzt Chloroplast n zwischen zwei Anordnungen an die Wand, flach angelehnt. */
      function setzeChl(n, t) {
        var u = Math.max(0, Math.min(1.999, Zs.ort)), m = Math.floor(u), f = u - m, f2 = f * f * (3 - 2 * f), pa = ORT[m][n], pb = ORT[m + 1][n], wack = 0.012;
        a3.set(pa.x + (pb.x - pa.x) * f2, pa.y + (pb.y - pa.y) * f2, pa.z + (pb.z - pa.z) * f2);
        a3.x += Math.sin(t * 0.31 + chlPhase[n]) * wack; a3.y += Math.cos(t * 0.27 + chlPhase[n] * 2) * wack;
        flaeche(a3.x, a3.y, a3.z, M.plasma, b3); normale(b3, M.plasma, c3);
        dummy.position.copy(b3); qz.setFromUnitVectors(HOCH, c3); qy.setFromAxisAngle(HOCH, chlPhase[n]); dummy.quaternion.copy(qz).multiply(qy); dummy.scale.setScalar(1); dummy.updateMatrix(); chl.setMatrixAt(n, dummy.matrix);
        if (n === 0) heldOrt.copy(b3);
      }
      function chloroplasten(t) { for (var n = 0; n < N_CHL; n++) setzeChl(n, t); chl.instanceMatrix.needsUpdate = true; }
      /** Setzt ein Teilchen der Plasmastroemung: im Kreis um die Zelle, gleich unter dem Zellsaftraum. */
      function imStrom(mesh, n, b, tief, mass, dreh) {
        var phi = b.phi + Zs.lauf * b.tempo;
        umriss(phi, tief, b.z, a3); umriss(phi + 0.02, tief, b.z, b3);
        dummy.position.copy(a3); dummy.rotation.set(0, 0, Math.atan2(b3.y - a3.y, b3.x - a3.x) + Math.PI / 2 + (dreh || 0)); dummy.scale.setScalar(mass); dummy.updateMatrix(); mesh.setMatrixAt(n, dummy.matrix);
      }

      /* ---------- 8 · Rueckgabe ---------- */
      for (i = 0; i < 2; i++) { dummy.position.copy(mitoFest[i]); dummy.rotation.set(0, 0, i ? 0.5 : -0.4); dummy.scale.setScalar(1.25); dummy.updateMatrix(); mito.setMatrixAt(N_MITO + i, dummy.matrix); }
      chloroplasten(0);
      var wandOrt = umriss(Math.PI * 0.87, M.wand / 2, M.schnitt, V(0, 0, 0)), hautOrt = umriss(Math.PI * 1.3, M.haut, M.schnitt, V(0, 0, 0)), plasmaOrt = umriss(Math.PI * 1.62, (M.haut + M.saft) / 2, M.schnitt, V(0, 0, 0));
      function blick(v, abstand, winkel, hoehe) { return { auf: [v.x, v.y, v.z], abstand: abstand, winkel: winkel, hoehe: hoehe }; }
      var heldStart = ORT[1][0];

      return {
        kamera: { auf: [0.25, 0, 0], abstand: 6.7, winkel: 14, hoehe: 7, min: 1.4, max: 15, hoeheMin: -40, hoeheMax: 70, schwenk: 3.2, nebel: [0.9, 2.4] },
        stoffe: ['licht', 'co2', 'o2', 'zucker'],
        teile: [
          { id: 'chloroplast', titel: 'ze_chl', satz: 'ze_chl_s', mehr: 'ze_chl_m', ort: function (v) { return v.copy(heldOrt).applyMatrix4(g.matrixWorld); }, rang: 1, tiefer: 'chloroplast', hell: [chl], blick: blick(heldStart, 2.6, 30, 8) },
          { id: 'saft', titel: 'ze_saft', satz: 'ze_saft_s', mehr: 'ze_saft_m', ort: V(-0.1, 0.55, M.schnitt), rang: 1, hell: [saftS], blick: blick(V(0, 0.2, M.schnitt), 6.4, 8, 6) },
          { id: 'kern', titel: 'ze_kern', satz: 'ze_kern_s', mehr: 'ze_kern_m', ort: V(K.x + 0.2, K.y - 0.16, kz + 0.06), rang: 1, hell: [kern], blick: blick(V(K.x, K.y, kz), 2.6, 10, 8) },
          { id: 'wand', titel: 'ze_wand', satz: 'ze_wand_s', mehr: 'ze_wand_m', ort: wandOrt, rang: 1, hell: [wand, wandS], blick: blick(wandOrt, 2.0, 6, 10) },
          { id: 'haut', titel: 'ze_haut', satz: 'ze_haut_s', mehr: 'ze_haut_m', ort: hautOrt, rang: 2, hell: [hautS], blick: blick(hautOrt, 1.5, 4, 6) },
          { id: 'plasma', titel: 'ze_plasma', satz: 'ze_plasma_s', mehr: 'ze_plasma_m', ort: plasmaOrt, rang: 2, hell: [plasmaS], blick: blick(plasmaOrt, 2.4, 0, 10) },
          { id: 'koerper', titel: 'ze_koerper', satz: 'ze_koerper_s', ort: koerper, rang: 3, hell: [koerper], blick: blick(koerper.position, 1.6, 6, 8) },
          { id: 'mito', titel: 'ze_mito', satz: 'ze_mito_s', mehr: 'ze_mito_m', ort: mitoFest[0], rang: 2, hell: [mito], blick: blick(mitoFest[0], 1.7, 8, 8) },
          { id: 'er', titel: 'ze_er', satz: 'ze_er_s', ort: V(K.x - 0.02, K.y + K.r + 0.06, M.schnitt + 0.03), rang: 3, hell: [er], blick: blick(V(K.x, K.y + 0.3, M.schnitt), 2.0, 6, 8) },
          { id: 'golgi', titel: 'ze_golgi', satz: 'ze_golgi_s', ort: golgiOrt, rang: 3, hell: [golgi], blick: blick(golgiOrt, 1.5, 0, 4) },
          { id: 'pd', titel: 'ze_pd', satz: 'ze_pd_s', mehr: 'ze_pd_m', ort: pdOrt, rang: 2, hell: [pd], blick: blick(pdOrt, 1.8, 0, 6) },
          { id: 'nachbar', titel: 'ze_nachbar', satz: 'ze_nachbar_s', ort: V(M.nachbar - 0.45, -0.5, M.schnitt), rang: 3, blick: blick(V(M.nachbar - 0.5, 0, M.schnitt), 6, -6, 6) },
          { id: 'luft', titel: 'ze_luft', satz: 'ze_luft_s', ort: V(-1.75, -0.3, M.schnitt - 0.2), rang: 3, blick: blick(V(-1.6, 0, 0), 5, 10, 6) }
        ],
        regler: [
          { id: 'licht', titel: 'ze_r_licht', art: 'wahl', werte: [{ id: 'schwach', titel: 'ze_l_schwach' }, { id: 'mittel', titel: 'ze_l_mittel' }, { id: 'stark', titel: 'ze_l_stark' }], start: 'mittel', wechsel: function () { lage(true); } }
        ],

        bild: function (dt, t) {
          var n, tf = H.tempoFaktor, vor = Zs.ort;
          Zs.ort = H.geh(Zs.ort, Zs.ziel, 0.55, dt * tf);
          Zs.lauf += dt * tf * 0.1;
          chloroplasten(t);
          void vor;
          for (n = 0; n < N_MITO; n++) imStrom(mito, n, mitoBahn[n], M.strom, 1, mitoBahn[n].dreh * 0.2);
          mito.instanceMatrix.needsUpdate = true;
          for (n = 0; n < N_KORN; n++) imStrom(korn, n, kornBahn[n], kornBahn[n].tief, kornBahn[n].gr, 0);
          korn.instanceMatrix.needsUpdate = true;
          for (n = 0; n < alleStroeme.length; n++) alleStroeme[n].takt(dt);
        },
        folge: function (stoff) { H.folge(alleStroeme, stoff); }
      };
    }
  });

  /* ================================================================ Texte (de · fr · it · en · es) */
  A.texte({
    ze_titel: { de: 'Die Pflanzenzelle', fr: 'La cellule végétale', it: 'La cellula vegetale', en: 'The plant cell', es: 'La célula vegetal' },
    ze_satz: {
      de: 'Eine Zelle aus dem Blattinneren, vorn aufgeschnitten und rund 20 Mikrometer breit. Die grünen Chloroplasten wandern, je nachdem, wie hell es ist.',
      fr: 'Une cellule de l’intérieur de la feuille, ouverte à l’avant, large d’environ 20 micromètres. Les chloroplastes verts se déplacent selon la lumière.',
      it: 'Una cellula dell’interno della foglia, aperta sul davanti, larga circa 20 micrometri. I cloroplasti verdi si spostano a seconda della luce.',
      en: 'A cell from inside the leaf, cut open at the front and about 20 micrometres wide. The green chloroplasts move depending on how bright it is.',
      es: 'Una célula del interior de la hoja, abierta por delante y de unos 20 micrómetros de ancho. Los cloroplastos verdes se desplazan según la luz.' },
    ze_mehr: {
      de: 'Vereinfacht: Wand und Zellplasma sind dicker gezeichnet, als sie sind, und es sind weniger Chloroplasten und Mitochondrien als in einer echten Zelle. Die Wanderung der Chloroplasten dauert in Wirklichkeit viele Minuten. Farben und Teilchengrössen sind erfunden.',
      fr: 'Simplifié : la paroi et le cytoplasme sont dessinés plus épais qu’en réalité, et il y a moins de chloroplastes et de mitochondries que dans une vraie cellule. Le déplacement des chloroplastes dure en réalité de nombreuses minutes. Les couleurs et la taille des particules sont inventées.',
      it: 'Semplificato: parete e citoplasma sono disegnati più spessi del vero, e ci sono meno cloroplasti e mitocondri che in una cellula reale. Lo spostamento dei cloroplasti dura in realtà molti minuti. Colori e dimensioni delle particelle sono inventati.',
      en: 'Simplified: the wall and the cytoplasm are drawn thicker than they are, and there are fewer chloroplasts and mitochondria than in a real cell. In reality the chloroplasts take many minutes to move. Colours and particle sizes are invented.',
      es: 'Simplificado: la pared y el citoplasma están dibujados más gruesos de lo que son, y hay menos cloroplastos y mitocondrias que en una célula real. El desplazamiento de los cloroplastos dura en realidad muchos minutos. Los colores y el tamaño de las partículas son inventados.' },
    ze_q1: { de: 'Lehrbuchwissen: Strasburger, Lehrbuch der Pflanzenwissenschaften; Campbell, Biologie; Taiz & Zeiger, Plant Physiology.', fr: 'D’après les manuels : Strasburger, Lehrbuch der Pflanzenwissenschaften ; Campbell, Biologie ; Taiz & Zeiger, Plant Physiology.', it: 'Dai manuali: Strasburger, Lehrbuch der Pflanzenwissenschaften; Campbell, Biologia; Taiz & Zeiger, Plant Physiology.', en: 'Textbook knowledge: Strasburger, Lehrbuch der Pflanzenwissenschaften; Campbell, Biology; Taiz & Zeiger, Plant Physiology.', es: 'Según los manuales: Strasburger, Lehrbuch der Pflanzenwissenschaften; Campbell, Biología; Taiz & Zeiger, Plant Physiology.' },
    ze_q2: { de: 'Chloroplastenbewegung: Wada, M. (2013), Plant Science 210, 177–182.', fr: 'Mouvement des chloroplastes : Wada, M. (2013), Plant Science 210, 177–182.', it: 'Movimento dei cloroplasti: Wada, M. (2013), Plant Science 210, 177–182.', en: 'Chloroplast movement: Wada, M. (2013), Plant Science 210, 177–182.', es: 'Movimiento de los cloroplastos: Wada, M. (2013), Plant Science 210, 177–182.' },
    ze_q3: { de: 'Modell vereinfacht; Grössen und Farben sind nicht massstäblich.', fr: 'Modèle simplifié ; tailles et couleurs ne sont pas à l’échelle.', it: 'Modello semplificato; dimensioni e colori non sono in scala.', en: 'Simplified model; sizes and colours are not to scale.', es: 'Modelo simplificado; tamaños y colores no están a escala.' },

    ze_chl: { de: 'Chloroplast', fr: 'Chloroplaste', it: 'Cloroplasto', en: 'Chloroplast', es: 'Cloroplasto' },
    ze_chl_s: {
      de: 'Hier läuft die Fotosynthese ab: Aus Licht, Wasser und CO₂ entstehen Zucker und Sauerstoff. Eine Zelle wie diese hat Dutzende davon.',
      fr: 'C’est ici que se déroule la photosynthèse : la lumière, l’eau et le CO₂ donnent du sucre et de l’oxygène. Une cellule comme celle-ci en compte des dizaines.',
      it: 'Qui avviene la fotosintesi: da luce, acqua e CO₂ nascono zucchero e ossigeno. Una cellula come questa ne ha decine.',
      en: 'This is where photosynthesis happens: light, water and CO₂ become sugar and oxygen. A cell like this one has dozens of them.',
      es: 'Aquí ocurre la fotosíntesis: con luz, agua y CO₂ se forman azúcar y oxígeno. Una célula como esta tiene decenas.' },
    ze_chl_m: {
      de: 'Bei schwachem Licht zeigen die Chloroplasten dem Licht ihre breite Seite. Bei sehr starkem Licht weichen sie an die Seitenwände aus und zeigen die Kante; das schützt sie vor Schäden.',
      fr: 'En lumière faible, les chloroplastes présentent leur face large à la lumière. En lumière très forte, ils se réfugient le long des parois latérales et montrent leur tranche ; cela les protège des dégâts.',
      it: 'Con poca luce i cloroplasti rivolgono alla luce il lato largo. Con luce molto forte si ritirano lungo le pareti laterali e mostrano il bordo; questo li protegge dai danni.',
      en: 'In weak light the chloroplasts turn their broad side to the light. In very strong light they retreat to the side walls and show their edge; this protects them from damage.',
      es: 'Con poca luz, los cloroplastos muestran a la luz su cara ancha. Con luz muy fuerte se retiran a las paredes laterales y muestran el canto; eso los protege de daños.' },
    ze_saft: { de: 'Zellsaftraum (Vakuole)', fr: 'Vacuole', it: 'Vacuolo', en: 'Vacuole', es: 'Vacuola' },
    ze_saft_s: {
      de: 'Ein grosser, mit wässrigem Zellsaft gefüllter Raum. Er drückt von innen gegen die Wand und hält die Zelle prall.',
      fr: 'Un grand espace rempli d’un suc aqueux. Il pousse de l’intérieur contre la paroi et garde la cellule bien tendue.',
      it: 'Un grande spazio pieno di succo acquoso. Preme dall’interno contro la parete e mantiene la cellula turgida.',
      en: 'A large space filled with watery cell sap. It presses against the wall from inside and keeps the cell firm.',
      es: 'Un gran espacio lleno de jugo acuoso. Empuja desde dentro contra la pared y mantiene la célula firme.' },
    ze_saft_m: {
      de: 'Die Vakuole füllt oft den grössten Teil der Zelle. Fehlt Wasser, lässt der Druck nach, und das Blatt welkt.',
      fr: 'La vacuole occupe souvent la plus grande partie de la cellule. Si l’eau manque, la pression baisse et la feuille se fane.',
      it: 'Il vacuolo occupa spesso la maggior parte della cellula. Se manca l’acqua, la pressione cala e la foglia appassisce.',
      en: 'The vacuole often fills most of the cell. When water is short, the pressure drops and the leaf wilts.',
      es: 'La vacuola ocupa a menudo la mayor parte de la célula. Si falta agua, la presión baja y la hoja se marchita.' },
    ze_kern: { de: 'Zellkern', fr: 'Noyau', it: 'Nucleo', en: 'Nucleus', es: 'Núcleo' },
    ze_kern_s: {
      de: 'Er bewahrt das Erbgut, die Baupläne der Zelle. Eine doppelte Hülle mit Poren umgibt ihn.',
      fr: 'Il conserve le matériel génétique, les plans de la cellule. Une double enveloppe percée de pores l’entoure.',
      it: 'Custodisce il patrimonio genetico, le istruzioni della cellula. Lo avvolge un doppio involucro con pori.',
      en: 'It keeps the genetic material, the cell’s blueprints. A double envelope with pores surrounds it.',
      es: 'Guarda el material genético, los planos de la célula. Lo rodea una doble envoltura con poros.' },
    ze_kern_m: {
      de: 'Durch die Poren wandern Abschriften der Baupläne ins Zellplasma. Dort werden nach ihnen Eiweisse gebaut.',
      fr: 'Par les pores, des copies des plans passent dans le cytoplasme. Les protéines y sont assemblées d’après elles.',
      it: 'Attraverso i pori, copie delle istruzioni passano nel citoplasma. Lì servono a costruire le proteine.',
      en: 'Copies of the blueprints travel through the pores into the cytoplasm. There, proteins are built from them.',
      es: 'Por los poros pasan copias de los planos al citoplasma. Allí se construyen proteínas siguiéndolas.' },
    ze_wand: { de: 'Zellwand', fr: 'Paroi cellulaire', it: 'Parete cellulare', en: 'Cell wall', es: 'Pared celular' },
    ze_wand_s: {
      de: 'Eine feste Hülle mit einem Gerüst aus Zellulosefasern. Sie gibt der Zelle ihre Form und hält dem Innendruck stand.',
      fr: 'Une enveloppe solide, armée de fibres de cellulose. Elle donne sa forme à la cellule et résiste à la pression interne.',
      it: 'Un involucro solido con un’armatura di fibre di cellulosa. Dà forma alla cellula e regge la pressione interna.',
      en: 'A firm casing with a framework of cellulose fibres. It gives the cell its shape and withstands the pressure from inside.',
      es: 'Una envoltura firme con un armazón de fibras de celulosa. Da forma a la célula y resiste la presión interior.' },
    ze_wand_m: {
      de: 'Wasser und gelöste Stoffe ziehen durch die Wand hindurch. Tierische Zellen haben keine Zellwand.',
      fr: 'L’eau et les substances dissoutes traversent la paroi. Les cellules animales n’ont pas de paroi.',
      it: 'Acqua e sostanze disciolte attraversano la parete. Le cellule animali non hanno parete.',
      en: 'Water and dissolved substances pass through the wall. Animal cells have no cell wall.',
      es: 'El agua y las sustancias disueltas atraviesan la pared. Las células animales no tienen pared.' },
    ze_haut: { de: 'Zellmembran', fr: 'Membrane cellulaire', it: 'Membrana cellulare', en: 'Cell membrane', es: 'Membrana celular' },
    ze_haut_s: {
      de: 'Eine hauchdünne Haut gleich unter der Wand. Sie bestimmt, welche Stoffe in die Zelle hinein und aus ihr heraus gelangen.',
      fr: 'Une pellicule très fine juste sous la paroi. Elle décide quelles substances entrent dans la cellule et lesquelles en sortent.',
      it: 'Una pellicola sottilissima subito sotto la parete. Decide quali sostanze entrano nella cellula e quali ne escono.',
      en: 'A very thin skin just beneath the wall. It decides which substances get into the cell and which get out.',
      es: 'Una película finísima justo bajo la pared. Decide qué sustancias entran en la célula y cuáles salen.' },
    ze_haut_m: {
      de: 'Sie ist weniger als ein Hundertstel Mikrometer dick. Im Modell ist sie viel dicker gezeichnet, damit man sie sieht.',
      fr: 'Elle mesure moins d’un centième de micromètre d’épaisseur. Dans le modèle, elle est dessinée bien plus épaisse pour rester visible.',
      it: 'È spessa meno di un centesimo di micrometro. Nel modello è disegnata molto più spessa, perché si veda.',
      en: 'It is less than a hundredth of a micrometre thick. In the model it is drawn much thicker so that it can be seen.',
      es: 'Mide menos de una centésima de micrómetro de grosor. En el modelo está dibujada mucho más gruesa para que se vea.' },
    ze_plasma: { de: 'Zellplasma', fr: 'Cytoplasme', it: 'Citoplasma', en: 'Cytoplasm', es: 'Citoplasma' },
    ze_plasma_s: {
      de: 'Die zähflüssige Grundmasse der Zelle, hier als dünne Schicht an der Wand. Sie strömt langsam im Kreis und trägt Körnchen und Mitochondrien mit.',
      fr: 'La masse visqueuse de la cellule, ici en couche mince contre la paroi. Elle circule lentement et emporte granules et mitochondries.',
      it: 'La massa viscosa della cellula, qui uno strato sottile lungo la parete. Scorre lentamente in cerchio e trascina granuli e mitocondri.',
      en: 'The viscous ground substance of the cell, here a thin layer along the wall. It streams slowly in a circle, carrying granules and mitochondria along.',
      es: 'La masa viscosa de la célula, aquí una capa fina junto a la pared. Fluye despacio en círculo y arrastra gránulos y mitocondrias.' },
    ze_plasma_m: {
      de: 'Die Plasmaströmung verteilt Stoffe schneller, als sie von selbst wandern würden.',
      fr: 'Ce courant répartit les substances plus vite qu’elles ne se déplaceraient d’elles-mêmes.',
      it: 'Questa corrente distribuisce le sostanze più in fretta di quanto si sposterebbero da sole.',
      en: 'This streaming spreads substances faster than they would travel on their own.',
      es: 'Esta corriente reparte las sustancias más deprisa de lo que se moverían por sí solas.' },
    ze_koerper: { de: 'Kernkörperchen', fr: 'Nucléole', it: 'Nucleolo', en: 'Nucleolus', es: 'Nucléolo' },
    ze_koerper_s: {
      de: 'Ein dichter Bereich im Zellkern. Hier entstehen die Bauteile der Ribosomen.',
      fr: 'Une zone dense du noyau. C’est ici que naissent les éléments des ribosomes.',
      it: 'Una zona densa del nucleo. Qui nascono i componenti dei ribosomi.',
      en: 'A dense region inside the nucleus. This is where the components of ribosomes are made.',
      es: 'Una zona densa del núcleo. Aquí se forman los componentes de los ribosomas.' },
    ze_mito: { de: 'Mitochondrium', fr: 'Mitochondrie', it: 'Mitocondrio', en: 'Mitochondrion', es: 'Mitocondria' },
    ze_mito_s: {
      de: 'Die Kraftwerke der Zelle: Sie bauen Zucker mit Sauerstoff ab und gewinnen daraus Energie. Dabei entsteht CO₂.',
      fr: 'Les centrales de la cellule : elles dégradent le sucre avec de l’oxygène et en tirent de l’énergie. Du CO₂ se forme alors.',
      it: 'Le centrali della cellula: scompongono lo zucchero con l’ossigeno e ne ricavano energia. Così si forma CO₂.',
      en: 'The cell’s power stations: they break down sugar with oxygen and gain energy from it. CO₂ is formed in the process.',
      es: 'Las centrales de la célula: descomponen el azúcar con oxígeno y obtienen energía. En el proceso se forma CO₂.' },
    ze_mito_m: {
      de: 'Auch Pflanzen atmen, Tag und Nacht. Am Tag bildet die Fotosynthese aber viel mehr Sauerstoff, als die Atmung verbraucht.',
      fr: 'Les plantes respirent aussi, jour et nuit. Le jour, la photosynthèse produit toutefois bien plus d’oxygène que la respiration n’en consomme.',
      it: 'Anche le piante respirano, giorno e notte. Di giorno però la fotosintesi produce molto più ossigeno di quanto la respirazione ne consumi.',
      en: 'Plants respire too, day and night. By day, however, photosynthesis makes far more oxygen than respiration uses.',
      es: 'Las plantas también respiran, de día y de noche. De día, sin embargo, la fotosíntesis produce mucho más oxígeno del que consume la respiración.' },
    ze_er: { de: 'Endoplasmatisches Retikulum', fr: 'Réticulum endoplasmique', it: 'Reticolo endoplasmatico', en: 'Endoplasmic reticulum', es: 'Retículo endoplasmático' },
    ze_er_s: {
      de: 'Ein Netz aus Membranschläuchen, das mit der Kernhülle verbunden ist. Hier entstehen Eiweisse und Fette.',
      fr: 'Un réseau de tubes membranaires relié à l’enveloppe du noyau. Des protéines et des lipides y sont fabriqués.',
      it: 'Una rete di tubi di membrana collegata all’involucro del nucleo. Qui si formano proteine e grassi.',
      en: 'A network of membrane tubes connected to the nuclear envelope. Proteins and fats are made here.',
      es: 'Una red de tubos de membrana unida a la envoltura del núcleo. Aquí se forman proteínas y grasas.' },
    ze_golgi: { de: 'Golgi-Apparat', fr: 'Appareil de Golgi', it: 'Apparato di Golgi', en: 'Golgi apparatus', es: 'Aparato de Golgi' },
    ze_golgi_s: {
      de: 'Ein Stapel flacher Membransäckchen. Er verpackt Stoffe in Bläschen und schickt sie weiter, zum Beispiel Baustoffe für die Zellwand.',
      fr: 'Une pile de petits sacs plats. Il emballe des substances dans des vésicules et les expédie, par exemple des matériaux pour la paroi.',
      it: 'Una pila di sacchetti piatti di membrana. Impacchetta sostanze in vescicole e le spedisce, per esempio materiali per la parete.',
      en: 'A stack of flat membrane sacs. It packs substances into small vesicles and sends them on, for example building material for the cell wall.',
      es: 'Una pila de saquitos planos de membrana. Empaqueta sustancias en vesículas y las envía, por ejemplo materiales para la pared.' },
    ze_pd: { de: 'Plasmodesmen', fr: 'Plasmodesmes', it: 'Plasmodesmi', en: 'Plasmodesmata', es: 'Plasmodesmos' },
    ze_pd_s: {
      de: 'Feine Kanäle durch die Zellwände. Durch sie ist das Zellplasma benachbarter Zellen verbunden.',
      fr: 'De fins canaux à travers les parois. Ils relient le cytoplasme de cellules voisines.',
      it: 'Sottili canali attraverso le pareti. Collegano il citoplasma di cellule vicine.',
      en: 'Fine channels through the cell walls. They connect the cytoplasm of neighbouring cells.',
      es: 'Finos canales a través de las paredes. Unen el citoplasma de células vecinas.' },
    ze_pd_m: {
      de: 'Über diese Kanäle wandert zum Beispiel Zucker von Zelle zu Zelle bis zu den Blattadern.',
      fr: 'Par ces canaux, le sucre passe par exemple de cellule en cellule jusqu’aux nervures.',
      it: 'Attraverso questi canali lo zucchero, per esempio, passa di cellula in cellula fino alle nervature.',
      en: 'Through these channels sugar, for example, travels from cell to cell to the leaf veins.',
      es: 'Por estos canales el azúcar, por ejemplo, pasa de célula en célula hasta los nervios de la hoja.' },
    ze_nachbar: { de: 'Nachbarzelle', fr: 'Cellule voisine', it: 'Cellula vicina', en: 'Neighbouring cell', es: 'Célula vecina' },
    ze_nachbar_s: {
      de: 'Die nächste Zelle im Gewebe. Sie ist gleich gebaut; im Modell ist ihre Schnittfläche geschlossen gezeichnet.',
      fr: 'La cellule suivante du tissu. Elle est bâtie de la même façon ; dans le modèle, sa coupe est dessinée fermée.',
      it: 'La cellula accanto nel tessuto. È fatta allo stesso modo; nel modello la sua sezione è disegnata chiusa.',
      en: 'The next cell in the tissue. It is built the same way; in the model its cut face is drawn closed.',
      es: 'La célula contigua del tejido. Está hecha igual; en el modelo su corte está dibujado cerrado.' },
    ze_luft: { de: 'Zwischenzellraum', fr: 'Espace intercellulaire', it: 'Spazio intercellulare', en: 'Air space', es: 'Espacio intercelular' },
    ze_luft_s: {
      de: 'Ein luftgefüllter Spalt zwischen den Zellen. Von hier kommt das CO₂, hierhin entweicht der Sauerstoff.',
      fr: 'Un interstice rempli d’air entre les cellules. C’est de là que vient le CO₂, et là que part l’oxygène.',
      it: 'Una fessura piena d’aria tra le cellule. Da qui arriva la CO₂, qui esce l’ossigeno.',
      en: 'An air-filled gap between the cells. CO₂ arrives from here, and oxygen escapes into it.',
      es: 'Un hueco lleno de aire entre las células. De aquí llega el CO₂ y hacia aquí escapa el oxígeno.' },

    ze_r_licht: { de: 'Licht', fr: 'Lumière', it: 'Luce', en: 'Light', es: 'Luz' },
    ze_l_schwach: { de: 'schwach', fr: 'faible', it: 'debole', en: 'weak', es: 'débil' },
    ze_l_mittel: { de: 'mittel', fr: 'moyenne', it: 'media', en: 'medium', es: 'media' },
    ze_l_stark: { de: 'stark', fr: 'forte', it: 'forte', en: 'strong', es: 'fuerte' },
    ze_sag_schwach: {
      de: 'Schwaches Licht: Die Chloroplasten sammeln sich oben und unten und zeigen dem Licht die breite Seite.',
      fr: 'Lumière faible : les chloroplastes se rassemblent en haut et en bas et présentent leur face large à la lumière.',
      it: 'Luce debole: i cloroplasti si raccolgono in alto e in basso e rivolgono alla luce il lato largo.',
      en: 'Weak light: the chloroplasts gather at the top and bottom and turn their broad side to the light.',
      es: 'Luz débil: los cloroplastos se reúnen arriba y abajo y muestran a la luz su cara ancha.' },
    ze_sag_mittel: {
      de: 'Mittleres Licht: ein Übergang. Die Chloroplasten liegen teils oben und unten, teils an den Seitenwänden.',
      fr: 'Lumière moyenne : une transition. Les chloroplastes sont en partie en haut et en bas, en partie le long des parois latérales.',
      it: 'Luce media: una via di mezzo. I cloroplasti stanno in parte in alto e in basso, in parte lungo le pareti laterali.',
      en: 'Medium light: an in-between state. Some chloroplasts lie at the top and bottom, others along the side walls.',
      es: 'Luz media: un estado intermedio. Unos cloroplastos están arriba y abajo, otros junto a las paredes laterales.' },
    ze_sag_stark: {
      de: 'Sehr starkes Licht: Die Chloroplasten weichen an die Seitenwände aus und zeigen dem Licht die Kante.',
      fr: 'Lumière très forte : les chloroplastes se retirent le long des parois latérales et montrent leur tranche à la lumière.',
      it: 'Luce molto forte: i cloroplasti si ritirano lungo le pareti laterali e mostrano il bordo alla luce.',
      en: 'Very strong light: the chloroplasts retreat to the side walls and show their edge to the light.',
      es: 'Luz muy fuerte: los cloroplastos se retiran a las paredes laterales y muestran el canto a la luz.' }
  });
})();
