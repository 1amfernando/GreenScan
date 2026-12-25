/* GreenScan · Atelier · Szene „Die Leitungsbahnen" (leitung)
 *
 * Ein Block Leitgewebe, rund 0,3 mm breit: links Holz mit toten, weiten Gefaessen, in der Mitte das Kambium, rechts Bast mit lebenden
 * Siebroehren und ihren Geleitzellen. Vorn laengs aufgeschnitten, oben quer. Mit dem Regler „Schnitt" kippt der Block zum Querschnitt.
 *
 * Wie es gebaut ist:
 *   1. Der Grundriss ist eine Packung: feste Kreise (Gefaesse, Siebroehren), dazwischen gestreute Zellen; die Zellgrenzen folgen aus
 *      Abstand und Groesse (Potenz-Diagramm). Jede Saeule bekommt aussen ihr Vieleck und innen Hohlraeume — ein geschlossener Koerper.
 *   2. Geschnitten wird im Schatter: Zwei Ebenen (vorn, oben) werfen alles davor weg. Wo man danach die Rueckseite einer Wand saehe,
 *      liegt genau die Schnittflaeche; der Schatter rechnet ihren Ort und ihr Licht. So gleitet der Schnitt, ohne neue Geometrie.
 *   3. Wasser haengt in Ketten zusammen (Wasserstoffbruecken) und rueckt als Ganzes nach oben; der Zucker geht durch die Siebporen.
 *
 * Fachlich (Lehrbuch): Verdunstung in den Blaettern zieht die zusammenhaengenden Wasserfaeden durch tote Gefaesse nach oben
 * (Kohaesionstheorie). Zucker stroemt in lebenden Siebroehren vom Ort, wo er entsteht, dorthin, wo er gebraucht wird (Druckstrom).
 */
(function () {
  'use strict';
  var A = window.GSAtelier;
  if (!A) return;

  A.szene({
    id: 'leitung', reihe: 'pflanze', breite: 3e-4, eltern: 'stamm',
    titel: 'le_titel', satz: 'le_satz', mehr: 'le_mehr', quellen: ['le_q1', 'le_q2', 'le_q3'],

    baue: function (w) {
      var T = w.THREE, H = w.H, g = w.gruppe, q = w.q, st = q.stufe, i, j, k, n;
      function V(x, y, z) { return new T.Vector3(x, y, z); }
      function U(v) { return { value: v }; }
      function klemm(x, a, b) { return x < a ? a : x > b ? b : x; }
      function linear(s) { return new T.Color(s).convertSRGBToLinear(); }          // Farben sind so gewaehlt, wie man sie sieht
      var ZW = Math.PI * 2;

      /* ---------- 1 · Masse (1 Einheit = 75 Mikrometer) und Grundriss. x: innen (Holz) → aussen (Bast), z: nach vorn ---------- */
      var M = { unten: -2.95, oben: 2.1, deckel: 1.78, hinten: -1.75, vorn: 0.98, links: -2.5, rechts: 2.5, k0: 0.602, k1: 0.86, tiefQuer: 0.5, vornQuer: 0.76 };
      var TYP = { faser: 0, ring: 1, gross: 2, parenchym: 3, kambium: 4, sieb: 5, geleit: 6, platte: 7, verst: 8, durch: 9, kern: 10, staerke: 11, mito: 12 };
      /* [Wandstaerke, Farbe innen, Farbe der Schnittflaeche, Laenge der Zellen, Ende: Laenge und Verjuengung] */
      var ART = {
        faser: { wand: 0.05, innen: '#a9692f', schnitt: '#dfa259', lang: [1.7, 2.5], ende: [0.42, 0.15] },
        ring: { wand: 0.016, innen: '#d58b4a', schnitt: '#e8b26c' },
        gross: { wand: 0.044, innen: '#d07c3a', schnitt: '#e6ab62' },
        parenchym: { wand: 0.02, innen: '#c49a52', schnitt: '#ebc688', lang: [0.62, 0.95], ende: [0.05, 0.72] },
        kambium: { wand: 0.0095, innen: '#a3bf52', schnitt: '#dfe99a', lang: [1.3, 1.9], ende: [0.3, 0.25] },
        sieb: { wand: 0.028, innen: '#cf7f5c', schnitt: '#eeb394' },
        geleit: { wand: 0.013, innen: '#b5532f', schnitt: '#eaa988', lang: [1.25, 1.55], ende: [0.14, 0.4] },
        rinde: { wand: 0.018, innen: '#c08a5e', schnitt: '#ecc09c', lang: [0.7, 1.05], ende: [0.05, 0.72] }
      };
      var zellen = [], samen = H.zufall(75);
      function zelle(x, z, r, art, o) { var c = { x: x, z: z, r: r, art: art, o: o || {} }; zellen.push(c); return c; }
      var RING = zelle(-1.46, 0.0, 0.155, 'ring', { rund: true });
      zelle(-1.227, 0.01, 0.075, 'faser');
      var SCHRAUBE = zelle(-0.945, 0.0, 0.2, 'ring', { rund: true });
      zelle(-0.664, -0.01, 0.079, 'faser');
      var GROSS = zelle(-0.112, 0.0, 0.47, 'gross', { rund: true });
      var PAR = zelle(0.478, 0.0, 0.118, 'parenchym', { inhalt: true, versatz: -0.32, laenge: 0.86 });
      var SIEB1 = zelle(1.085, 0.0, 0.22, 'sieb', { rund: true }), GEL1 = zelle(1.386, 0.0, 0.08, 'geleit', { inhalt: true, versatz: -0.62, laenge: 1.42 });
      var SIEB2 = zelle(1.645, 0.0, 0.178, 'sieb', { rund: true }); zelle(1.898, 0.0, 0.074, 'geleit', { inhalt: true, versatz: -0.1, laenge: 1.36 });
      [[-1.2, -0.62, 0.34, 'gross'], [0.2, -0.86, 0.28, 'gross'], [-2.02, -0.45, 0.25, 'gross'], [-0.62, 0.64, 0.23, 'gross'], [-1.62, 0.56, 0.29, 'gross'], [-0.52, -1.06, 0.21, 'gross'], [0.32, 0.64, 0.19, 'gross'],
        [1.18, -0.54, 0.19, 'sieb'], [1.44, -0.66, 0.076, 'geleit'], [1.76, -0.55, 0.17, 'sieb'], [1.14, 0.54, 0.19, 'sieb'], [1.4, 0.64, 0.074, 'geleit'], [1.82, 0.5, 0.165, 'sieb'], [1.5, -1.04, 0.165, 'sieb'], [1.27, -0.96, 0.07, 'geleit'], [-1.62, -1.2, 0.27, 'gross'], [-0.02, -1.42, 0.23, 'gross'], [1.9, -1.3, 0.16, 'sieb'], [1.2, -1.42, 0.15, 'sieb']
      ].forEach(function (a) { zelle(a[0], a[1], a[2], a[3], { rund: a[3] !== 'geleit' }); });
      function frei(x, z, r) { for (var a = 0; a < zellen.length; a++) { var c = zellen[a], dx = c.x - x, dz = c.z - z, m = (c.r + r) * 0.985; if (dx * dx + dz * dz < m * m) return false; } return true; }
      var streu = [560, 3000, 4200][st];
      for (i = 0; i < streu; i++) {
        var fx = M.links + 0.05 + samen() * (M.rechts - M.links - 0.1), fz = M.hinten + 0.05 + samen() * (M.vorn - M.hinten - 0.1), holz = fx < 0.73, fr;
        fr = holz ? (samen() < 0.2 ? 0.125 : 0.08 + 0.034 * samen()) : 0.1 + 0.055 * samen(); if (st === 0) fr *= 1.2; else if (i > 0.7 * streu) fr *= 0.74;
        if (fx + fr * 0.8 > M.k0 && fx - fr * 0.8 < M.k1) continue;
        if (frei(fx, fz, fr)) zelle(fx, fz, fr, holz ? (fr > (st === 0 ? 0.14 : 0.12) ? 'parenchym' : 'faser') : 'rinde', { inhalt: Math.abs(fz) < 0.045 });
      }
      var nHolz = zellen.length;

      /** Schneidet ein Vieleck an einer Geraden ab: uebrig bleibt, wo (p − c)·(ux, uz) ≤ m. */
      function kappe(p, cx, cz, ux, uz, m) {
        var r = [], a, b, da, db, t, n = p.length, i;
        for (i = 0; i < n; i++) { a = p[i]; b = p[(i + 1) % n]; da = (a[0] - cx) * ux + (a[1] - cz) * uz - m; db = (b[0] - cx) * ux + (b[1] - cz) * uz - m; if (da <= 0) r.push(a); if ((da < 0 && db > 0) || (da > 0 && db < 0)) { t = da / (da - db); r.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); } }
        return r;
      }
      /** Zellgrenze: alles, was dieser Zelle naeher liegt als den anderen (nach Groesse gewichtet), um `ab` nach innen gerueckt. */
      function vieleck(c, ab) {
        var xa = c.x < 0.73 ? M.links : M.k1, xb = c.x < 0.73 ? M.k0 : M.rechts, p = [[xa + ab, M.hinten + ab], [xb - ab, M.hinten + ab], [xb - ab, M.vorn - ab], [xa + ab, M.vorn - ab]], a, o, dx, dz, d;
        for (a = 0; a < nHolz; a++) { o = zellen[a]; if (o === c || (o.x < 0.73) !== (c.x < 0.73)) continue; dx = o.x - c.x; dz = o.z - c.z; d = Math.sqrt(dx * dx + dz * dz); if (d > 1.5) continue; p = kappe(p, c.x, c.z, dx / d, dz / d, (d * d + c.r * c.r - o.r * o.r) / (2 * d) - ab); if (p.length < 3) return null; }
        return p;
      }
      function weite(p, cx, cz, a) {                                                  // Abstand vom Mittelpunkt zum Rand des Vielecks in Richtung a
        var ux = Math.cos(a), uz = Math.sin(a), best = 1e9, i, n = p.length, s, t, nx, nz, m; for (i = 0; i < n; i++) { s = p[i]; t = p[(i + 1) % n]; nx = t[1] - s[1]; nz = s[0] - t[0]; m = nx * ux + nz * uz; if (Math.abs(m) < 1e-9) continue; m = (nx * (s[0] - cx) + nz * (s[1] - cz)) / m; if (m > 1e-6 && m < best) best = m; }
        return best;
      }

      /* ---------- 2 · Koerper: Listen fuellen (Ort, Normale, Farbe, Merkmale) ---------- */
      var P = [], N = [], C = [], MK = [], FR = [], X = [];                            // MK = [Art, Umfang in Mustern, groesster Radius des Hohlraums, Farbe der Schnittflaeche in einer Zahl], FR = 1: von der vorderen Ebene nicht geschnitten
      function packe(c) { function k(v) { return Math.round(klemm(Math.sqrt(v), 0.03, 0.97) * 255); } return k(c.r) * 65536 + k(c.g) * 256 + k(c.b); }
      var MX = 0, MZ = 0;                                                              // Mitte der Zelle, an der gerade gebaut wird: C = [Farbe in einer Zahl, x, z]
      function ecke(x, y, z, nx, ny, nz, c, typ, s, r, zu, frei) { P.push(x, y, z); var l = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1; N.push(nx / l, ny / l, nz / l); C.push(packe(c), MX, MZ); MK.push(typ, s, r, zu); FR.push(frei ? 1 : 0); return FR.length - 1; }
      var TEIL = [8, 12, 20][st], TEILF = [5, 7, 12][st], TEILG = [20, 30, 50][st], farben = {};
      function farbeVon(art, was) { var k = art + was; return farben[k] || (farben[k] = linear(ART[art][was])); }
      function umriss(c, p, grob) {                                                    // Winkel: alle Ecken und dazwischen gleichmaessig verteilt; Anfang vorn, damit die Naht des Musters im weggeschnittenen Teil liegt
        var w = [Math.PI / 2], i, a, b, m, s, f = []; for (i = 0; i < p.length; i++) { a = Math.atan2(p[i][1] - c.z, p[i][0] - c.x); w.push(a < Math.PI / 2 ? a + ZW : a); } w.sort(function (a, b) { return a - b; });
        for (i = 0; i < w.length; i++) { a = w[i]; b = i + 1 < w.length ? w[i + 1] : w[0] + ZW; if (b - a < 0.02) continue; s = Math.max(1, Math.round((b - a) / ZW * grob)); for (m = 0; m < s; m++) f.push(a + (b - a) * m / s); }
        return f;
      }
      /** Eine Zellsaeule: aussen das Vieleck, innen geschlossene Hohlraeume [y0, y1]. */
      function saeule(c, p, pi, raeume, o) {
        var a = ART[c.art], typ = o.typ, f = umriss(c, p, o.rund ? (o.fern ? Math.round(TEILG * 0.62) : TEILG) : o.fern ? TEILF : TEIL), nf = f.length, ra = [], ri = [], i, k, s, m = 1e9, z = samen(), hell = 0.93 + 0.14 * z, ci = farbeVon(c.art, 'innen').clone().multiplyScalar(hell), cs = farbeVon(c.art, 'schnitt'), pk = packe(cs), l0, l1, x, y, zz, mr = 0, mw = 0; MX = c.x; MZ = c.z;
        for (i = 0; i < nf; i++) { ra.push(weite(p, c.x, c.z, f[i])); ri.push(pi ? Math.min(weite(pi, c.x, c.z, f[i]), ra[i] - a.wand * 0.6) : ra[i] - a.wand); m = Math.min(m, ra[i]); }
        if (o.rund) { m -= a.wand; for (i = 0; i < nf; i++) ri[i] = m + (ri[i] - m) * 0.1; }
        else for (k = 0; k < 3; k++) { s = ri.slice(); for (i = 0; i < nf; i++) ri[i] = Math.min(ri[i], (s[(i + nf - 1) % nf] + 2 * s[i] + s[(i + 1) % nf]) / 4); }
        for (i = 0; i < nf; i++) { ri[i] = Math.max(0.012, ri[i]); mr += ri[i] / nf; mw = Math.max(mw, ri[i]); }
        c.innen = mr; c.tief = 9; for (i = 0; i < nf; i++) if (Math.sin(f[i]) < -0.8) c.tief = Math.min(c.tief, -ri[i] * Math.sin(f[i]) - c.z);            // so weit reicht der Hohlraum hinter die Schnittflaeche
        /* Reihenfolge der Seitenflaechen: innen die vorderen zuletzt, aussen die hinteren zuletzt. Wo zwei Flaechen am Umriss gleich tief liegen, gewinnt die spaetere: So bleibt die Schnittflaeche ohne feine Risse. */
        var ord = []; for (i = 0; i < nf; i++) ord.push(i); ord.sort(function (a, b) { return Math.sin((f[a] + (f[a + 1] || f[0] + ZW)) / 2) - Math.sin((f[b] + (f[b + 1] || f[0] + ZW)) / 2); });
        /* aussen (Farbe der Schnittflaeche: Hier schaut man in die Wand hinein) */
        l0 = []; l1 = []; for (i = 0; i <= nf; i++) { k = i % nf; x = Math.cos(f[k]); zz = Math.sin(f[k]); l0.push(ecke(c.x + x * ra[k], M.unten, c.z + zz * ra[k], x, 0, zz, cs, typ, 0, 0, pk)); l1.push(ecke(c.x + x * ra[k], M.oben, c.z + zz * ra[k], x, 0, zz, cs, typ, 0, 0, pk)); }
        for (k = nf - 1; k >= 0; k--) { i = ord[k]; X.push(l0[i], l1[i + 1], l0[i + 1], l0[i], l1[i], l1[i + 1]); }
        x = ecke(c.x, M.unten, c.z, 0, -1, 0, cs, typ, 0, 0, pk); y = ecke(c.x, M.oben, c.z, 0, 1, 0, cs, typ, 0, 0, pk); for (i = 0; i < nf; i++) X.push(x, l0[i], l0[i + 1], y, l1[i + 1], l1[i]);
        /* innen */
        var muster = Math.max(3, Math.round(ZW * mr / 0.1));
        raeume.forEach(function (r) {
          var hoehen = r.stufen || [[r[0], a.ende[1]], [r[0] + a.ende[0], 1], [r[1] - a.ende[0], 1], [r[1], a.ende[1]]], alt = null, neu, h, t, ny, ganz = hoehen.length, u, v;
          for (h = 0; h < ganz; h++) {
            t = h === 0 ? 1 : h === ganz - 1 ? -1 : 0; ny = ganz > 2 ? (h > 0 ? (hoehen[h][1] - hoehen[h - 1][1]) / (hoehen[h][0] - hoehen[h - 1][0] + 1e-6) : 0) * 0.5 + (h < ganz - 1 ? (hoehen[h + 1][1] - hoehen[h][1]) / (hoehen[h + 1][0] - hoehen[h][0] + 1e-6) : 0) * 0.5 : 0; ny *= mr;
            neu = []; for (i = 0; i <= nf; i++) {
              k = i % nf; u = (k + nf - 1) % nf; v = (k + 1) % nf; var tx = Math.cos(f[v]) * ri[v] - Math.cos(f[u]) * ri[u], tz = Math.sin(f[v]) * ri[v] - Math.sin(f[u]) * ri[u], tl = Math.sqrt(tx * tx + tz * tz) || 1;
              neu.push(ecke(c.x + Math.cos(f[k]) * ri[k] * hoehen[h][1], hoehen[h][0], c.z + Math.sin(f[k]) * ri[k] * hoehen[h][1], -tz / tl, ny + t * 0.2, tx / tl, ci, typ, (i === nf ? 1 : (f[k] - f[0]) / ZW) * muster, mw, pk));
            }
            if (alt) for (k = 0; k < nf; k++) { i = ord[k]; X.push(alt[i], alt[i + 1], neu[i + 1], alt[i], neu[i + 1], neu[i]); }
            else { x = ecke(c.x, hoehen[0][0], c.z, 0, 1, 0, ci, typ, 0, mw, pk); for (i = 0; i < nf; i++) X.push(x, neu[i + 1], neu[i]); }
            alt = neu;
          }
          x = ecke(c.x, hoehen[ganz - 1][0], c.z, 0, -1, 0, ci, typ, 0, mw, pk); for (i = 0; i < nf; i++) X.push(x, alt[i], alt[i + 1]);
        });
      }
      /** Teilt eine Saeule in Zellen; gibt die Hohlraeume zurueck. */
      function kammern(art, o) {
        var a = ART[art], r = [], y = M.unten - samen() * 0.8, l, w = Math.max(a.wand, 0.02) * 1.3; if (o.laenge) { y = o.versatz; while (y > M.unten) y -= o.laenge; }
        while (y < M.oben) { l = o.laenge || a.lang[0] + samen() * (a.lang[1] - a.lang[0]); if (Math.min(y + l, M.oben + 0.4) - Math.max(y, M.unten) > 0.25) r.push([Math.max(y, M.unten + 0.01) + w / 2, Math.min(y + l, M.oben - 0.01) - w / 2]); y += l; }
        return r;
      }

      /* Gefaessglieder: leicht bauchig, am Uebergang ein Wulst (die Durchbrechung) */
      var DURCH = [-1.48, 0.24], PLATTE1 = [-1.72, 0.42], PLATTE2 = [-0.72, 1.3], SCHRAEG = -0.62;
      function bauch(ys, enge) {                                                       // Hoehen und Weiten: an den Uebergaengen dicht, dazwischen genuegen wenige
        var y, r = [M.unten + 0.01, M.oben - 0.01], h = st === 0 ? 0.5 : 0.24; for (y = M.unten + h; y < M.oben - 0.1; y += h) if (ys.every(function (a) { return Math.abs(a - y) > 0.27; })) r.push(y);
        ys.forEach(function (a) { (st === 0 ? [-0.2, 0, 0.2] : [-0.25, -0.16, -0.07, 0, 0.07, 0.16, 0.25]).forEach(function (d) { if (a + d > M.unten + 0.05) r.push(a + d); }); });
        return r.sort(function (a, b) { return a - b; }).map(function (y) { var d = 9; ys.forEach(function (a) { d = Math.min(d, Math.abs(y - a)); }); return [y, 1 - enge * Math.exp(-d * d / 0.03)]; });
      }
      function quert(p, z) { var a = 9, b = -9, i; for (i = 0; i < p.length; i++) { a = Math.min(a, p[i][1]); b = Math.max(b, p[i][1]); } return a < z && b > z; }
      /* vom Schnitt aus nach hinten bauen: Was vorn liegt, wird zuerst gezeichnet und verdeckt den Rest */
      zellen.slice().sort(function (a, b) { return Math.abs(a.z) - Math.abs(b.z); }).forEach(function (c) {
        var p = vieleck(c, 0.0045), a = ART[c.art], r; if (!p) return;
        var typ = c.art === 'rinde' ? TYP.parenchym : TYP[c.art];
        if (c.o.rund) { r = [0]; r[0] = { stufen: c === GROSS ? bauch(DURCH, 0.07) : c === SIEB1 ? bauch(PLATTE1, 0.05) : c === SIEB2 ? bauch(PLATTE2, 0.05) : [[M.unten + 0.01, 1], [M.oben - 0.01, 1]] }; }
        else { r = kammern(c.art, c.o); c.kammern = r; }
        var fern = !quert(p, 0) && !quert(p, M.vornQuer);                                                                    // wird weder vorne laengs noch im Querschnitt vorne angeschnitten
        if (fern && !c.o.rund) { i = -0.75 + 0.45 * samen(); r = [st === 0 ? { stufen: [[i, 1], [M.oben - 0.01, 1]] } : [i, M.oben - 0.01]]; }
        saeule(c, p, c.o.rund ? null : vieleck(c, 0.0045 + a.wand), r, { typ: typ, rund: c.o.rund, fern: fern });
      });
      /* Kambium: wenige Lagen flacher, sehr duennwandiger Zellen */
      var LAGEN = 3, kamb = [];
      for (i = 0; i < LAGEN; i++) {
        var kx = M.k0 + (i + 0.5) / LAGEN * (M.k1 - M.k0), kb = (M.k1 - M.k0) / LAGEN / 2 - 0.0035, kz = -2.02;      // jede Lage beginnt gleich: gerade Reihen
        while (kz < M.vorn) { var kl = 0.36, z0 = Math.max(kz, M.hinten), z1 = Math.min(kz + kl, M.vorn); if (z1 - z0 > 0.08) { var kc = { x: kx, z: (z0 + z1) / 2, r: kb, art: 'kambium', o: { inhalt: z0 < -0.07 && z1 > 0 } }, wd = ART.kambium.wand; kc.kammern = kammern('kambium', { laenge: 1.62, versatz: -0.75 + i * 0.52 + kz * 0.9 });
          var kf = Math.abs(kc.z) > 0.19 && Math.abs(kc.z - M.vornQuer) > 0.19; if (kf) kc.kammern = [[-0.42 + 0.12 * samen(), M.oben - 0.01]]; saeule(kc, [[kx - kb, z0 + 0.004], [kx + kb, z0 + 0.004], [kx + kb, z1 - 0.004], [kx - kb, z1 - 0.004]], [[kx - kb + wd, z0 + 0.004 + wd], [kx + kb - wd, z0 + 0.004 + wd], [kx + kb - wd, z1 - 0.004 - wd], [kx - kb + wd, z1 - 0.004 - wd]], kc.kammern, { typ: TYP.kambium, fern: kf }); kamb.push(kc); } kz += kl; }
      }

      /* ---------- 3 · Einbauten: Ringe, Schraube, Durchbrechung, Siebplatten, Zellinhalt ---------- */
      function fremd(geo, typ, c, frei, r, mitte) {
        var p = geo.attributes.position, nn = geo.attributes.normal, b = FR.length, f = c.clone().multiplyScalar(0.95 + 0.1 * samen()), pk = packe(f), i, x = geo.index; for (i = 0; i < p.count; i++) ecke(p.getX(i), p.getY(i), p.getZ(i), nn.getX(i), nn.getY(i), nn.getZ(i), f, typ, mitte || 0, r || 0, pk, frei);
        if (x) for (i = 0; i < x.count; i++) X.push(b + x.getX(i)); else for (i = 0; i < p.count; i++) X.push(b + i); geo.dispose();
      }
      var rSeg = [10, 16, 24][st], rTeil = [3, 4, 6][st], cv = linear('#e0a24f'), y0;
      for (y0 = -2.75, i = 0; y0 < 2.05; y0 += 0.168 + 0.02 * Math.sin(i * 2.1), i++) fremd(new T.TorusGeometry(RING.innen - 0.006, 0.022, rTeil, rSeg).rotateX(Math.PI / 2 + 0.05 * Math.sin(i * 1.7)).translate(RING.x, y0, RING.z), TYP.verst, cv, true, RING.innen, RING.x);
      function wendel(r, a, b, gang) {                                                // Schraubenlinie; Laenge und Winkel laufen gleichmaessig, darum genuegt getPoint
        var c = new T.Curve(); c.getPoint = function (t, z) { var y = a + (b - a) * t, w = y / gang * ZW; return (z || new T.Vector3()).set(SCHRAUBE.x + Math.cos(w) * r, y, SCHRAUBE.z - Math.sin(w) * r); };
        c.getPointAt = c.getPoint; c.getTangentAt = c.getTangent; return c;
      }
      var gang = 0.19; fremd(new T.TubeGeometry(wendel(SCHRAUBE.innen - 0.008, -2.8, 2.05, gang), Math.round(4.85 / gang * rSeg), 0.026, rTeil, false), TYP.verst, cv, true, SCHRAUBE.innen, SCHRAUBE.x);
      DURCH.forEach(function (y) {                                                      // Rest der Querwand: ein Wulst rundum, die Mitte ist offen
        MX = GROSS.x; MZ = GROSS.z; var R = GROSS.innen, pr = [], v, nv = [4, 6, 8][st]; for (v = 0; v <= nv; v++) pr.push(new T.Vector2(R * (0.9285 - 0.135 * Math.pow(Math.sin(v / nv * Math.PI), 0.8)), 0.052 * Math.cos(v / nv * Math.PI))); pr.push(pr[0].clone());
        var geo = new T.LatheGeometry(pr, st === 0 ? 24 : 44), m; geo.translate(GROSS.x, y, GROSS.z); fremd(geo, TYP.durch, farbeVon('gross', 'schnitt'), false, R);
      });
      /* Siebplatten: schraege Querwaende mit Poren. Die Poren merken wir uns, der Zucker muss hindurch. */
      function siebplatte(c, y) {
        function kreis(x, z, r, n, um) { var a = [], i; for (i = 0; i < n; i++) a.push(new T.Vector2(x + Math.cos(i / n * ZW) * r, z + Math.sin(i / n * ZW) * r * um)); return a; }
        var R = c.innen, f = new T.Shape(kreis(0, 0, R, [18, 30, 44][st], 1)), poren = [], a, b, x, z, d = 0.082, pr = 0.026, geo, p, m;
        for (a = -4; a <= 4; a++) for (b = -4; b <= 4; b++) { x = (a + b * 0.5) * d; z = b * d * 0.866; if (Math.sqrt(x * x + z * z) + pr < R * 0.93) { f.holes.push(new T.Path(kreis(x, z, pr, [6, 9, 14][st], -1))); poren.push([x, -z]); } }
        geo = new T.ExtrudeGeometry(f, { depth: 0.03, bevelEnabled: false }).rotateX(-Math.PI / 2); p = geo.attributes.position;
        for (m = 0; m < p.count; m++) p.setY(m, p.getY(m) + y + SCHRAEG * p.getZ(m)); geo.translate(c.x, 0, c.z); geo.computeVertexNormals(); fremd(geo, TYP.platte, linear('#dd9673'), true, R * 0.955, c.x); c.poren = poren;
        /* vorn bleibt ein Streifen der Wand stehen, er haelt die Platte */
        var pr2 = [[R * 0.985, -0.02], [R + 0.024, -0.02], [R + 0.024, 0.05], [R * 0.985, 0.05]].map(function (a) { return new T.Vector2(a[0], a[1]); }); pr2.push(pr2[0].clone());
        geo = new T.LatheGeometry(pr2, [10, 16, 24][st], -Math.PI / 2, Math.PI); p = geo.attributes.position; for (m = 0; m < p.count; m++) p.setY(m, p.getY(m) + y + SCHRAEG * p.getZ(m)); geo.translate(c.x, 0, c.z); geo.computeVertexNormals(); fremd(geo, TYP.platte, linear('#c27a5a'), true, R * 2, c.x);
      }
      PLATTE1.forEach(function (y) { siebplatte(SIEB1, y); }); PLATTE2.forEach(function (y) { siebplatte(SIEB2, y); });
      function ei(x, y, z, a, b, c, typ, f) { var s = typ === TYP.kern ? [8, 12, 16][st] : [5, 7, 9][st]; fremd(new T.SphereGeometry(1, s, Math.round(s * 0.7)).scale(a, b, c).translate(x, y, z), typ, f, false, 0.1); }
      var fKern = linear('#7d4a78'), fStaerke = linear('#f4ecd2'), fMito = linear('#8d3f2a'), KERN = null;
      zellen.concat(kamb).forEach(function (c) {
        if (!c.o.inhalt || !c.kammern || Math.abs(c.x) > 2.05) return;
        c.kammern.forEach(function (r, nr) {
          var l = r[1] - r[0], y = (r[0] + r[1]) / 2, m, e = c.innen; if (l < 0.5 || y < -2.5 || y > 1.95) return;
          if (c.art === 'kambium') { ei(c.x, y + 0.16 * Math.sin(c.x * 40), -0.01, 0.026, 0.12, Math.min(0.05, c.tief * 0.75 - 0.01), TYP.kern, fKern); return; }
          if (c.art === 'geleit') { ei(c.x, y + 0.12, -0.01, e * 0.62, 0.115, Math.min(e * 0.62, c.tief * 0.8 - 0.01), TYP.kern, fKern); if (c === GEL1 && Math.abs(y) < 0.5) KERN = y + 0.12; for (m = 0; m < [3, 8, 9][st]; m++) ei(c.x + (samen() - 0.5) * e * 0.9, r[0] + 0.1 + (l - 0.2) * ((m + samen() * 0.6) / [3, 8, 9][st]), -0.012 - samen() * 0.03, 0.013, 0.027, 0.013, TYP.mito, fMito); return; }
          ei(c.x + e * 0.25, y + l * 0.16, -0.02, 0.052, 0.058, Math.min(0.05, c.tief * 0.8 - 0.02), TYP.kern, fKern);
          if (c.art === 'parenchym') for (m = 0; m < [4, 8, 8][st]; m++) ei(c.x + (samen() - 0.5) * e * 1.1, r[0] + 0.07 + samen() * l * 0.42, -0.02 - samen() * 0.05, 0.026 + 0.012 * samen(), 0.022 + 0.008 * samen(), 0.024, TYP.staerke, fStaerke);
        });
      });
      if (KERN === null) KERN = 0.2;

      var geoW = new T.BufferGeometry(); geoW.setAttribute('position', new T.Float32BufferAttribute(P, 3)); geoW.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); geoW.setAttribute('aFarbe', new T.Float32BufferAttribute(C, 3)); geoW.setAttribute('aMerk', new T.Float32BufferAttribute(MK, 4)); geoW.setAttribute('aFrei', new T.Float32BufferAttribute(FR, 1)); geoW.setIndex(X);

      /* ---------- 4 · Rauschbild und Schatter ---------- */
      function rauschbild(B) {
        var d = new Uint8Array(B * B * 4), lagen = [[5, 3], [16, 3], [B / 4, 1], [B / 2, 1]], k, o, a, x, y, m, f, sum, v, fx, fy, xi, yi, h = function (x, y, s) { var n = Math.imul(x + 1009, 374761393) + Math.imul(y + 2503, 668265263) + Math.imul(s + 17, 1274126177) | 0; n = Math.imul(n ^ n >>> 13, 1274126177); n = Math.imul(n ^ n >>> 15, 1597334677); return ((n ^ n >>> 16) >>> 0) / 4294967296; };
        for (k = 0; k < 4; k++) for (y = 0; y < B; y++) for (x = 0; x < B; x++) { v = 0; sum = 0; a = 0.5; f = lagen[k][0]; for (o = 0; o < lagen[k][1]; o++) { fx = x / B * f; fy = y / B * f; xi = Math.floor(fx); yi = Math.floor(fy); fx -= xi; fy -= yi; fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy); m = h(xi, yi, k * 7 + o) * (1 - fx) + h((xi + 1) % f, yi, k * 7 + o) * fx; v += a * (m + (h(xi, (yi + 1) % f, k * 7 + o) * (1 - fx) + h((xi + 1) % f, (yi + 1) % f, k * 7 + o) * fx - m) * fy); sum += a; a *= 0.5; f *= 2; } d[(y * B + x) * 4 + k] = v / sum * 255; }
        var t = new T.DataTexture(d, B, B, T.RGBAFormat); t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
      }
      var rausch = rauschbild(128), xWand = GROSS.x + weite(vieleck(GROSS, 0), GROSS.x, GROSS.z, 0), TUEPFEL = [0.74, 0.96, 1.18];
      var u = {
        uZ: U(0), uY: U(M.deckel), uRausch: U(rausch), uGrund: U(new T.Color('#0a1814')), uTeil: U(-1), uAn: U(0), uPuls: U(0), uNass: U(1),
        uRand: U(new T.Vector4(-1.62, -2.0, -1.2, -1.72)), uTief: U(new T.Vector4(-2.0, -2.85, 2.0, 2.45)), uTuepfel: U(new T.Vector4(xWand, TUEPFEL[0], TUEPFEL[1], TUEPFEL[2]))
      };
      var KOPF = 'uniform float uZ, uY, uTeil, uAn, uPuls, uNass; uniform vec4 uRand, uTief, uTuepfel;\nvarying vec3 gsM, gsS, gsC, gsNv, gsNo; varying vec4 gsT; varying float gsFrei;';
      var wandMat = st === 0 ? new T.MeshLambertMaterial({ color: 0xffffff, side: T.DoubleSide }) : new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.7, metalness: 0, side: T.DoubleSide });
      if (wandMat.isMeshStandardMaterial) wandMat.envMapIntensity = 0.6;
      wandMat.extensions = { derivatives: true };
      wandMat.onBeforeCompile = function (sh) {
        for (var n in u) sh.uniforms[n] = u[n];
        sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\n' + KOPF + '\nattribute vec3 aFarbe; attribute vec4 aMerk; attribute float aFrei;')
          .replace('#include <begin_vertex>', ['#include <begin_vertex>', 'gsM = position; gsC = aFarbe; gsT = aMerk; gsFrei = aFrei;',
            'gsS = position + modelViewMatrix[3].xyz * mat3(modelViewMatrix);',                                         // Strahl vom Auge zur Ecke, im Raum des Modells
            'gsNv = mat3(modelViewMatrix)[2]; gsNo = mat3(modelViewMatrix)[1];'].join('\n'));
        sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\n' + KOPF + '\n' + [
          'uniform sampler2D uRausch; uniform vec3 uGrund;',
          /* Hoftuepfel im Raster: 1 = Hof, darin der schmale Porus */
          'vec3 gsSchnitt(float v){ v = floor(v + 0.5); vec3 c = vec3(floor(v / 65536.0), floor(mod(v, 65536.0) / 256.0), mod(v, 256.0)) / 255.0; return c * c; }',
          'float gsZahl(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }',
          'vec2 gsHof(vec2 p){ float z = floor(p.y / 0.074), sx = p.x + 0.5 * mod(z, 2.0); vec2 id = vec2(floor(sx), z), f = vec2(fract(sx), fract(p.y / 0.074)) - 0.5; float q = gsZahl(id), g = (0.82 + 0.25 * gsZahl(id + 7.0)) * step(0.1, q) * step(0.36, texture2D(uRausch, id * vec2(0.021, 0.017)).r); f += (vec2(q, gsZahl(id + 3.0)) - 0.5) * 0.12; if (g < 0.1) return vec2(0.0);',
          '  float d = length(f / vec2(0.42, 0.36)) / g, e = length(f / vec2(0.23, 0.085)) / g; return vec2(1.0 - smoothstep(0.7, 1.0, d), 1.0 - smoothstep(0.6, 1.0, e)); }',
          /* Siebfelder in der Laengswand der Siebroehre: ovale Gruppen feiner Poren; x = Feld, y = Pore */
          'vec2 gsFeld(vec2 p){ float z = floor(p.y / 0.21), sx = p.x + 0.5 * mod(z, 2.0); vec2 id = vec2(floor(sx), z), f = vec2(fract(sx), fract(p.y / 0.21)) - 0.5; if (gsZahl(id + 1.7) < 0.5) return vec2(0.0); f += (vec2(gsZahl(id + 3.0), gsZahl(id + 5.0)) - 0.5) * vec2(0.12, 0.24);',
          '  float a = 1.0 - smoothstep(0.72, 1.0, length(f / vec2(0.36, 0.28))); vec2 m = f * vec2(0.1, 0.21) / 0.0135; m.x += 0.5 * mod(floor(m.y), 2.0); return vec2(a, 1.0 - smoothstep(0.2, 0.36, length(fract(m) - 0.5))); }',
          'float gsHoehe(vec2 p, float typ){ if (typ < 2.5) { vec2 h = gsHof(p); return h.x * 0.012 - h.y * 0.018; } return 0.0; }'
        ].join('\n')).replace('#include <color_fragment>', [
          'bool gsWeg = gsM.y > uY || (gsFrei < 0.5 && gsM.z > uZ);',                                                          // weggeworfen wird erst am Schluss: H.wirfWeg sagt, warum
          'if (gsFrei > 0.5 && gsM.z < uZ && length(vec2(gsM.x - gsT.y, gsM.z)) > gsT.z) gsWeg = true;',                       // was in der Wand steckt, sieht man nicht
          'float typ = floor(gsT.x + 0.5), gsRau = 0.72, gsOff = 1.0; vec3 gsGlut = vec3(0.0), E = gsM; bool kappe = !gl_FrontFacing, oben = false; vec3 gsF, gsEin;',
          /* Schnittflaeche: Wo tritt der Blick in den Block ein? */
          '{ vec3 A0 = gsM - gsS; float tz = gsFrei < 0.5 && A0.z > uZ ? (uZ - A0.z) / gsS.z : 0.0, ty = A0.y > uY ? (uY - A0.y) / gsS.y : 0.0; gsEin = max(ty, tz) > 0.0 && gsFrei < 0.5 ? A0 + gsS * max(ty, tz) : gsM; if (kappe) { oben = ty > tz; E = gsFrei < 0.5 ? gsEin : A0 + gsS * ty; } }',
          /* Tritt der Blick neben dem Hohlraum ein, liegt dessen Rueckwand hinter der Schnittflaeche. An der Kante, wo beide gleich tief sind, bliebe sonst ein haarfeiner Riss. */
          'if (!kappe && gsT.z > 0.0 && gsFrei < 0.5 && (typ < 6.5 || typ == 9.0) && length(gsEin.xz - gsC.yz) > gsT.z * 1.002) gsWeg = true;',
          'vec2 gsE = oben ? E.xz : (kappe ? E.xy : gsT.z <= 0.0 || typ > 6.5 ? vec2(E.x + E.z, E.y) : vec2(gsT.y * 0.1, gsM.y)); vec4 rA = texture2D(uRausch, gsE * 0.7), rB = texture2D(uRausch, gsE * 2.9);',
          'if (kappe) {',
          '  gsF = gsSchnitt(gsT.w) * (0.84 + 0.2 * rA.g + 0.12 * rB.b); gsRau = 0.8;',
          /* Tuepfel im Profil: auf der Seite des Gefaesses ein ueberwoelbter Hof mit engem Porus, auf der Seite der lebenden Zelle eine einfache, gleich weite Oeffnung, dazwischen die duenne Schliesshaut */
          '  if (typ > 1.5 && typ < 3.5 && (oben ? uZ > 0.4 : uZ < 0.05)) { float dx = abs(E.x - uTuepfel.x), dy = oben ? min(abs(E.z), abs(abs(E.z) - 0.078)) : min(min(abs(E.y - uTuepfel.y), abs(E.y - uTuepfel.z)), abs(E.y - uTuepfel.w)); float ho = max(0.036 * sqrt(max(0.0, 1.0 - dx / 0.034)), 0.0085 * step(dx, 0.075)); if (E.x > uTuepfel.x) ho = 0.03 * step(dx, 0.075); float im = (1.0 - smoothstep(ho - 0.0025, ho + 0.0015, dy)) * step(dx, 0.075), sh = 1.0 - smoothstep(0.002, 0.0035, dx); gsF = mix(gsF, mix(vec3(0.035, 0.13, 0.2), vec3(0.75, 0.55, 0.3), sh), im); }',
          '  if (typ > 9.5) gsF = gsSchnitt(gsC.x) * (0.9 + 0.35 * rB.g);',
          '} else {',
          '  gsF = gsSchnitt(gsC.x) * (0.8 + 0.3 * rA.g + 0.14 * rB.b);',
          '  if (typ > 1.5 && typ < 2.5 && gsT.z > 0.0) { vec2 h = gsHof(vec2(gsT.y, gsM.y)); gsF *= 1.0 + 0.22 * h.x; gsF = mix(gsF, vec3(0.05, 0.07, 0.07), h.y * 0.8); gsRau = 0.45; }',
          '  else if (typ < 0.5) { gsF *= 0.86 + 0.3 * texture2D(uRausch, vec2(gsT.y * 0.5, gsM.y * 0.12)).a; }',
          '  else if (typ > 0.5 && typ < 1.5) gsRau = 0.4;',
          '  else if (typ > 4.5 && typ < 5.5) { vec2 sp = vec2(gsT.y, gsM.y), sw = fwidth(sp), sf = gsFeld(sp); float nah = 1.0 - smoothstep(0.003, 0.009, max(sw.x * 0.1, sw.y)); gsF *= 1.0 + sf.x * (0.1 - 0.52 * mix(0.3, sf.y, nah)); gsRau = 0.38; }',
          '  else if (typ > 2.5 && typ < 6.5) { gsF *= 0.72 + 0.6 * rB.g; gsRau = 0.5; }',
          '  else if (typ > 9.5) { gsF *= 0.85 + 0.4 * rB.g; gsRau = 0.45; }',
          '  else if (typ > 8.5) { gsF *= vec3(0.95, 0.86, 0.74); gsRau = 0.5; }',
          '  if (gsT.z <= 0.0) gsF *= 0.4;',                                                                                  // Fuge zwischen zwei Zellen
          '}',
          /* Rand der Oeffnung: Die Ecken laufen weich in die Schnittflaeche aus */
          'float gsRand = !kappe && gsT.z > 0.0 && gsFrei < 0.5 && (typ < 0.5 || typ > 2.5 && typ < 4.5 || typ > 5.5 && typ < 6.5) ? smoothstep(0.86, 1.0, length(gsEin.xz - gsC.yz) / gsT.z) : 0.0; gsF = mix(gsF, gsSchnitt(gsT.w) * 0.8, gsRand);',
          /* Licht faellt nur durch die Schnitte hinein: tief in der Roehre wird es dunkler */
          'if (!kappe && gsT.z > 0.0 && typ < 6.5) { float rr = gsT.z, a1 = 1.0 / (1.0 + 0.55 * pow(max(uZ - gsM.z, 0.0) / rr, 2.0)), a2 = 1.0 / (1.0 + 0.14 * pow(max(uY - gsM.y, 0.0) / rr, 2.0)); if (uZ > 0.05) a1 *= 1.0 - smoothstep(0.05, 0.3, uZ); gsOff = mix(0.2 + 0.8 * max(a1, a2), 1.0, gsRand); gsGlut = gsF * 0.06; }',
          'if (!kappe && typ > 0.5 && typ < 2.5) gsF = mix(gsF, gsF * vec3(0.55, 0.8, 1.0) + vec3(0.0, 0.01, 0.03), (0.1 + 0.5 * (1.0 - gsOff)) * uNass);',                 // das Gefaess ist voll Wasser
          /* Hervorheben: gewaehltes Gewebe hell, der Rest tritt zurueck */
          'if (uTeil > -0.5) { float m = 0.0; if (uTeil < 0.5) m = 0.0; else if (uTeil < 1.5) m = typ == 2.0 || typ == 9.0 ? 1.0 : 0.0; else if (uTeil < 2.5) m = typ == 8.0 || typ == 1.0 ? 1.0 : 0.0; else if (uTeil < 3.5) m = typ == 2.0 || typ == 3.0 && gsM.x < 0.6 ? 0.8 : 0.0; else if (uTeil < 4.5) m = typ == 9.0 ? 1.0 : 0.0;',
          '  else if (uTeil < 5.5) m = typ == 5.0 || typ == 7.0 ? 1.0 : 0.0; else if (uTeil < 6.5) m = typ == 7.0 ? 1.0 : 0.0; else if (uTeil < 7.5) m = (typ == 6.0 || typ > 9.5 && gsM.x > 1.0) ? 1.0 : 0.0; else if (uTeil < 8.5) m = typ == 4.0 || typ == 10.0 && gsM.x > 0.602 && gsM.x < 0.86 ? 1.0 : 0.0; else if (uTeil < 9.5) m = typ == 0.0 ? 1.0 : 0.0; else if (uTeil > 10.5) m = typ == 1.0 || typ == 2.0 || typ == 8.0 || typ == 9.0 ? 0.6 : 0.0; else m = (typ == 3.0 || typ > 9.5) && gsM.x < 0.6 ? 1.0 : 0.0;',
          '  gsF = mix(gsF, mix(vec3(dot(gsF, vec3(0.3, 0.55, 0.15))), gsF, 0.45) * vec3(0.3, 0.34, 0.33), uAn * (1.0 - m)); gsGlut = gsGlut * (1.0 - 0.7 * uAn * (1.0 - m)) + gsF * m * uAn * (0.1 + 0.2 * uPuls); }',
          /* An den Seiten, hinten und unten laeuft der Block ins Dunkle aus */
          'float gsA = smoothstep(uRand.y, uRand.x, gsEin.x) * (1.0 - smoothstep(uTief.z, uTief.w, gsEin.x)) * smoothstep(uRand.w, uRand.z, gsEin.z) * smoothstep(uTief.y, uTief.x, gsEin.y);',
          'diffuseColor.rgb = gsF;'
        ].join('\n'))
          .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = gsRau;')
          .replace('#include <normal_fragment_maps>', [
            'if (kappe) normal = normalize(oben ? gsNo : gsNv);',
            'else if (typ > 1.5 && typ < 2.5 && gsT.z > 0.0) { vec2 hp = vec2(gsT.y, gsM.y); float h0 = gsHoehe(hp, typ), hx = gsHoehe(hp + dFdx(hp), typ) - h0, hy = gsHoehe(hp + dFdy(hp), typ) - h0;',
            '  vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition), qx = cross(sy, normal), qy = cross(normal, sx); float de = dot(sx, qx); vec3 gr = sign(de) * (hx * qx + hy * qy); normal = normalize(abs(de) * normal - gr); }'
          ].join('\n'))
          .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += gsGlut;')
          .replace('#include <aomap_fragment>', st === 0
            ? 'if (kappe) { reflectedLight.directDiffuse = gsF * (oben ? 1.4 : 0.56); reflectedLight.indirectDiffuse = gsF * 0.2; } reflectedLight.indirectDiffuse *= gsOff; reflectedLight.directDiffuse *= gsOff;'
            : 'reflectedLight.indirectDiffuse *= gsOff; reflectedLight.directDiffuse *= 0.25 + 0.75 * gsOff; reflectedLight.indirectSpecular *= gsOff; reflectedLight.directSpecular *= gsOff;')
          .replace('#include <dithering_fragment>', '#include <dithering_fragment>\nif (gsWeg) discard;\nif (gsA < 0.999) { float gsN = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))); if (gsA < 0.14 && gsA / 0.14 < gsN * 0.98 + 0.02) discard; gl_FragColor.rgb = mix(uGrund, gl_FragColor.rgb, smoothstep(0.1, 1.0, gsA)); }');
      };
      wandMat.customProgramCacheKey = function () { return 'leitung' + st; };

      var modell = new T.Group(); g.add(modell);
      var wand = new T.Mesh(geoW, wandMat); wand.frustumCulled = false; modell.add(wand);

      /* ---------- 5 · Glas: Die zwei schmalen Gefaesse bleiben vorn ganz, man sieht hindurch ---------- */
      function flicke(m, name, fn) {
        var alt = m.onBeforeCompile, vor = m.userData.gsFlick || ''; m.userData.gsFlick = vor + '|' + name;
        m.onBeforeCompile = function (sh, r) { if (vor) alt.call(m, sh, r); fn(sh); }; m.customProgramCacheKey = function () { return m.userData.gsFlick; };
      }
      function oberKante(sh) {
        sh.uniforms.uY = u.uY; sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying float gsHo;').replace('#include <begin_vertex>', '#include <begin_vertex>\ngsHo = position.y;');
        sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float gsHo; uniform float uY;').replace('#include <dithering_fragment>', '#include <dithering_fragment>\nif (gsHo > uY) discard; gl_FragColor.a *= smoothstep(-2.7, -1.9, gsHo);');
      }
      var glasMat = H.glas({ farbe: '#9fd2ee', durchsicht: 0.84, rand: 0.5, rau: 0.15 }); flicke(glasMat, 'le-glas', oberKante);
      var glas = new T.Mesh(H.zusammen([RING, SCHRAUBE].map(function (c) { return new T.CylinderGeometry(c.innen + 0.012, c.innen + 0.012, 4.95, st === 0 ? 10 : 20, 1, true, -Math.PI / 2, Math.PI).translate(c.x, -0.4, c.z); })), glasMat);
      glas.renderOrder = 7; glas.frustumCulled = false; modell.add(glas); var glasVoll = glasMat.opacity;

      /* ---------- 6 · Wasserfaeden: Molekuele haengen aneinander und ruecken gemeinsam nach oben ---------- */
      function satt(m, stoff, k) { var f = linear(H.farbe[stoff]); m.material.emissive.copy(f).multiplyScalar(k); m.material.color.copy(f).multiplyScalar(0.6); }                // Farbe wie am Knopf
      function inDerNaeheKlein(sh) { sh.vertexShader = sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n#ifdef USE_INSTANCING\ntransformed *= clamp(pow(length((modelViewMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz) / 14.0, 0.35), 0.45, 1.05);\n#endif'); }
      var KETTEN = [[GROSS.x - 0.22, -0.12, 0], [GROSS.x + 0.02, -0.06, 0.4], [GROSS.x + 0.25, -0.13, 0.75], [GROSS.x - 0.1, -0.27, 0.2], [GROSS.x + 0.13, -0.29, 0.6], [SCHRAUBE.x, 0.02, 0.35], [RING.x, 0.02, 0.8]];
      if (st === 0) KETTEN.splice(3, 2);
      var ABST = st === 0 ? 0.25 : 0.2, JE = Math.ceil(5.8 / ABST), KN = KETTEN.length * JE, wasser = H.teilchen('wasser', KN, { groesse: 0.07 }); flicke(wasser.material, 'nah', inDerNaeheKlein); satt(wasser, 'wasser', 1.7); modell.add(wasser);
      var brMat = new T.MeshBasicMaterial({ color: linear('#bfe6ff'), transparent: true, opacity: 0.85, depthWrite: false }), bruecken; flicke(brMat, 'le-bruecke', function (sh) {
        sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying float gsHb;').replace('#include <begin_vertex>', '#include <begin_vertex>\ngsHb = position.y;\n#ifdef USE_INSTANCING\ntransformed.xz *= clamp(pow(length((modelViewMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz) / 14.0, 0.7), 0.2, 1.05);\n#endif');
        sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float gsHb;').replace('#include <color_fragment>', 'if (fract(gsHb * 5.0 + 0.25) > 0.56) discard;');
      }); bruecken = new T.InstancedMesh(new T.CylinderGeometry(0.0085, 0.0085, 1, 5, 1, true), brMat, KN); bruecken.frustumCulled = false; bruecken.renderOrder = 6; bruecken.instanceMatrix.setUsage(T.DynamicDrawUsage); modell.add(bruecken);
      var bm = new T.Matrix4(), bq = new T.Quaternion(), bp = V(0, 0, 0), bs = V(1, 1, 1), auf = V(0, 1, 0), ri = V(0, 0, 0), p1 = V(0, 0, 0), p2 = V(0, 0, 0);
      var F = { weg: 0, tempo: 0.3, tempoZiel: 0.3, welle: 0.012, welleZiel: 0.012, hell: 1, hellZiel: 1 };
      function hash(n) { var s = Math.sin(n * 12.9898) * 43758.5453; return s - Math.floor(s); }
      function faden(ke, y, t, v) {                                                     // Ort eines Molekuels; die Wellen haengen am Wasser, nicht am Raum
        var e = y - F.weg + ke[2] * 7, eng = ke[0] < -0.7 ? 0.55 : 1; return v.set(ke[0] + (Math.sin(e * 2.3 + ke[2] * 9) * F.welle * 1.6 + Math.sin(e * 5.1 + t * 0.7) * F.welle * 0.7) * eng, y, ke[1] + Math.cos(e * 2.9 + ke[2] * 5) * F.welle * 1.2 * eng);
      }
      /* Die Wassersaeule selbst: ein Hauch Blau im offenen Gefaess, darin Schlieren, die mit dem Faden steigen */
      var uW = { uZ: u.uZ, uRand: u.uRand, uTief: u.uTief, uRausch: u.uRausch, uWeg: U(0), uKraft: U(1), uR: U(GROSS.innen), uYo: U(M.deckel) };
      function saeulenMat(oben) {
        return new T.ShaderMaterial({ uniforms: uW, transparent: true, depthWrite: false, side: T.DoubleSide, vertexShader: 'varying vec2 gsP, gsZ; void main(){ gsZ = position.xz; gsP = ' + (oben ? '(uv - 0.5) * 2.0' : 'position.xy') + '; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
          fragmentShader: 'uniform sampler2D uRausch; uniform float uWeg, uKraft, uR, uYo, uZ; uniform vec4 uRand, uTief; varying vec2 gsP, gsZ; void main(){ ' + (oben
            ? 'if (gsZ.y > uZ) discard; float r = length(gsP); float a = 0.3 + 0.35 * smoothstep(0.7, 1.0, r); a *= smoothstep(uRand.y, uRand.x, gsZ.x) * (1.0 - smoothstep(uTief.z, uTief.w, gsZ.x)) * smoothstep(uRand.w, uRand.z, gsZ.y); vec3 c = vec3(0.33, 0.66, 0.86) + 0.2 * smoothstep(0.86, 0.97, r);'
            : 'float r = abs(gsP.x) / uR; float s = texture2D(uRausch, vec2(gsP.x * 0.9, (gsP.y - uWeg) * 0.16)).r, f = texture2D(uRausch, vec2(gsP.x * 2.3 + 0.4, (gsP.y - uWeg) * 0.3)).g; float a = 0.13 + 0.24 * smoothstep(0.5, 0.75, s) * (0.6 + 0.6 * f) + 0.3 * smoothstep(0.72, 1.0, r); a *= smoothstep(-2.8, -2.0, gsP.y); vec3 c = vec3(0.3, 0.62, 0.84) + 0.3 * smoothstep(0.55, 0.8, s) * f; if (gsP.y > uYo) discard;') +
            ' gl_FragColor = vec4(c, a * uKraft); }' });
      }
      var fl = [], stufenG = bauch(DURCH, 0.07), saeuleG = new T.BufferGeometry(), sx = [];
      stufenG.forEach(function (a, k) { fl.push(-GROSS.innen * a[1], a[0], 0, GROSS.innen * a[1], a[0], 0); if (k) sx.push(2 * k - 2, 2 * k - 1, 2 * k + 1, 2 * k - 2, 2 * k + 1, 2 * k); });
      saeuleG.setAttribute('position', new T.Float32BufferAttribute(fl, 3)); saeuleG.setIndex(sx);
      var koerper = new T.Mesh(saeuleG, saeulenMat(false)); koerper.position.set(GROSS.x, 0, 0.002); koerper.renderOrder = 4; koerper.frustumCulled = false; modell.add(koerper);
      var sp = [], su = [], si = [], spiegelG = new T.BufferGeometry(), sn = st === 0 ? 18 : 36;                             // oben: der Wasserspiegel in jedem Gefaess
      zellen.forEach(function (c) { if (!c.innen || (c.art !== 'gross' && c.art !== 'ring')) return; var b = sp.length / 3, a, x, z; sp.push(c.x, 0, c.z); su.push(0.5, 0.5); for (a = 0; a <= sn; a++) { x = Math.cos(a / sn * ZW); z = Math.sin(a / sn * ZW); sp.push(c.x + x * c.innen, 0, c.z + z * c.innen); su.push(0.5 + 0.5 * x, 0.5 + 0.5 * z); if (a) si.push(b, b + a + 1, b + a); } });
      spiegelG.setAttribute('position', new T.Float32BufferAttribute(sp, 3)); spiegelG.setAttribute('uv', new T.Float32BufferAttribute(su, 2)); spiegelG.setIndex(si);
      var spiegel = new T.Mesh(spiegelG, saeulenMat(true)); spiegel.renderOrder = 4; spiegel.frustumCulled = false; modell.add(spiegel);
      function wasserTakt(dt, t) {
        var a, m, ke, y, o, id, gr, l, stueck, oben = u.uY.value, unten = -2.75; F.weg += dt * H.tempoFaktor * F.tempo; o = F.weg / ABST; stueck = Math.floor(o); o -= stueck;
        for (a = 0; a < KETTEN.length; a++) { ke = KETTEN[a]; for (m = 0; m < JE; m++) {
          y = unten + (m + o + ke[2]) * ABST; id = m - stueck; faden(ke, y, t, p1); gr = klemm((y - unten) / 0.7, 0, 1) * klemm((oben + 0.85 - y) / 0.6, 0, 1);
          wasser.setze(a * JE + m, p1.x, p1.y, p1.z, gr, hash(id * 3.7 + a) * 6.28 + t * 0.15);
          faden(ke, y + ABST, t, p2); ri.copy(p2).sub(p1); l = ri.length(); bq.setFromUnitVectors(auf, ri.multiplyScalar(1 / l)); bp.copy(p1).add(p2).multiplyScalar(0.5); bs.set(gr * wasser.mass, l * (gr > 0.02 ? 1 : 0), gr * wasser.mass); bm.compose(bp, bq, bs); bm.toArray(bruecken.instanceMatrix.array, (a * JE + m) * 16);
        } }
        wasser.fertig(); bruecken.instanceMatrix.needsUpdate = true; uW.uWeg.value = F.weg % 200;
      }

      /* ---------- 7 · Weitere Stroeme mit eigenen Bahnen ---------- */
      function zug(stoff, anzahl, groesse, tempo, bahn) {
        anzahl = Math.max(4, Math.round(anzahl * q.teilchen)); var m = H.teilchen(stoff, anzahl, { groesse: groesse }), uu = new Float32Array(anzahl), ph = new Float32Array(anzahl), si = new Float32Array(anzahl), gr = new Float32Array(anzahl), rn = H.zufall(anzahl * 7 + stoff.length), n, zeit = 0, p = V(0, 0, 0); flicke(m.material, 'nah', inDerNaeheKlein); satt(m, stoff, stoff === 'zucker' ? 2.0 : 1.7);
        for (n = 0; n < anzahl; n++) { uu[n] = (n * 0.61803398875 + rn() * 0.05) % 1; ph[n] = rn() * 6.28; gr[n] = 0.88 + rn() * 0.24; }
        return { objekt: m, stoff: stoff, staerke: 1, tempo: tempo, daempfe: function (k) { m.daempfe(k); }, betone: function (an) { m.betone(an); }, takt: function (dt) {
          var f = H.tempoFaktor, anteil = this.staerke * H.dichte, nach = 1 - Math.exp(-dt * 3), n, g; zeit += dt * f;
          for (n = 0; n < anzahl; n++) { uu[n] += dt * f * this.tempo * (0.92 + 0.16 * gr[n]); if (uu[n] >= 1) uu[n] -= 1; si[n] += ((n / anzahl < anteil ? 1 : 0) - si[n]) * nach; g = bahn(n, uu[n], p, zeit + ph[n]) * si[n] * gr[n]; m.setze(n, p.x, p.y, p.z, g, zeit * 0.7 + ph[n]); }
          m.fertig();
        } };
      }
      function blende(x, a, b) { return x < a ? x / a : x > 1 - b ? (1 - x) / b : 1; }
      /** Durch die Siebroehre: zwischen den Platten frei, an jeder Platte durch eine Pore. */
      function siebBahn(c, platten, n, y, t, p) {
        var a = (n * 2.399963) % ZW, r = c.innen * 0.62 * Math.sqrt((n * 0.7548777) % 1), x = Math.cos(a) * r + Math.sin(t * 0.9) * 0.018, z = -Math.abs(Math.sin(a) * r) * 0.75 - 0.03 + Math.cos(t * 0.8) * 0.015, k, d, w = 0, g = 1, po;
        for (k = 0; k < platten.length; k++) { po = c.poren[(n * 5 + k * 3) % c.poren.length]; if (po[1] > 0.03) po = c.poren[(n * 5 + k * 3 + 7) % c.poren.length]; d = (y - platten[k] - SCHRAEG * po[1]) / 0.13; w = Math.exp(-d * d); if (w > 0.01) { x += (po[0] - x) * w; z += (po[1] - z) * w; g = Math.min(g, 1 - 0.62 * w); } }
        p.set(c.x + x, y, c.z + z); return g;
      }
      function hoehenlage(s, ab) { var o = u.uY.value + 0.25; return ab ? o - s * (o + 2.7) : -2.7 + s * (o + 2.7); }
      var sZucker = zug('zucker', 46, 0.058, 0.055, function (n, s, p, t) { return siebBahn(SIEB1, PLATTE1, n, hoehenlage(s, true), t, p) * blende(s, 0.07, 0.12); });
      var sZucker2 = zug('zucker', 26, 0.054, 0.04, function (n, s, p, t) { return siebBahn(SIEB2, PLATTE2, n, hoehenlage(s, false), t, p) * blende(s, 0.12, 0.07); });
      var sWasserS = zug('wasser', 20, 0.034, 0.055, function (n, s, p, t) { return siebBahn(SIEB1, PLATTE1, n * 3 + 1, hoehenlage(s, true), t, p) * blende(s, 0.07, 0.12); });
      /* Mineralstoffe reisen mit dem Wasser */
      var sMineral = zug('mineral', 36, 0.036, 0.055, function (n, s, p, t) {
        var ke = KETTEN[n % 9 < 7 ? n % (st === 0 ? 3 : 5) : KETTEN.length - 1 - n % 2], eng = ke[0] < -0.7 ? 0.35 : 1, y = hoehenlage(s, false); p.set(ke[0] + 0.085 * eng * Math.sin(n * 2.4 + t * 0.2), y, ke[1] + 0.05 * eng * Math.cos(n * 1.7)); return blende(s, 0.12, 0.07);
      });
      /* Durch die Tuepfel geht Wasser auch zur Seite, hier in eine Zelle des Holzparenchyms */
      var sSeite = zug('wasser', 14, 0.03, 0.12, function (n, s, p, t) {
        var y = TUEPFEL[n % 3], e = klemm((s - 0.25) / 0.5, 0, 1), x = xWand - 0.24 + 0.34 * s; p.set(x, y + (n % 2 ? 1 : -1) * 0.075 * Math.pow(Math.abs(s - 0.68) / 0.68, 1.4) + 0.004 * Math.sin(t * 2), 0.018); void e; return blende(s, 0.25, 0.22) * (u.uY.value > y + 0.06 && u.uZ.value < 0.05 ? 1 : 0);
      });
      var stroeme = [sZucker, sZucker2, sWasserS, sMineral, sSeite, { objekt: wasser, stoff: 'wasser', daempfe: function (k) { wasser.daempfe(k); brMat.opacity = 0.85 * (0.08 + 0.92 * k); uW.uKraft.value = 0.15 + 0.85 * k; }, betone: function (an) { wasser.betone(an); } }];
      for (i = 0; i < 5; i++) modell.add(stroeme[i].objekt);

      /* ---------- 8 · Zustand ---------- */
      var Z = { kipp: 0, kippZiel: 0, an: 0, anZiel: 0 };
      function stelle() {
        var k = H.gleiten(Z.kipp); u.uZ.value = M.vornQuer * k; u.uY.value = M.deckel + (M.tiefQuer - M.deckel) * k;
        modell.rotation.set(0.6 * k, 0, 0); modell.position.set(0, 0.36 * k, 0.0); modell.updateMatrix(); modell.updateMatrixWorld(true);
        koerper.visible = k < 0.5; spiegel.position.y = u.uY.value - 0.012; uW.uYo.value = u.uY.value; glas.visible = k < 0.6; glasMat.opacity = glasVoll * (1 - klemm(k / 0.55, 0, 1)); 
      }
      function ort(x, y, z) { return function (v) { return v.set(x, y, z).applyMatrix4(modell.matrixWorld); }; }
      /** Im Laengsschnitt gilt der erste Ort und Blick, im Querschnitt der zweite. */
      function lage(l, qu) { return function (v) { var a = Z.kipp > 0.5 ? qu : l; return v.set(a[0], a[1] === null ? u.uY.value : a[1], a[2]).applyMatrix4(modell.matrixWorld); }; }
      var bl = V(0, 0, 0);
      function teil(o, l, qu, bL, bQ) {                                               // bL/bQ = [Abstand, Winkel, Hoehe, dx, dy]
        var b = { auf: [0, 0, 0], abstand: 1, winkel: 0, hoehe: 0 }, f = lage(l, qu); o.ort = f;
        Object.defineProperty(o, 'blick', { enumerable: true, get: function () { var a = Z.kippZiel > 0.5 ? bQ : bL, jetzt = Z.kipp; Z.kipp = Z.kippZiel; stelle(); f(bl); if (jetzt !== Z.kipp) { Z.kipp = jetzt; stelle(); } b.auf[0] = bl.x + (a[3] || 0); b.auf[1] = bl.y + (a[4] || 0); b.auf[2] = bl.z; b.abstand = a[0]; b.winkel = a[1]; b.hoehe = a[2]; return b; } });
        return o;
      }
      stelle();
      var NR = { faden: 0, mineral: 0, gefaess: 1, wand: 2, tuepfel: 3, durchbrechung: 4, siebroehre: 5, siebplatte: 6, geleit: 7, kambium: 8, faser: 9, parenchym: 10 }, WEG = { wasser: 11, mineral: 11, zucker: 5 };
      /** Hell wird das gewaehlte Teil, sonst die Roehren, in denen der gewaehlte Stoff unterwegs ist. */
      function zeige() { var n = NR[Z.teil]; if (n === undefined) n = WEG[Z.stoff]; if (n !== undefined) u.uTeil.value = n; Z.anZiel = NR[Z.teil] !== undefined ? 1 : n !== undefined ? 0.55 : 0; if (!Z.stoff) { sMineral.daempfe(1); sMineral.betone(Z.teil === 'mineral'); } }

      /* ---------- 9 · Mitfahren: Nach einem anderen Schnitt sitzt das gewaehlte Teil woanders. Den Blick rechnet der Kern allein beim Antippen, darum faehrt die Kamera von hier aus nach ---------- */
      var Fa = { an: false, lief: false, zeit: 0, von: [0, 0, 0, 1, 0, 0], nach: [0, 0, 0, 1, 0, 0], kam: { auf: [0, 0, 0], abstand: 1, winkel: 0, hoehe: 0 } }, rueck;
      function fahre() {
        var p, k, b = null, i, d; Fa.an = false; if (!Z.teil || !A._tu || !A._pruef) return;
        p = A._pruef(); k = p.kamera; if (!k || p.modus || p.flug || p.teil !== Z.teil) return;                                  // auf einer Reise fuehrt die Reise
        for (i = 0; i < rueck.teile.length; i++) if (rueck.teile[i].id === Z.teil) b = rueck.teile[i].blick;
        if (!b) return; for (i = 0; i < 3; i++) { Fa.von[i] = k.auf[i]; Fa.nach[i] = b.auf[i]; }
        d = (b.winkel - k.winkel) % 360; if (d > 180) d -= 360; if (d < -180) d += 360;                                            // auf dem kurzen Weg herum
        Fa.von[3] = k.abstand; Fa.von[4] = k.winkel; Fa.von[5] = k.hoehe; Fa.nach[3] = Math.max(b.abstand, rueck.kamera.min * 0.5); Fa.nach[4] = k.winkel + d; Fa.nach[5] = b.hoehe; Fa.zeit = w.ruhig ? 1 : 0; Fa.kam.abstand = Fa.kam.winkel = Fa.kam.hoehe = 0; Fa.lief = false; Fa.an = true;
      }
      function hand() {                                                                // Dreht oder zoomt die Person waehrend der Fahrt, gehoert ihr dieser Teil der Kamera; der Rest faehrt weiter
        var k = A._pruef().kamera, a = Fa.kam, i; if (!k) { Fa.an = false; return; }
        if (Math.abs(k.winkel - a.winkel) > 0.04 || Math.abs(k.hoehe - a.hoehe) > 0.04) a.winkel = a.hoehe = undefined;
        if (Math.abs(k.abstand / a.abstand - 1) > 0.004) a.abstand = undefined;
        for (i = 0; i < 3; i++) if (Math.abs(k.auf[i] - a.auf[i]) > 0.004) Fa.an = false;                                       // verschoben: Die Fahrt ist zu Ende
      }
      function stelleKamera(x, y, z, abstand, winkel, hoehe) {
        var k = Fa.kam; k.auf[0] = x; k.auf[1] = y; k.auf[2] = z; if (k.abstand !== undefined) k.abstand = abstand; if (k.winkel !== undefined) { k.winkel = winkel; k.hoehe = hoehe; }
        A._tu('kamera', k); Fa.lief = true;
      }
      function fahrt(dt) {                                                             // so lange, wie der Schnitt braucht
        var e, a = Fa.von, b = Fa.nach; if (Fa.lief) hand(); if (!Fa.an) return; Fa.zeit = Math.min(1, Fa.zeit + dt / 1.6); e = H.gleiten(Fa.zeit);
        stelleKamera(a[0] + (b[0] - a[0]) * e, a[1] + (b[1] - a[1]) * e, a[2] + (b[2] - a[2]) * e, a[3] + (b[3] - a[3]) * e, a[4] + (b[4] - a[4]) * e, a[5] + (b[5] - a[5]) * e);
        if (Fa.zeit >= 1) Fa.an = false;
      }

      rueck = {
        kamera: { auf: [0.05, 0.1, 0], abstand: 6.2, winkel: -7, hoehe: 25, min: 0.9, max: 9, hoeheMin: 2, hoeheMax: 80, schwenk: 2.4, nebel: [1.4, 3.4] },
        stoffe: ['wasser', 'mineral', 'zucker'],
        teile: [
          teil({ id: 'gefaess', titel: 'le_gefaess', satz: 'le_gefaess_s', mehr: 'le_gefaess_m', rang: 1 }, [GROSS.x + 0.3, 1.32, -0.3], [GROSS.x, null, 0.3], [3.0, -6, 14, -0.25, -0.5], [2.2, 0, 16]),
          teil({ id: 'wand', titel: 'le_wand', satz: 'le_wand_s', mehr: 'le_wand_m', rang: 2 }, [SCHRAUBE.x, 0.55, SCHRAUBE.innen], [SCHRAUBE.x, null, 0], [1.7, -10, 12, -0.25, 0], [1.3, 0, 18]),
          teil({ id: 'tuepfel', titel: 'le_tuepfel', satz: 'le_tuepfel_s', mehr: 'le_tuepfel_m', rang: 3 }, [xWand, TUEPFEL[1], 0], [xWand, null, 0], [0.95, -6, 8], [1.1, 0, 18]),
          teil({ id: 'durchbrechung', titel: 'le_durch', satz: 'le_durch_s', mehr: 'le_durch_m', rang: 2 }, [GROSS.x - 0.32, DURCH[1] + 0.02, -0.2], [GROSS.x - 0.36, DURCH[1] + 0.05, 0.04], [1.9, 4, 34, 0.3, 0], [1.7, 0, 24, 0.36, 0.05]),
          teil({ id: 'faden', titel: 'le_faden', satz: 'le_faden_s', mehr: 'le_faden_m', rang: 1 }, [KETTEN[1][0], 0.95, KETTEN[1][1]], [KETTEN[1][0], null, KETTEN[1][1]], [1.35, -4, 8, 0.02, 0.1], [1.5, 0, 14]),
          teil({ id: 'mineral', titel: 'le_mineral', satz: 'le_mineral_s', mehr: 'le_mineral_m', rang: 3 }, [KETTEN[0][0], -0.62, -0.1], [KETTEN[0][0], null, KETTEN[0][1]], [1.3, -4, 8, 0.15, 0.1], [1.5, 0, 14]),
          teil({ id: 'siebroehre', titel: 'le_sieb', satz: 'le_sieb_s', mehr: 'le_sieb_m', rang: 1, }, [SIEB1.x, -0.55, -0.12], [SIEB1.x, null, 0], [2.3, 6, 14, 0.1, 0.2], [1.7, 0, 16]),
          teil({ id: 'siebplatte', titel: 'le_platte', satz: 'le_platte_s', mehr: 'le_platte_m', rang: 2 }, [SIEB1.x, PLATTE1[1] + 0.02, 0.02], [SIEB1.x, null, 0], [0.95, 0, 30], [1.4, 0, 20]),
          teil({ id: 'geleit', titel: 'le_geleit', satz: 'le_geleit_s', mehr: 'le_geleit_m', rang: 2 }, [GEL1.x, KERN, 0], [GEL1.x, null, 0], [1.2, 4, 10, -0.05, 0], [1.1, 0, 16]),
          teil({ id: 'kambium', titel: 'le_kambium', satz: 'le_kambium_s', mehr: 'le_kambium_m', rang: 1 }, [(M.k0 + M.k1) / 2, -1.2, 0], [(M.k0 + M.k1) / 2, null, 0.35], [1.6, -4, 10, 0, 0.3], [1.6, 0, 18]),
          teil({ id: 'faser', titel: 'le_faser', satz: 'le_faser_s', mehr: 'le_faser_m', rang: 3 }, [-0.66, -0.3, 0], [-0.66, null, -0.01], [1.5, -8, 10], [1.2, 0, 18]),
          teil({ id: 'parenchym', titel: 'le_parenchym', satz: 'le_parenchym_s', mehr: 'le_parenchym_m', rang: 3 }, [PAR.x, 1.1, -0.03], [PAR.x, null, 0], [1.35, -4, 10], [1.2, 0, 18])
        ],
        regler: [
          { id: 'zeit', titel: 'le_r_zeit', art: 'wahl', werte: [{ id: 'tag', titel: 'le_tag' }, { id: 'nacht', titel: 'le_nacht' }], start: 'tag', wechsel: function (x) {
            var n = x === 'nacht'; F.tempoZiel = n ? 0.035 : 0.3; F.welleZiel = n ? 0.05 : 0.012; sSeite.tempo = n ? 0.03 : 0.12; F.hellZiel = n ? 0.62 : 1; w.stimmung(n ? { hell: 0.5, ton: '#8fb0ff' } : { hell: 1 }); if (F.war !== undefined && F.war !== x) w.sag('le_sag_' + x); F.war = x;
          } },
          { id: 'schnitt', titel: 'le_r_schnitt', art: 'wahl', werte: [{ id: 'laengs', titel: 'le_laengs' }, { id: 'quer', titel: 'le_quer' }], start: 'laengs', wechsel: function (x) { if (x === 'quer' && Z.erst !== undefined && !Z.kippZiel) w.sag('le_sag_quer'); Z.kippZiel = x === 'quer' ? 1 : 0; if (Z.erst === undefined) { Z.kipp = Z.kippZiel; Z.erst = 1; stelle(); } fahre(); } }
        ],
        bild: function (dt, t) {
          var n; F.tempo = H.geh(F.tempo, F.tempoZiel, 1.6, dt); F.welle = H.geh(F.welle, F.welleZiel, 1.6, dt); sMineral.tempo = F.tempo / 5.2;
          n = w.ruhig ? 1 : dt / 1.6;                                                  // weniger Bewegung: Der neue Schnitt steht sofort
          if (Z.kipp !== Z.kippZiel) { Z.kipp = Z.kipp < Z.kippZiel ? Math.min(Z.kippZiel, Z.kipp + n) : Math.max(Z.kippZiel, Z.kipp - n); stelle(); }
          if (Fa.an) fahrt(dt);
          Z.an = H.geh(Z.an, Z.anZiel, 4, dt); u.uAn.value = Z.an; u.uPuls.value = 0.5 + 0.5 * Math.sin(t * 2.6); if (Z.an < 0.02 && !Z.anZiel) u.uTeil.value = -1;
          wasserTakt(dt, t); for (n = 0; n < 5; n++) stroeme[n].takt(dt);
        },
        /* Kommt man aus einer anderen Ansicht zurueck, ruft der Kern `folge(null)`, aber nicht `zeigen(null)`: Dann ist kein Teil mehr gewaehlt */
        folge: function (stoff) { if (!stoff && Z.teil && A._pruef && !A._pruef().teil) { Z.teil = null; Fa.an = false; } Z.stoff = stoff; H.folge(stroeme, stoff); zeige(); },
        zeigen: function (id) { Z.teil = id; Fa.an = false; zeige(); },
        weg: function () { rausch.dispose(); }
      };
      return rueck;
    }
  });

  /* ================================================================ Texte (de · fr · it · en · es) */
  A.texte({
    le_titel: { de: 'Die Leitungsbahnen', fr: 'Les tissus conducteurs', it: 'I vasi conduttori', en: 'The transport tissues', es: 'Los vasos conductores' },
    le_satz: {
      de: 'Zwei Arten von Röhren: Tote Gefässe im Holz führen Wasser nach oben, lebende Siebröhren im Bast verteilen den Zucker aus den Blättern.',
      fr: 'Deux sortes de tubes : dans le bois, des vaisseaux morts font monter l’eau ; dans le liber, des tubes criblés vivants distribuent le sucre des feuilles.',
      it: 'Due tipi di tubi: nel legno vasi morti portano l’acqua verso l’alto, nel libro tubi cribrosi vivi distribuiscono lo zucchero delle foglie.',
      en: 'Two kinds of tubes: dead vessels in the wood carry water upwards, living sieve tubes in the inner bark deliver the sugar made in the leaves.',
      es: 'Dos clases de tubos: en la madera, vasos muertos llevan el agua hacia arriba; en el líber, tubos cribosos vivos reparten el azúcar de las hojas.'
    },
    le_mehr: {
      de: 'Der Block ist rund 0,3 Millimeter breit, vorn längs und oben quer aufgeschnitten; die Zellen sind kürzer gezeichnet, als sie sind. Moleküle sind riesig vergrössert und viel zu wenige, Farben und Tempo sind gewählt, damit man etwas erkennt. Ring- und Schraubengefässe entstehen in jungen, wachsenden Teilen, weite Tüpfelgefässe später; hier liegen sie dicht beisammen.',
      fr: 'Le bloc mesure environ 0,3 millimètre de large ; il est ouvert en long devant et en travers en haut, et les cellules sont dessinées plus courtes qu’elles ne le sont. Les molécules sont immensément agrandies et bien trop peu nombreuses, les couleurs et la vitesse sont choisies pour que l’on distingue quelque chose. Les vaisseaux à anneaux et à spirale se forment dans les parties jeunes en croissance, les larges vaisseaux ponctués plus tard ; ici, ils sont tout près les uns des autres.',
      it: 'Il blocco è largo circa 0,3 millimetri, aperto per il lungo davanti e di traverso in alto; le cellule sono disegnate più corte di quanto siano. Le molecole sono enormemente ingrandite e molte meno che nella realtà; colori e velocità sono scelti perché si distingua qualcosa. I vasi ad anelli e a spirale nascono nelle parti giovani in crescita, quelli larghi e punteggiati più tardi; qui stanno vicini.',
      en: 'The block is about 0.3 millimetres wide, cut open lengthwise at the front and crosswise at the top; the cells are drawn shorter than they are. Molecules are hugely enlarged and far too few; colours and speed are chosen so that you can make things out. Ringed and spiral vessels form in young, growing parts, wide pitted ones later; here they lie close together.',
      es: 'El bloque mide unos 0,3 milímetros de ancho; está abierto a lo largo por delante y de través por arriba, y las células están dibujadas más cortas de lo que son. Las moléculas están enormemente ampliadas y son muchas menos que en la realidad; los colores y la velocidad se han elegido para que se distinga algo. Los vasos anillados y espiralados se forman en partes jóvenes en crecimiento, los anchos y punteados más tarde; aquí están muy juntos.'
    },

    le_gefaess: { de: 'Holzgefäss (Trachee)', fr: 'Vaisseau du bois (trachée)', it: 'Vaso legnoso (trachea)', en: 'Xylem vessel', es: 'Vaso leñoso (tráquea)' },
    le_gefaess_s: {
      de: 'Eine lange Röhre aus toten Zellen. Übrig geblieben ist die verholzte Wand, innen strömt Wasser von der Wurzel zu den Blättern.',
      fr: 'Un long tube fait de cellules mortes. Il en reste la paroi lignifiée ; à l’intérieur, l’eau coule de la racine vers les feuilles.',
      it: 'Un lungo tubo fatto di cellule morte. È rimasta la parete lignificata; all’interno l’acqua scorre dalla radice alle foglie.',
      en: 'A long tube made of dead cells. Their woody wall is what remains; inside, water flows from the root to the leaves.',
      es: 'Un largo tubo de células muertas. Queda la pared lignificada; por dentro corre el agua desde la raíz hasta las hojas.'
    },
    le_gefaess_m: {
      de: 'Viele Zellen stehen übereinander und bilden zusammen ein Gefäss. Sobald ihre Wand fertig ist, sterben sie ab und ihr Inhalt verschwindet: So ist der Weg frei. Nadelbäume haben keine Gefässe, bei ihnen leiten schmale, an den Enden geschlossene Zellen (Tracheiden).',
      fr: 'De nombreuses cellules superposées forment ensemble un vaisseau. Dès que leur paroi est achevée, elles meurent et leur contenu disparaît : la voie est libre. Les conifères n’ont pas de vaisseaux ; chez eux, l’eau passe par des cellules étroites, fermées aux extrémités (trachéides).',
      it: 'Molte cellule sovrapposte formano insieme un vaso. Appena la parete è completa muoiono e il loro contenuto scompare: così la via è libera. Le conifere non hanno vasi; in esse conducono cellule strette, chiuse alle estremità (tracheidi).',
      en: 'Many cells stacked on top of each other form one vessel. As soon as their wall is finished they die and their contents disappear, which clears the way. Conifers have no vessels; in them, narrow cells with closed ends (tracheids) carry the water.',
      es: 'Muchas células superpuestas forman juntas un vaso. En cuanto su pared está terminada, mueren y su contenido desaparece: así queda libre el camino. Las coníferas no tienen vasos; en ellas conducen células estrechas y cerradas en los extremos (traqueidas).'
    },
    le_wand: { de: 'Wandverstärkung', fr: 'Renforts de la paroi', it: 'Rinforzi della parete', en: 'Wall thickenings', es: 'Refuerzos de la pared' },
    le_wand_s: {
      de: 'Verholzte Ringe und Schrauben halten schmale, junge Gefässe offen. Ohne sie würde der Sog im Wasser die Röhre zusammendrücken.',
      fr: 'Des anneaux et des spirales lignifiés maintiennent ouverts les jeunes vaisseaux étroits. Sans eux, la tension de l’eau écraserait le tube.',
      it: 'Anelli e spirali lignificati tengono aperti i vasi giovani e stretti. Senza di loro la trazione dell’acqua schiaccerebbe il tubo.',
      en: 'Woody rings and spirals keep narrow young vessels open. Without them, the pull in the water would squeeze the tube shut.',
      es: 'Anillos y espirales lignificados mantienen abiertos los vasos jóvenes y estrechos. Sin ellos, la tensión del agua aplastaría el tubo.'
    },
    le_wand_m: {
      de: 'Im Gefäss herrscht Unterdruck, weil das Wasser von oben gezogen wird. Ringe und Schrauben geben Halt und lassen trotzdem zu, dass sich die Röhre mit dem wachsenden Trieb streckt. Später gebildete Gefässe sind fast ringsum verdickt, bis auf die Tüpfel.',
      fr: 'Dans le vaisseau règne une dépression, car l’eau est tirée d’en haut. Anneaux et spirales donnent de la tenue tout en laissant le tube s’allonger avec la pousse qui grandit. Les vaisseaux formés plus tard sont épaissis presque partout, sauf aux ponctuations.',
      it: 'Nel vaso c’è una depressione, perché l’acqua è tirata dall’alto. Anelli e spirali danno sostegno ma lasciano che il tubo si allunghi con il germoglio che cresce. I vasi formati più tardi sono ispessiti quasi ovunque, tranne che nelle punteggiature.',
      en: 'There is suction (negative pressure) in the vessel because the water is pulled from above. Rings and spirals give support yet let the tube stretch along with the growing shoot. Vessels formed later are thickened almost all over, except at the pits.',
      es: 'En el vaso hay presión negativa, porque el agua es arrastrada desde arriba. Anillos y espirales dan firmeza y aun así permiten que el tubo se alargue con el brote que crece. Los vasos formados después están engrosados casi por completo, salvo en las punteaduras.'
    },
    le_tuepfel: { de: 'Tüpfel', fr: 'Ponctuation', it: 'Punteggiatura', en: 'Pit', es: 'Punteadura' },
    le_tuepfel_s: {
      de: 'Kleine Fenster in der Wand, an denen die dicke Schicht fehlt. Hier gelangt Wasser auch seitwärts weiter, von Röhre zu Röhre und in Zellen daneben.',
      fr: 'De petites fenêtres dans la paroi, où manque la couche épaisse. L’eau y passe aussi latéralement, de tube en tube et vers les cellules voisines.',
      it: 'Piccole finestre nella parete, dove manca lo strato spesso. Qui l’acqua passa anche di lato, da un tubo all’altro e nelle cellule vicine.',
      en: 'Small windows in the wall where the thick layer is missing. Here water can also move sideways, from tube to tube and into neighbouring cells.',
      es: 'Pequeñas ventanas en la pared donde falta la capa gruesa. Por ellas el agua pasa también de lado, de tubo a tubo y a las células vecinas.'
    },
    le_tuepfel_m: {
      de: 'Eine hauchdünne Haut aus der ursprünglichen Zellwand schliesst das Fenster. Sie lässt Wasser durch und hält Luftblasen meist zurück: Reisst in einem Gefäss der Wasserfaden, bleiben die Nachbarn oft verschont. Drei Tüpfel sind hier aufgeschnitten, in der rechten Wand des grossen Gefässes.',
      fr: 'Une membrane très fine, issue de la paroi d’origine, ferme la fenêtre. Elle laisse passer l’eau et retient le plus souvent les bulles d’air : si le filet d’eau se rompt dans un vaisseau, les voisins sont souvent épargnés. Trois ponctuations sont montrées ici en coupe, dans la paroi droite du grand vaisseau.',
      it: 'Una membrana sottilissima, resto della parete originaria, chiude la finestra. Lascia passare l’acqua e di solito trattiene le bolle d’aria: se in un vaso il filo d’acqua si spezza, i vicini spesso si salvano. Tre punteggiature sono qui sezionate, nella parete destra del vaso grande.',
      en: 'A wafer-thin membrane left from the original cell wall closes the window. It lets water through and usually holds back air bubbles: if the water thread snaps in one vessel, its neighbours are often spared. Three pits are cut open here, in the right-hand wall of the large vessel.',
      es: 'Una membrana finísima, resto de la pared original, cierra la ventana. Deja pasar el agua y suele retener las burbujas de aire: si el hilo de agua se rompe en un vaso, los vecinos a menudo se salvan. Aquí hay tres punteaduras cortadas, en la pared derecha del vaso grande.'
    },
    le_durch: { de: 'Durchbrechung', fr: 'Perforation', it: 'Perforazione', en: 'Perforation plate', es: 'Perforación' },
    le_durch_s: {
      de: 'Wo zwei Gefässzellen aneinanderstossen, hat sich die Querwand aufgelöst. Ein schmaler Rand ist geblieben, das Wasser strömt hindurch.',
      fr: 'Là où deux cellules du vaisseau se rejoignent, la cloison s’est dissoute. Il en reste un mince bord ; l’eau passe au travers.',
      it: 'Dove due cellule del vaso si toccano, la parete trasversale si è dissolta. È rimasto un bordo sottile; l’acqua ci passa attraverso.',
      en: 'Where two vessel cells meet, the wall between them has dissolved. A narrow rim remains, and the water streams through.',
      es: 'Donde se unen dos células del vaso, la pared transversal se ha disuelto. Queda un borde estrecho y el agua pasa a través.'
    },
    le_durch_m: {
      de: 'So wird aus vielen kurzen Zellen eine durchgehende Röhre. Bei der Birke bleiben statt eines grossen Lochs schmale Spangen stehen wie die Sprossen einer Leiter, bei der Rotbuche kommt beides vor.',
      fr: 'Ainsi, de nombreuses cellules courtes deviennent un tube continu. Chez le bouleau, il reste à la place d’un grand trou d’étroites barres, comme les barreaux d’une échelle ; chez le hêtre, on trouve les deux.',
      it: 'Così molte cellule corte diventano un tubo continuo. Nella betulla, al posto di un grande foro, restano barre sottili come i pioli di una scala; nel faggio si trovano entrambe le forme.',
      en: 'This turns many short cells into one continuous tube. In birch, narrow bars remain instead of one large hole, like the rungs of a ladder; in beech, both forms occur.',
      es: 'Así, muchas células cortas se convierten en un tubo continuo. En el abedul, en lugar de un gran agujero quedan barras estrechas como los peldaños de una escalera; en el haya se dan ambas formas.'
    },
    le_faden: { de: 'Wasserfaden', fr: 'Filet d’eau', it: 'Filo d’acqua', en: 'Water thread', es: 'Hilo de agua' },
    le_faden_s: {
      de: 'Wassermoleküle haften aneinander wie die Glieder einer Kette. In den Blättern verdunstet Wasser und zieht den ganzen Faden nach oben.',
      fr: 'Les molécules d’eau s’accrochent les unes aux autres comme les maillons d’une chaîne. Dans les feuilles, l’eau s’évapore et tire tout le filet vers le haut.',
      it: 'Le molecole d’acqua si tengono l’una all’altra come gli anelli di una catena. Nelle foglie l’acqua evapora e tira su l’intero filo.',
      en: 'Water molecules cling together like the links of a chain. As water evaporates in the leaves, it pulls the whole thread upwards.',
      es: 'Las moléculas de agua se sujetan entre sí como los eslabones de una cadena. En las hojas el agua se evapora y tira de todo el hilo hacia arriba.'
    },
    le_faden_m: {
      de: 'Die Energie dafür liefert die Sonne, die Pflanze muss nicht pumpen. Die gestrichelten Linien stehen für die Anziehung zwischen den Molekülen (Wasserstoffbrücken). Am sonnigen Tag ist der Zug stark und das Wasser steigt rasch, in der Nacht viel langsamer.',
      fr: 'C’est le soleil qui fournit l’énergie ; la plante n’a pas besoin de pomper. Les traits pointillés représentent l’attraction entre les molécules (liaisons hydrogène). Par une journée ensoleillée, la traction est forte et l’eau monte vite ; la nuit, beaucoup plus lentement.',
      it: 'L’energia viene dal sole, la pianta non deve pompare. Le linee tratteggiate indicano l’attrazione tra le molecole (legami a idrogeno). In una giornata di sole la trazione è forte e l’acqua sale in fretta, di notte molto più lentamente.',
      en: 'The sun supplies the energy; the plant does not have to pump. The dashed lines stand for the attraction between the molecules (hydrogen bonds). On a sunny day the pull is strong and the water rises quickly, at night much more slowly.',
      es: 'La energía la pone el sol; la planta no tiene que bombear. Las líneas discontinuas representan la atracción entre las moléculas (puentes de hidrógeno). En un día soleado la tensión es fuerte y el agua sube deprisa; de noche, mucho más despacio.'
    },
    le_mineral: { de: 'Mineralstoffe', fr: 'Sels minéraux', it: 'Sali minerali', en: 'Minerals', es: 'Sales minerales' },
    le_mineral_s: {
      de: 'Mit dem Wasser reisen gelöste Stoffe aus dem Boden, zum Beispiel Nitrat, Kalium und Kalzium. Die Pflanze braucht sie zum Wachsen.',
      fr: 'Avec l’eau voyagent des substances dissoutes venues du sol, par exemple le nitrate, le potassium et le calcium. La plante en a besoin pour grandir.',
      it: 'Con l’acqua viaggiano sostanze disciolte provenienti dal suolo, per esempio nitrato, potassio e calcio. La pianta ne ha bisogno per crescere.',
      en: 'Dissolved substances from the soil travel with the water, such as nitrate, potassium and calcium. The plant needs them to grow.',
      es: 'Con el agua viajan sustancias disueltas del suelo, por ejemplo nitrato, potasio y calcio. La planta las necesita para crecer.'
    },
    le_mineral_m: {
      de: 'Die Wurzel nimmt sie auf, oft mit Hilfe von Pilzen, und gibt sie in die Gefässe ab. Mit Stickstoff baut die Pflanze unter anderem Eiweisse und Blattgrün, Kalzium festigt die Zellwände.',
      fr: 'La racine les absorbe, souvent avec l’aide de champignons, et les libère dans les vaisseaux. L’azote sert entre autres à fabriquer des protéines et de la chlorophylle ; le calcium consolide les parois des cellules.',
      it: 'La radice li assorbe, spesso con l’aiuto di funghi, e li cede ai vasi. Con l’azoto la pianta costruisce tra l’altro proteine e clorofilla; il calcio rinforza le pareti delle cellule.',
      en: 'The root takes them up, often with the help of fungi, and passes them into the vessels. Nitrogen goes into proteins and chlorophyll, among other things, and calcium strengthens the cell walls.',
      es: 'La raíz las absorbe, a menudo con ayuda de hongos, y las entrega a los vasos. Con el nitrógeno la planta forma, entre otras cosas, proteínas y clorofila; el calcio refuerza las paredes celulares.'
    },
    le_sieb: { de: 'Siebröhre', fr: 'Tube criblé', it: 'Tubo cribroso', en: 'Sieve tube', es: 'Tubo criboso' },
    le_sieb_s: {
      de: 'Eine Reihe lebender Zellen, durch die Zuckersaft strömt: von den Blättern dorthin, wo Zucker gebraucht oder gespeichert wird.',
      fr: 'Une file de cellules vivantes où circule la sève sucrée : des feuilles vers les endroits où le sucre est utilisé ou mis en réserve.',
      it: 'Una fila di cellule vive in cui scorre la linfa zuccherina: dalle foglie verso i punti in cui lo zucchero viene usato o immagazzinato.',
      en: 'A row of living cells through which sugary sap flows: from the leaves to wherever sugar is used or stored.',
      es: 'Una hilera de células vivas por la que corre la savia azucarada: de las hojas hacia donde el azúcar se usa o se almacena.'
    },
    le_sieb_m: {
      de: 'In den Blättern gelangt Zucker in die Siebröhre, Wasser folgt nach und der Druck steigt. Wo Zucker entnommen wird, sinkt der Druck: Dieser Unterschied treibt den Saft an (Druckstrom). Deshalb kann er in einer Röhre abwärts und in einer anderen aufwärts fliessen, wie hier.',
      fr: 'Dans les feuilles, le sucre entre dans le tube criblé, l’eau suit et la pression monte. Là où le sucre est prélevé, la pression baisse : c’est cette différence qui pousse la sève (flux sous pression). Elle peut donc descendre dans un tube et monter dans un autre, comme ici.',
      it: 'Nelle foglie lo zucchero entra nel tubo cribroso, l’acqua lo segue e la pressione sale. Dove lo zucchero viene prelevato la pressione cala: è questa differenza a spingere la linfa (flusso di pressione). Perciò può scendere in un tubo e salire in un altro, come qui.',
      en: 'In the leaves, sugar enters the sieve tube, water follows and the pressure rises. Where sugar is taken out, the pressure falls: this difference drives the sap (pressure flow). That is why it can run down in one tube and up in another, as shown here.',
      es: 'En las hojas, el azúcar entra en el tubo criboso, el agua lo sigue y la presión sube. Donde se extrae azúcar, la presión baja: esa diferencia impulsa la savia (flujo por presión). Por eso puede bajar por un tubo y subir por otro, como aquí.'
    },
    le_platte: { de: 'Siebplatte', fr: 'Plaque criblée', it: 'Placca cribrosa', en: 'Sieve plate', es: 'Placa cribosa' },
    le_platte_s: {
      de: 'Die Querwand zwischen zwei Siebröhrenzellen ist durchlöchert wie ein Sieb. Durch die Poren strömt der Zuckersaft von Zelle zu Zelle.',
      fr: 'La cloison entre deux cellules du tube criblé est percée comme une passoire. Par les pores, la sève sucrée passe de cellule en cellule.',
      it: 'La parete tra due cellule del tubo cribroso è bucata come un setaccio. Attraverso i pori la linfa zuccherina passa di cellula in cellula.',
      en: 'The wall between two sieve-tube cells is perforated like a sieve. The sugary sap flows through the pores from cell to cell.',
      es: 'La pared entre dos células del tubo criboso está agujereada como un colador. Por los poros pasa la savia azucarada de célula en célula.'
    },
    le_platte_m: {
      de: 'Wird die Siebröhre verletzt, verschliesst ein Vielfachzucker (Kallose) die Poren; vielleicht helfen auch Eiweisse mit. So geht wenig Saft verloren. Die Platte ist hier ganz gelassen, damit man alle Poren sieht.',
      fr: 'Si le tube criblé est blessé, un polysaccharide (la callose) bouche les pores ; des protéines y contribuent peut-être aussi. Ainsi, peu de sève se perd. La plaque est laissée entière ici pour que l’on voie tous les pores.',
      it: 'Se il tubo cribroso viene ferito, un polisaccaride (il callosio) chiude i pori; forse contribuiscono anche delle proteine. Così si perde poca linfa. Qui la placca è lasciata intera perché si vedano tutti i pori.',
      en: 'If the sieve tube is wounded, a polysaccharide (callose) plugs the pores; proteins may help as well. That way little sap is lost. The plate has been left whole here so that all the pores can be seen.',
      es: 'Si el tubo criboso resulta dañado, un polisacárido (la calosa) tapona los poros; quizá también ayuden proteínas. Así se pierde poca savia. Aquí la placa se ha dejado entera para que se vean todos los poros.'
    },
    le_geleit: { de: 'Geleitzelle', fr: 'Cellule compagne', it: 'Cellula compagna', en: 'Companion cell', es: 'Célula acompañante' },
    le_geleit_s: {
      de: 'Die kleine Nachbarin der Siebröhre. Sie hat einen Zellkern und viele Mitochondrien (Kraftwerke) und versorgt die Siebröhre mit.',
      fr: 'La petite voisine du tube criblé. Elle possède un noyau et de nombreuses mitochondries (centrales d’énergie) et entretient aussi le tube criblé.',
      it: 'La piccola vicina del tubo cribroso. Ha un nucleo e molti mitocondri (centrali energetiche) e rifornisce anche il tubo cribroso.',
      en: 'The sieve tube’s small neighbour. It has a nucleus and many mitochondria (power stations) and keeps the sieve tube supplied as well.',
      es: 'La pequeña vecina del tubo criboso. Tiene núcleo y muchas mitocondrias (centrales de energía) y abastece también al tubo criboso.'
    },
    le_geleit_m: {
      de: 'Der Siebröhre fehlt ein Zellkern, so bleibt mehr Platz für den Saft. Beide Zellen sind aus derselben Mutterzelle hervorgegangen und bleiben durch feine Kanäle (Plasmodesmen) verbunden.',
      fr: 'Le tube criblé n’a pas de noyau, ce qui laisse plus de place à la sève. Les deux cellules sont issues de la même cellule mère et restent reliées par de fins canaux (plasmodesmes).',
      it: 'Al tubo cribroso manca il nucleo, così resta più spazio per la linfa. Le due cellule derivano dalla stessa cellula madre e restano collegate da sottili canali (plasmodesmi).',
      en: 'The sieve tube has no nucleus, which leaves more room for the sap. Both cells come from the same mother cell and stay connected through fine channels (plasmodesmata).',
      es: 'El tubo criboso carece de núcleo, así queda más espacio para la savia. Ambas células proceden de la misma célula madre y siguen unidas por finos canales (plasmodesmos).'
    },
    le_kambium: { de: 'Kambium', fr: 'Cambium', it: 'Cambio', en: 'Cambium', es: 'Cámbium' },
    le_kambium_s: {
      de: 'Zarte Zellen, die sich teilen. Nach innen entstehen neue Gefässe und Fasern, nach aussen neue Siebröhren und Geleitzellen.',
      fr: 'Des cellules délicates qui se divisent. Vers l’intérieur naissent vaisseaux et fibres, vers l’extérieur tubes criblés et cellules compagnes.',
      it: 'Cellule delicate che si dividono. Verso l’interno nascono nuovi vasi e fibre, verso l’esterno nuovi tubi cribrosi e cellule compagne.',
      en: 'Delicate cells that divide. Towards the inside they form new vessels and fibres, towards the outside new sieve tubes and companion cells.',
      es: 'Células delicadas que se dividen. Hacia dentro nacen nuevos vasos y fibras, hacia fuera nuevos tubos cribosos y células acompañantes.'
    },
    le_kambium_m: {
      de: 'Das Kambium liegt zwischen Holz und Bast und ist wenige Zelllagen dünn. Nach innen gibt es deutlich mehr Zellen ab als nach aussen: Darum besteht ein Stamm zum grössten Teil aus Holz.',
      fr: 'Le cambium se trouve entre le bois et le liber et compte peu de couches de cellules. Il en donne nettement plus vers l’intérieur que vers l’extérieur : c’est pourquoi un tronc est surtout fait de bois.',
      it: 'Il cambio sta tra legno e libro ed è formato da pochi strati di cellule. Verso l’interno ne produce molte di più che verso l’esterno: per questo un tronco è fatto soprattutto di legno.',
      en: 'The cambium lies between wood and inner bark and is a few cell layers thick. It gives off far more cells towards the inside than towards the outside, which is why a trunk consists mostly of wood.',
      es: 'El cámbium está entre la madera y el líber y tiene pocas capas de células de grosor. Hacia dentro produce muchas más células que hacia fuera: por eso un tronco es sobre todo madera.'
    },
    le_faser: { de: 'Holzfaser', fr: 'Fibre du bois', it: 'Fibra legnosa', en: 'Wood fibre', es: 'Fibra leñosa' },
    le_faser_s: {
      de: 'Lange, schmale Zellen mit dicker, verholzter Wand. Sie geben dem Stamm Halt, Wasser leiten sie kaum.',
      fr: 'Des cellules longues et étroites à paroi épaisse et lignifiée. Elles donnent sa solidité au tronc et ne conduisent guère d’eau.',
      it: 'Cellule lunghe e strette con parete spessa e lignificata. Danno sostegno al tronco e conducono pochissima acqua.',
      en: 'Long, narrow cells with a thick, woody wall. They give the trunk its strength and carry hardly any water.',
      es: 'Células largas y estrechas de pared gruesa y lignificada. Dan firmeza al tronco y apenas conducen agua.'
    },
    le_faser_m: {
      de: 'Die Fasern laufen an beiden Enden spitz zu und schieben sich ineinander. Bei Laubbäumen tragen vor allem sie, während die Gefässe leiten; bei Nadelbäumen übernehmen dieselben Zellen beides.',
      fr: 'Les fibres sont effilées aux deux bouts et s’imbriquent les unes dans les autres. Chez les feuillus, ce sont surtout elles qui portent, tandis que les vaisseaux conduisent ; chez les conifères, les mêmes cellules font les deux.',
      it: 'Le fibre sono appuntite alle due estremità e si incastrano tra loro. Nelle latifoglie sono soprattutto loro a sostenere, mentre i vasi conducono; nelle conifere le stesse cellule fanno entrambe le cose.',
      en: 'The fibres taper at both ends and interlock. In broadleaved trees they do most of the supporting while the vessels conduct; in conifers the same cells do both.',
      es: 'Las fibras son puntiagudas en ambos extremos y se encajan unas en otras. En los árboles de hoja ancha son sobre todo ellas las que sostienen, mientras los vasos conducen; en las coníferas las mismas células hacen ambas cosas.'
    },
    le_parenchym: { de: 'Holzparenchym', fr: 'Parenchyme du bois', it: 'Parenchima del legno', en: 'Wood parenchyma', es: 'Parénquima leñoso' },
    le_parenchym_s: {
      de: 'Lebende Zellen mitten im Holz. Sie speichern Vorräte wie Stärke, von denen der Baum zum Beispiel beim Austreiben im Frühling lebt.',
      fr: 'Des cellules vivantes au milieu du bois. Elles stockent des réserves comme l’amidon, dont l’arbre vit par exemple au débourrement du printemps.',
      it: 'Cellule vive in mezzo al legno. Accumulano riserve come l’amido, di cui l’albero vive per esempio quando germoglia in primavera.',
      en: 'Living cells in the midst of the wood. They store reserves such as starch, which the tree draws on when it comes into leaf in spring, for example.',
      es: 'Células vivas en medio de la madera. Almacenan reservas como el almidón, de las que vive el árbol, por ejemplo, al brotar en primavera.'
    },
    le_parenchym_m: {
      de: 'Die hellen Körner sind Stärke, violett ist der Zellkern. Durch Tüpfel tauschen diese Zellen Wasser und gelöste Stoffe mit den Gefässen aus.',
      fr: 'Les grains clairs sont de l’amidon, en violet le noyau. Par les ponctuations, ces cellules échangent de l’eau et des substances dissoutes avec les vaisseaux.',
      it: 'I granuli chiari sono amido, in viola il nucleo. Attraverso le punteggiature queste cellule scambiano acqua e sostanze disciolte con i vasi.',
      en: 'The pale grains are starch, the nucleus is purple. Through pits, these cells exchange water and dissolved substances with the vessels.',
      es: 'Los granos claros son almidón; en violeta, el núcleo. A través de las punteaduras, estas células intercambian agua y sustancias disueltas con los vasos.'
    },

    le_r_zeit: { de: 'Tageszeit', fr: 'Moment', it: 'Momento', en: 'Time of day', es: 'Momento' },
    le_tag: { de: 'Sonniger Tag', fr: 'Jour ensoleillé', it: 'Giorno di sole', en: 'Sunny day', es: 'Día soleado' },
    le_nacht: { de: 'Nacht', fr: 'Nuit', it: 'Notte', en: 'Night', es: 'Noche' },
    le_r_schnitt: { de: 'Schnitt', fr: 'Coupe', it: 'Taglio', en: 'Cut', es: 'Corte' },
    le_laengs: { de: 'Längs', fr: 'En long', it: 'Per il lungo', en: 'Lengthwise', es: 'A lo largo' },
    le_quer: { de: 'Quer', fr: 'En travers', it: 'Di traverso', en: 'Crosswise', es: 'De través' },
    le_sag_tag: {
      de: 'Sonniger Tag: In den Blättern verdunstet viel Wasser, der Faden steigt rasch.',
      fr: 'Jour ensoleillé : beaucoup d’eau s’évapore dans les feuilles, le filet monte vite.',
      it: 'Giorno di sole: nelle foglie evapora molta acqua, il filo sale in fretta.',
      en: 'Sunny day: a lot of water evaporates in the leaves, and the thread rises quickly.',
      es: 'Día soleado: en las hojas se evapora mucha agua y el hilo sube deprisa.'
    },
    le_sag_nacht: {
      de: 'Nacht: Die meisten Spaltöffnungen sind geschlossen, der Sog lässt nach und das Wasser steigt viel langsamer.',
      fr: 'Nuit : la plupart des stomates sont fermés, la traction faiblit et l’eau monte beaucoup plus lentement.',
      it: 'Notte: la maggior parte degli stomi è chiusa, la trazione cala e l’acqua sale molto più lentamente.',
      en: 'Night: most stomata are closed, the pull weakens and the water rises much more slowly.',
      es: 'Noche: la mayoría de los estomas están cerrados, la tensión cede y el agua sube mucho más despacio.'
    },
    le_sag_quer: {
      de: 'Quer geschnitten schaust du von oben in die Röhren: links das Holz, in der Mitte das Kambium, rechts der Bast.',
      fr: 'En coupe transversale, tu regardes dans les tubes d’en haut : à gauche le bois, au milieu le cambium, à droite le liber.',
      it: 'Con il taglio trasversale guardi nei tubi dall’alto: a sinistra il legno, al centro il cambio, a destra il libro.',
      en: 'Cut crosswise, you look into the tubes from above: wood on the left, cambium in the middle, inner bark on the right.',
      es: 'Con el corte de través miras dentro de los tubos desde arriba: a la izquierda la madera, en el centro el cámbium, a la derecha el líber.'
    },
    le_q1: {
      de: 'Lehrbuch: Strasburger, Lehrbuch der Pflanzenwissenschaften',
      fr: 'Manuel : Strasburger, Lehrbuch der Pflanzenwissenschaften',
      it: 'Manuale: Strasburger, Lehrbuch der Pflanzenwissenschaften',
      en: 'Textbook: Strasburger, Lehrbuch der Pflanzenwissenschaften',
      es: 'Manual: Strasburger, Lehrbuch der Pflanzenwissenschaften'
    },
    le_q2: {
      de: 'Lehrbuch: Taiz, Zeiger, Møller, Murphy, Plant Physiology and Development',
      fr: 'Manuel : Taiz, Zeiger, Møller, Murphy, Plant Physiology and Development',
      it: 'Manuale: Taiz, Zeiger, Møller, Murphy, Plant Physiology and Development',
      en: 'Textbook: Taiz, Zeiger, Møller, Murphy, Plant Physiology and Development',
      es: 'Manual: Taiz, Zeiger, Møller, Murphy, Plant Physiology and Development'
    },
    le_q3: {
      de: 'Fachartikel: Steudle 2001 (Wasserfaden), Choat u. a. 2008 (Tüpfel), Kalmbach und Helariutta 2019 (Siebplatten)',
      fr: 'Articles : Steudle 2001 (filet d’eau), Choat et al. 2008 (ponctuations), Kalmbach et Helariutta 2019 (plaques criblées)',
      it: 'Articoli: Steudle 2001 (filo d’acqua), Choat et al. 2008 (punteggiature), Kalmbach e Helariutta 2019 (placche cribrose)',
      en: 'Papers: Steudle 2001 (water thread), Choat et al. 2008 (pits), Kalmbach and Helariutta 2019 (sieve plates)',
      es: 'Artículos: Steudle 2001 (hilo de agua), Choat et al. 2008 (punteaduras), Kalmbach y Helariutta 2019 (placas cribosas)'
    }
  });
})();
