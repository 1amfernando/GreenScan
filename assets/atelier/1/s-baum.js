/* GreenScan · Atelier · Szene „Der Baum" (baum)
 *
 * Ein ganzer junger Baum auf einem Stueck Wiese. Die Wiese ist vorn aufgeschnitten: hinter dem Baum steht die Bodenwand,
 * davor liegt das Wurzelwerk frei (wie an einer Profilwand im Wurzelatlas). Fuenf Baeume, vier Jahreszeiten.
 *
 *   1. Masse zuerst (`M`, `ARTEN`): 1 Einheit ≈ 2,5 m. Der Wurzelhals liegt im Ursprung der Baumgruppe.
 *   2. Jeder Baum wird GERECHNET: Stamm, Aeste (Ebene 1), Zweige (Ebene 2 und 3), jeder Ast erbt seine Dicke vom Ast,
 *      an dem er sitzt. Die Krone fuellt eine Huelle (`huelle`), daraus entsteht die Silhouette der Art.
 *   3. Laub = EIN InstancedMesh aus Bueschen kleiner Blattflaechen. Jahreszeit, Wind, Fallen und Bluehen rechnet der
 *      Shader aus wenigen Zahlen (`U`) — `bild()` setzt nur diese Zahlen.
 *   4. Ein Baum wird gebaut, wenn er zum ersten Mal gewaehlt wird (im `wechsel`), und bleibt dann liegen. In der Gruppe
 *      haengt immer nur der gezeigte Baum; die uebrigen raeumt `weg()`.
 *   5. Wechsel gleiten: Der alte Baum zieht sich in den Wurzelhals zurueck, der neue waechst heraus. Jahreszeiten sind
 *      vier Gewichte, die weich auf ihr Ziel laufen.
 *
 * Fachlich (Lehrbuch): Wasser und Mineralstoffe steigen im Holz, Zucker wandert im Bast. Sauerstoff und Wasserdampf
 * verlassen den Baum durch die Blaetter. Im Fruehling treibt der Laubbaum aus Vorraeten in Stamm und Wurzeln aus, im
 * Herbst baut er das Blattgruen ab. Die Fichte ist immergruen. Wuchsformen und Wurzeltypen: Fichte flach (Senkerwurzeln),
 * Buche und Birke Herzwurzeln.
 */
(function () {
  'use strict';
  var A = window.GSAtelier;
  if (!A) return;

  A.szene({
    id: 'baum', reihe: 'pflanze', breite: 12, flaechen: ['boden', 'faser', 'glatt'],
    titel: 'ba_titel', satz: 'ba_satz', mehr: 'ba_mehr', quellen: ['ba_q1', 'ba_q2', 'ba_q3'],

    baue: function (w) {
      var T = w.THREE, H = w.H, g = w.gruppe, q = w.q;

      /* ---------- 1 · Masse ---------- */
      var M = { boden: -0.95, rand: 2.0, tief: 1.0 };          // Hoehe der Wiese, Halbmesser des Ausschnitts, Tiefe der Bodenwand
      var RUND = [[6, 4, 3, 3], [8, 5, 3, 3], [10, 6, 4, 3]][q.stufe];     // Ecken um Stamm, Ast, Zweig, Zweiglein
      var KAPPE = [2300, 2900, 6200][q.stufe];                    // so viele Blattbueschel hoechstens
      var LICHT = new T.Vector3(-0.55, 1.25, 0.75).normalize();   // von dort kommt das Hauptlicht (Kern)
      function V(x, y, z) { return new T.Vector3(x, y, z); }
      function grad(a) { return a * Math.PI / 180; }
      function kuppel(h, a, b, R, p) { return h <= a || h >= b ? 0 : R * Math.pow(Math.sin(Math.PI * (h - a) / (b - a)), p); }
      function tiefBei(r) { var k = Math.min(1, Math.abs(r) / M.rand); return M.tief * Math.pow(1 - Math.pow(k, 2.6), 0.55) + 0.03; }   // so tief reicht der Bodenballen
      function hoeheBei(x, z) {                                    // die Wiese ist nicht eben; am Schnitt (z = 0) bleibt nur der Huegel am Stamm
        return 0.05 * Math.exp(-(x * x + z * z) / 0.07) + 0.03 * H.rausch(x * 1.4 + 3, z * 1.4, 2.5) * Math.min(1, Math.abs(z) * 4) * Math.min(1, (M.rand - Math.sqrt(x * x + z * z)) * 4);
      }

      /* Die fuenf Baeume. hoch = Hoehe; r0 = Stammradius am Fuss; stammBis = bis wohin der Stamm durchlaeuft (Anteil der Hoehe);
         kronAb = ab hier Aeste; n1 = Zahl der Aeste; neig(t) = Steigung der Aeste in Grad (t: 0 unten … 1 oben);
         eb[k] = Ebene k: glieder, krumm, auf (anfangs heben), haeng (zum Ende senken), spitz (Endradius als Anteil),
                 kinder, von/bis (wo sie am Elternast sitzen), winkel, lang, ab (kuerzer zur Spitze), dick, blatt (Bueschel je Einheit).
         Farben: f0 Sommer, f3 Austrieb, f1/f2 Herbst. */
      var ARTEN = {
        fichte: {
          samen: 11, hoch: 3.75, r0: 0.1, stammBis: 1, stammEnd: 0.05, krumm: 0.015, kronAb: 0.15, n1: 60, quirl: 4, dick1: 0.2, tief: 2, immer: true, vMass: 3, uRep: 2,
          huelle: function (h) { return h < 0.12 ? 0 : 0.05 + 1.02 * Math.pow(Math.max(0, 1 - h), 0.88); },
          neig: function (t) { return -16 + 44 * t; },
          eb: [null,
            { glieder: 6, krumm: 0.035, auf: -0.3, haeng: -0.55, spitz: 0.18, blatt: 9, blattVon: 0.25 },
            { kinder: 9, von: 0.14, bis: 0.98, flach: true, winkel: [48, 68], lang: 0.38, ab: 0.6, dick: 0.5, min: 0.1, glieder: 3, krumm: 0.04, auf: 0, haeng: 0.55, spitz: 0.3, blatt: 19, blattVon: 0.05 }],
          bl: { nadel: true, vor: 0.85, quer: 0.45, heb: -0.3, mass: 0.25 },
          f0: '#44805a', f3: '#8cc060', f1: '#44805a', f2: '#44805a', durch: 0.1,
          rinde: function (c, y, r) { var k = H.klemm(r / 0.06, 0, 1), n = 0.9 + 0.2 * H.rausch(y * 9, r * 40, 1); c.r = (0.5 + 0.16 * k) * n; c.g = (0.34 + 0.1 * k) * n; c.b = (0.25 + 0.09 * k) * n; },
          wurzel: { n: 10, neig: [6, 16], lang: [1.3, 2.0], flach: 0.16, senker: 2, kinder: 3, dick: 0.5, tief: 0.4 }
        },
        buche: {
          samen: 29, hoch: 3.6, r0: 0.125, stammBis: 0.7, stammEnd: 0.4, krumm: 0.035, kronAb: 0.3, n1: 13, quirl: 0, dick1: 0.55, tief: 3, vMass: 2.4, uRep: 2, kuppel: true, kappe: [4600, 3750, 5400],
          huelle: function (h) { var t = (h - 0.22) / 0.84; return t <= 0 || t >= 1 ? 0 : 1.36 * Math.pow(Math.sin(Math.PI * Math.pow(t, 0.62)), 0.62); },   // Kuppel: am breitesten im unteren Drittel
          neig: function (t) { return 42 + 38 * t; },
          eb: [null,
            { glieder: 7, krumm: 0.06, auf: 0.45, haeng: 0.05, spitz: 0.2, blatt: 0 },
            { kinder: 7, von: 0.34, bis: 0.97, winkel: [35, 60], lang: 0.46, ab: 0.45, dick: 0.52, min: 0.14, glieder: 5, krumm: 0.09, auf: 0.2, haeng: 0.05, spitz: 0.3, blatt: 9, blattVon: 0.5 },
            { kinder: 8, von: 0.12, bis: 0.96, winkel: [40, 75], lang: 0.6, ab: 0.4, dick: 0.55, min: 0.1, glieder: 3, krumm: 0.1, auf: 0.06, haeng: 0.1, spitz: 0.35, blatt: 50, blattVon: 0.06 }],
          bl: { L: 0.52, w: 0.17, breit: 0.45, falz: 0.22, stiel: 0.05, neig: 1.0, zwei: true, vor: 0.55, quer: 0.75, heb: 0.12, mass: 0.128 },
          f0: '#5a9c40', f3: '#a6d95a', f1: '#c8641e', f2: '#e89a20', durch: 0.2,
          rinde: function (c, y, r) { var k = H.klemm(r / 0.03, 0, 1), n = 0.93 + 0.14 * H.rausch(y * 5, r * 30, 2), m = Math.max(0, 0.55 - y * 2.2) * (0.5 + 0.5 * H.rausch(y * 14, r * 60, 5)); c.r = (0.36 + 0.2 * k) * n * (1 - 0.3 * m); c.g = (0.31 + 0.25 * k) * n * (1 - 0.1 * m); c.b = (0.26 + 0.28 * k) * n * (1 - 0.45 * m); },
          wurzel: { n: 13, neig: [14, 72], lang: [0.75, 1.25], flach: 0, senker: 0, kinder: 3, dick: 0.5, tief: 0.8 }
        },
        birke: {
          samen: 37, hoch: 3.6, r0: 0.072, stammBis: 0.93, stammEnd: 0.1, krumm: 0.05, kronAb: 0.3, n1: 19, quirl: 0, dick1: 0.42, tief: 3, vMass: 1.1, uRep: 1,
          huelle: function (h) { return kuppel(h, 0.2, 1.04, 0.82, 0.62); },
          neig: function (t) { return 46 + 26 * t; },
          eb: [null,
            { glieder: 7, krumm: 0.05, auf: 0.25, haeng: 0.45, spitz: 0.18, blatt: 0 },
            { kinder: 6, von: 0.25, bis: 0.98, winkel: [30, 58], lang: 0.45, ab: 0.4, dick: 0.5, min: 0.14, glieder: 4, krumm: 0.07, auf: 0.05, haeng: 0.7, spitz: 0.3, blatt: 0 },
            { kinder: 6, von: 0.2, bis: 0.98, winkel: [40, 85], lang: 0.95, ab: 0.3, dick: 0.55, min: 0.2, glieder: 5, krumm: 0.03, auf: 0, haeng: 2.6, spitz: 0.4, blatt: 20, blattVon: 0.1 }],
          bl: { L: 0.46, w: 0.2, breit: 0.32, falz: 0.2, stiel: 0.14, neig: 0.9, zwei: false, vor: 0.75, quer: 0.55, heb: -0.35, mass: 0.115 },
          f0: '#74b048', f3: '#b9e060', f1: '#e6a818', f2: '#f6d02a', durch: 0.24,
          rinde: function (c, y, r, eb) {
            if (r < 0.014) { c.r = 0.3; c.g = 0.17; c.b = 0.13; return; }                          // junge Zweige: dunkel rotbraun
            var k = H.klemm((r - 0.014) / 0.02, 0, 1), fuss = eb === 0 ? H.klemm(1 - y / 0.42, 0, 1) : 0;   // am Stammfuss dunkel und rissig
            var hell = 0.42 + 0.58 * k; c.r = hell * (1 - 0.72 * fuss); c.g = hell * (1 - 0.74 * fuss) * (0.62 + 0.38 * k); c.b = hell * (1 - 0.76 * fuss) * (0.5 + 0.5 * k);
          },
          wurzel: { n: 12, neig: [10, 52], lang: [0.9, 1.5], flach: 0, senker: 0, kinder: 3, dick: 0.5, tief: 0.6 }
        },
        pappel: {
          samen: 43, hoch: 3.95, r0: 0.1, stammBis: 1, stammEnd: 0.07, krumm: 0.012, kronAb: 0.11, n1: 36, quirl: 0, dick1: 0.3, tief: 3, vMass: 3, uRep: 2,
          huelle: function (h) { return kuppel(h, 0.03, 1.04, 0.37, 0.32); },
          neig: function (t) { return 64 + 12 * t; },
          eb: [null,
            { glieder: 6, krumm: 0.03, auf: 0.4, haeng: 0, spitz: 0.2, blatt: 0 },
            { kinder: 5, von: 0.15, bis: 0.97, winkel: [16, 30], lang: 0.48, ab: 0.4, dick: 0.55, min: 0.14, glieder: 4, krumm: 0.04, auf: 0.25, haeng: 0, spitz: 0.3, blatt: 6, blattVon: 0.3 },
            { kinder: 4, von: 0.2, bis: 0.96, winkel: [18, 38], lang: 0.5, ab: 0.3, dick: 0.55, min: 0.1, glieder: 3, krumm: 0.05, auf: 0.15, haeng: 0, spitz: 0.35, blatt: 22, blattVon: 0.1 }],
          bl: { L: 0.44, w: 0.21, breit: 0.3, falz: 0.16, stiel: 0.16, neig: 0.95, zwei: false, vor: 0.7, quer: 0.6, heb: 0.08, mass: 0.12 },
          f0: '#66a544', f3: '#b0dc5c', f1: '#e0a81c', f2: '#f2cc2c', durch: 0.22,
          rinde: function (c, y, r) { var k = H.klemm(r / 0.05, 0, 1), n = 0.9 + 0.2 * H.rausch(y * 7, r * 50, 3), o = H.klemm(y / 2.2, 0, 1) * k; c.r = (0.42 + 0.14 * k + 0.14 * o) * n; c.g = (0.38 + 0.13 * k + 0.17 * o) * n; c.b = (0.3 + 0.12 * k + 0.17 * o) * n; },
          wurzel: { n: 10, neig: [8, 24], lang: [1.4, 2.1], flach: 0.24, senker: 1, kinder: 3, dick: 0.5, tief: 0.6 }
        },
        apfel: {
          samen: 59, hoch: 2.4, r0: 0.105, stammBis: 0.37, stammEnd: 0.62, krumm: 0.06, kronAb: 0.27, n1: 7, quirl: 0, dick1: 0.6, tief: 3, vMass: 3, uRep: 2, blueht: true,
          huelle: function (h) { return kuppel(h, 0.13, 1.05, 1.24, 0.5); },
          neig: function (t) { return 24 + 46 * t; },
          eb: [null,
            { glieder: 8, krumm: 0.13, auf: 0.5, haeng: 0.2, spitz: 0.2, blatt: 0 },
            { kinder: 9, von: 0.18, bis: 0.97, winkel: [40, 75], lang: 0.5, ab: 0.4, dick: 0.5, min: 0.14, glieder: 5, krumm: 0.14, auf: 0.3, haeng: 0.1, spitz: 0.3, blatt: 5, blattVon: 0.4 },
            { kinder: 6, von: 0.15, bis: 0.96, winkel: [40, 80], lang: 0.48, ab: 0.3, dick: 0.55, min: 0.09, glieder: 3, krumm: 0.12, auf: 0.1, haeng: 0.05, spitz: 0.35, blatt: 26, blattVon: 0.1 }],
          bl: { L: 0.46, w: 0.16, breit: 0.5, falz: 0.2, stiel: 0.07, neig: 0.95, zwei: false, vor: 0.5, quer: 0.8, heb: 0.18, mass: 0.14 },
          f0: '#62a046', f3: '#a4d256', f1: '#c47a22', f2: '#e2ac26', durch: 0.2,
          rinde: function (c, y, r) { var k = H.klemm(r / 0.05, 0, 1), n = 0.88 + 0.24 * H.rausch(y * 8, r * 50, 4); c.r = (0.4 + 0.12 * k) * n; c.g = (0.31 + 0.1 * k) * n; c.b = (0.25 + 0.09 * k) * n; },
          wurzel: { n: 12, neig: [12, 60], lang: [0.8, 1.3], flach: 0, senker: 0, kinder: 3, dick: 0.5, tief: 0.62 }
        }
      };

      /* ---------- 2 · Rohre: alle Aeste eines Baums gehen in vier Listen (Stamm, Aeste, Zweige, Wurzeln) ---------- */
      var _t = V(0, 0, 0), _n = V(0, 0, 0), _b = V(0, 0, 0), _fc = { r: 1, g: 1, b: 1 };
      function Bau() { return { p: [], n: [], u: [], c: [], i: [] }; }
      /** Haengt ein Rohr durch `pts` mit den Radien `rad` an die Liste B. farbe(c, punkt, radius) setzt die Farbe je Ring. */
      function rohrIn(B, pts, rad, rund, farbe, uRep, vMass) {
        var n = pts.length, basis = B.p.length / 3, i, j, lang = 0, R1 = rund + 1, c, s, nx, ny, nz, wk, p;
        _t.subVectors(pts[1], pts[0]).normalize();
        if (Math.abs(_t.y) < 0.9) _n.set(0, 1, 0); else _n.set(1, 0, 0);
        for (i = 0; i < n; i++) {
          p = pts[i];
          if (i === 0) _t.subVectors(pts[1], p); else if (i === n - 1) _t.subVectors(p, pts[n - 2]); else _t.subVectors(pts[i + 1], pts[i - 1]);
          _t.normalize(); _n.addScaledVector(_t, -_n.dot(_t)).normalize(); _b.crossVectors(_t, _n);
          if (i) lang += p.distanceTo(pts[i - 1]);
          farbe(_fc, p, rad[i]);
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
        return new T.Mesh(geo, mat);
      }

      /* ---------- 3 · Stoffe (Materialien) ---------- */
      /* Zahlen, die das Laub steuern: nur sie aendern sich je Bild. */
      var U = {
        gsZeit: { value: 0 }, gsWeg: { value: -0.1 }, gsMass: { value: 1 }, gsHerbst: { value: 0 }, gsFrueh: { value: 0 }, gsFall: { value: 0 }, gsStreu: { value: 0 },
        gsBluete: { value: 0 }, gsSchnee: { value: 0 }, gsWind: { value: 0.012 }, gsDurch: { value: 0.2 }, gsHell: { value: 0 }, gsHellArt: { value: -1 },
        gsF0: { value: new T.Color('#3f7a2c') }, gsF1: { value: new T.Color('#c2702a') }, gsF2: { value: new T.Color('#d9a53a') }, gsF3: { value: new T.Color('#9ccc4a') }
      };
      var LAUB_KOPF = 'attribute vec4 aB;\nuniform float gsZeit, gsWeg, gsMass, gsHerbst, gsFrueh, gsFall, gsStreu, gsBluete, gsSchnee, gsWind, gsHell, gsHellArt;\nuniform vec3 gsF0, gsF1, gsF2, gsF3;\nvarying vec3 gsFarbe;\n';
      /* aB = (Zufall, Helligkeit im Kronenraum, Art: 0 Laub · 1 fallendes Blatt · 2 Streu · 3 Bluete, zweiter Zufall) */
      var LAUB_ORT = [
        'float gsS = 1.0; vec3 gsO = vec3( 0.0 ); vec3 gsA = instanceMatrix[ 3 ].xyz;',
        'if ( aB.z < 0.5 ) {',
        '  gsS = gsMass * smoothstep( gsWeg - 0.07, gsWeg + 0.07, aB.x );',
        '  float gsP = gsZeit * 1.25 + gsA.x * 2.1 + gsA.z * 1.7 + aB.w * 6.0;',
        '  gsO = vec3( sin( gsP ), 0.35 * sin( gsP * 1.7 + 1.0 ), cos( gsP * 0.8 ) ) * gsWind * ( 0.3 + position.y );',
        '} else if ( aB.z < 1.5 ) {',
        '  float gsU = fract( gsZeit * ( 0.1 + 0.06 * aB.w ) + aB.x );',
        '  float gsW = gsU * 19.0 + aB.x * 6.0; float gsC = cos( gsW ), gsN = sin( gsW );',
        '  transformed.yz = mat2( gsC, - gsN, gsN, gsC ) * transformed.yz;',
        '  gsS = gsFall * smoothstep( 0.0, 0.07, gsU ) * ( 1.0 - smoothstep( 0.94, 1.0, gsU ) );',
        '  gsO = vec3( sin( gsU * 9.0 + aB.w * 6.28 ) * 0.14 + gsU * 0.22, - gsU * ( gsA.y - 0.02 ), cos( gsU * 7.0 + aB.x * 6.28 ) * 0.1 );',
        '} else if ( aB.z < 2.5 ) {',
        '  gsS = smoothstep( aB.x - 0.06, aB.x + 0.06, gsStreu * 1.12 - 0.06 );',
        '} else {',
        '  gsS = smoothstep( aB.x * 0.55, aB.x * 0.55 + 0.4, gsBluete );',
        '  float gsQ = gsZeit * 1.25 + gsA.x * 2.1 + gsA.z * 1.7;',
        '  gsO = vec3( sin( gsQ ), 0.0, cos( gsQ * 0.8 ) ) * gsWind * 0.5;',
        '}',
        'transformed *= gsS;',
        'mat3 gsM = mat3( instanceMatrix );',
        'transformed += ( gsO * gsM ) / max( 1e-6, dot( gsM[ 0 ], gsM[ 0 ] ) );'
      ].join('\n');
      var LAUB_FARBE = [
        'vec3 gsK;',
        'if ( aB.z < 0.5 ) {',
        '  gsK = mix( mix( gsF0, gsF3, gsFrueh ), mix( gsF1, gsF2, aB.w ), clamp( gsHerbst * ( 0.8 + 0.9 * aB.w ), 0.0, 1.0 ) );',
        '  gsK *= ( 0.3 + 0.85 * aB.y ) * ( 0.86 + 0.28 * aB.x );',
        '  gsK = mix( gsK, vec3( 0.86, 0.91, 0.98 ), gsSchnee * 0.75 * smoothstep( 0.45, 0.95, abs( normalize( gsM * normal ).y ) ) );',
        '} else if ( aB.z < 2.5 ) {',
        '  gsK = mix( gsF1, gsF2, aB.w ) * ( aB.z < 1.5 ? 1.0 : 0.62 + 0.3 * aB.y );',
        '  gsK = mix( gsK, vec3( 0.8, 0.85, 0.92 ), gsSchnee * 0.55 * step( 1.5, aB.z ) );',
        '} else {',
        '  float gsR = length( position.xz );',
        '  gsK = mix( vec3( 0.9, 0.86, 0.84 ), vec3( 0.92, 0.36, 0.52 ), smoothstep( 0.3, 0.95, gsR ) * ( 0.5 + 0.5 * aB.w ) ) * ( 0.55 + 0.25 * aB.y );',
        '  gsK = mix( vec3( 0.95, 0.68, 0.06 ), gsK, smoothstep( 0.17, 0.26, gsR ) );',
        '}',
        'gsFarbe = gsK * ( 1.0 + gsHell * ( 1.0 - step( 0.5, abs( aB.z - gsHellArt ) ) ) );'
      ].join('\n');
      function laubFlick(m, mitFarbe) {
        m.onBeforeCompile = function (sh) {
          for (var k in U) sh.uniforms[k] = U[k];
          sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\n' + LAUB_KOPF)
            .replace('#include <begin_vertex>', '#include <begin_vertex>\n' + LAUB_ORT + (mitFarbe ? '\n' + LAUB_FARBE : ''));
          if (mitFarbe) {
            sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 gsFarbe;\nuniform float gsDurch;')
              .replace('vec4 diffuseColor = vec4( diffuse, opacity );', 'vec4 diffuseColor = vec4( gsFarbe, opacity );')
              .replace('vec3 totalEmissiveRadiance = emissive;', 'vec3 totalEmissiveRadiance = emissive + gsFarbe * gsDurch;');   // Licht scheint durch das Blatt
          }
        };
        m.customProgramCacheKey = function () { return 'gs-baum-laub' + (mitFarbe ? '1' : '0'); };
        return m;
      }
      var laubMat = laubFlick(new T.MeshLambertMaterial({ color: 0xffffff, side: T.DoubleSide }), true);
      var laubTiefe = q.schatten ? laubFlick(new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking, side: T.DoubleSide }), false) : null;

      /* Rinde, Wiese: Schnee legt sich auf alles, was nach oben schaut */
      function schneeFlick(m, name) {
        m.onBeforeCompile = function (sh) {
          sh.uniforms.gsSchnee = U.gsSchnee;
          sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying float gsAuf;')
            .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\ngsAuf = normalize( mat3( modelMatrix ) * objectNormal ).y;');
          sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float gsAuf;\nuniform float gsSchnee;')
            .replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.9, 0.94, 1.0 ), gsSchnee * 0.8 * smoothstep( 0.62, 0.95, gsAuf ) );');
        };
        m.customProgramCacheKey = function () { return 'gs-baum-schnee-' + name; };
        return m;
      }
      var birkenTex = null;
      function birkenTextur() {                                     // weisse Rinde mit dunklen Querbaendern (Korkporen) und Astnarben
        var c = document.createElement('canvas'); c.width = 128; c.height = 512;
        var x = c.getContext('2d'), z = H.zufall(5), i, k;
        x.fillStyle = '#f1eee4'; x.fillRect(0, 0, 128, 512);
        for (i = 0; i < 300; i++) { x.fillStyle = 'rgba(128,118,104,' + (0.05 + z() * 0.13).toFixed(3) + ')'; x.fillRect(z() * 128, z() * 512, 8 + z() * 60, 1 + z() * 2); }
        for (i = 0; i < 46; i++) {
          var bx = z() * 128, by = z() * 512, bw = 12 + z() * 56, bh = 3 + z() * 7;
          x.fillStyle = 'rgba(36,30,26,' + (0.55 + z() * 0.4).toFixed(3) + ')';
          for (k = -1; k <= 1; k++) { x.beginPath(); x.ellipse(bx + k * 128, by, bw / 2, bh / 2, 0, 0, Math.PI * 2); x.fill(); }
        }
        for (i = 0; i < 4; i++) {                                    // Astnarbe: dunkles Dreieck mit „Bart"
          var nx = 20 + z() * 88, ny = 40 + i * 120 + z() * 40;
          x.fillStyle = 'rgba(28,24,21,0.92)'; x.beginPath(); x.moveTo(nx - 13, ny); x.quadraticCurveTo(nx, ny - 15, nx + 13, ny); x.quadraticCurveTo(nx, ny + 7, nx - 13, ny); x.fill();
          x.strokeStyle = 'rgba(40,34,30,0.7)'; x.lineWidth = 2; x.beginPath(); x.moveTo(nx - 22, ny + 11); x.quadraticCurveTo(nx, ny - 5, nx + 22, ny + 11); x.stroke();
        }
        var t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.encoding = T.sRGBEncoding; t.anisotropy = 4;
        return t;
      }
      /** Vier Rindenstoffe je Baum (Stamm, Aeste, Zweige, Wurzeln): eigene Materialien, damit jedes Teil fuer sich aufleuchten kann. */
      function rindenMat(id, teil) {
        var m;
        if (teil === 'wurzel') m = H.haut({ art: 'faser', ecken: true, rau: 0.9, relief: 0.012, mass: [1, 1] });
        else if (id === 'birke') { m = H.haut({ art: null, ecken: true, rau: 0.72 }); if (!birkenTex) birkenTex = birkenTextur(); m.map = birkenTex; }
        else if (id === 'buche') m = H.haut({ art: 'glatt', ecken: true, rau: 0.8, relief: 0.006 });
        else m = H.haut({ art: 'borke', ecken: true, rau: 0.95, relief: teil === 'stamm' ? 0.035 : 0.015 });
        m.emissive = new T.Color('#b08a48'); m.emissiveIntensity = 0;
        return teil === 'wurzel' ? m : schneeFlick(m, id + (m.isMeshStandardMaterial ? 's' : 'l'));
      }

      /* ---------- 4 · Blattformen ---------- */
      var _l = V(0, 0, 0), _s = V(0, 0, 0), _q = V(0, 0, 0), _o = V(0, 0, 0), Y = V(0, 1, 0);
      function drei(P, a, b, c) { P.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z); }
      /** Ein Blatt: Stielansatz o, Laengsrichtung l, Seite s, Normale n. Laenge L, halbe Breite wB, breiteste Stelle bei `breit`, Falz = Rinne der Mittelrippe. */
      function blatt(P, o, l, s, n, L, wB, breit, falz, fein) {
        var Bp = o.clone(), Tp = o.clone().addScaledVector(l, L), mi = o.clone().addScaledVector(l, L * breit);
        var Rp = mi.clone().addScaledVector(s, wB).addScaledVector(n, falz * wB), Lp = mi.clone().addScaledVector(s, -wB).addScaledVector(n, falz * wB);
        if (fein) {                                                 // eifoermig: Grund, breiteste Stelle, Schulter, Spitze
          var sch = o.clone().addScaledVector(l, L * (breit + (1 - breit) * 0.58)), R2 = sch.clone().addScaledVector(s, wB * 0.6).addScaledVector(n, falz * wB * 0.6), L2 = sch.clone().addScaledVector(s, -wB * 0.6).addScaledVector(n, falz * wB * 0.6);
          drei(P, Bp, Rp, R2); drei(P, Bp, R2, Tp); drei(P, Bp, Tp, L2); drei(P, Bp, L2, Lp);
        } else { drei(P, Bp, Rp, Tp); drei(P, Bp, Tp, Lp); }
      }
      function ausDreiecken(P) { var geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute(P, 3)); geo.computeVertexNormals(); return geo; }
      /** Ein Bueschel Blaetter an einem gedachten Zweigstueck entlang +Y (Laenge 1). Je Stufe 3, 4 oder 5 Blaetter. */
      function bueschelGeo(bl) {
        var nB = [3, 3, 5][q.stufe], fein = q.stufe > 0, P = [], k;
        if (bl.nadel) return wedelGeo();
        for (k = 0; k < nB; k++) {
          var letzt = k === nB - 1, y = 0.06 + 0.7 * k / (nB - 1), az = bl.zwei ? (k % 2 ? 0.3 : Math.PI - 0.3) + k * 0.2 : k * 2.4 + 0.5, ne = letzt ? 0.15 : bl.neig;
          _l.set(Math.sin(ne) * Math.cos(az), Math.cos(ne), Math.sin(ne) * Math.sin(az)).normalize();
          _s.crossVectors(_l, Y); if (_s.lengthSq() < 1e-4) _s.set(1, 0, 0); _s.normalize(); _q.crossVectors(_s, _l).normalize();
          _o.set(0, letzt ? 0.78 : y, 0).addScaledVector(_l, bl.stiel);
          blatt(P, _o, _l, _s, _q, bl.L * (letzt ? 1.05 : 0.88 + 0.1 * (k % 3)), bl.w, bl.breit, bl.falz, fein);
        }
        return ausDreiecken(P);
      }
      /** Fichtenzweig: ein flacher Wedel aus einem Mitteltrieb und Seitentrieben, leicht haengend. */
      function wedelGeo() {
        var fein = q.stufe === 2, P = [], k, seiten = q.stufe === 0 ? 2 : 4;
        _q.set(0, 0, 1); _l.set(0, 1, 0); _s.set(1, 0, 0); _o.set(0, 0, 0);
        blatt(P, _o, _l, _s, _q, 1, 0.085, 0.38, 0.5, fein);
        for (k = 0; k < seiten; k++) {
          var se = k % 2 ? 1 : -1, y = k < 2 ? 0.2 : 0.5, wk = k < 2 ? 0.8 : 0.66, L = k < 2 ? 0.62 : 0.42;
          _l.set(se * Math.sin(wk), Math.cos(wk), -0.16).normalize(); _s.crossVectors(_l, _q).normalize(); _o.set(0, y, 0);
          blatt(P, _o, _l, _s, _q, L, 0.07, 0.4, 0.5, fein);
        }
        return ausDreiecken(P);
      }
      function einBlattGeo(bl) { var P = []; _o.set(0, 0, 0); _l.set(0, 1, 0); _s.set(1, 0, 0); _q.set(0, 0, 1); blatt(P, _o, _l, _s, _q, 1, 0.42, bl ? bl.breit : 0.45, 0.25, q.stufe > 0); return ausDreiecken(P); }
      /** Zwei Apfelblueten: je fuenf Kronblaetter um die Achse +Y. */
      function blueteGeo() {
        var P = [], k, j, B = V(0, 0, 0), a = V(0, 0, 0), b = V(0, 0, 0), U2 = [[0.55, -0.42], [0.93, -0.2], [0.93, 0.2], [0.55, 0.42]];   // Umriss eines Kronblatts: (Abstand von der Mitte, quer)
        function pkt(v, wk, r, qr, heb) { var c = Math.cos(wk), sn = Math.sin(wk); return v.set(c * r - sn * qr, 0.22 * r * r + heb, sn * r + c * qr); }
        for (k = 0; k < 5; k++) {
          var wk = k * Math.PI * 0.4, heb = (k % 2) * 0.02 + (k === 4 ? 0.01 : 0);        // leicht gestaffelt: die Blaetter ueberlappen, ohne zu flimmern
          pkt(B, wk, 0.06, 0, heb);
          for (j = 0; j < 3; j++) { pkt(a, wk, U2[j][0], U2[j][1], heb); pkt(b, wk, U2[j + 1][0], U2[j + 1][1], heb); drei(P, B, b, a); }
        }
        for (k = 0; k < 5; k++) { B.set(0, 0.1, 0); a.set(Math.cos(k * 1.2566) * 0.24, 0.07, Math.sin(k * 1.2566) * 0.24); b.set(Math.cos((k + 1) * 1.2566) * 0.24, 0.07, Math.sin((k + 1) * 1.2566) * 0.24); drei(P, B, b, a); }   // Mitte: Staubblaetter
        return ausDreiecken(P);
      }

      /* ---------- 5 · Boden: Wand, Ballen, Wiese, Gras, Steine, Streu, Schnee (fuer alle Baeume gleich) ---------- */
      var bodenG = new T.Group(); bodenG.position.y = M.boden; g.add(bodenG);
      function erdfarbe(c, d, x, z) {                               // d = Tiefe unter der Wiese (Einheiten): oben dunkler Humus, darunter hellerer Unterboden
        var wl = 0.03 * H.rausch(x * 2.1, z * 2.1, 7), n = 0.86 + 0.28 * H.wolke(x * 3, d * 6, z * 3 + 2, 3);
        var a = H.klemm((d - 0.035) / 0.03, 0, 1), b = H.klemm((d - 0.17 - wl) / 0.09, 0, 1), e = H.klemm((d - 0.6 - wl * 2) / 0.2, 0, 1);
        var r = 0.13 + 0.1 * a, gg = 0.09 + 0.065 * a, bb = 0.06 + 0.035 * a;                   // Streu → Oberboden
        r += (0.5 - r) * b; gg += (0.35 - gg) * b; bb += (0.2 - bb) * b;                         // → Unterboden
        r += (0.5 - r) * e; gg += (0.45 - gg) * e; bb += (0.38 - bb) * e;                         // → Gestein
        c.r = r * n; c.g = gg * n; c.b = bb * n;
      }
      var erdMat = H.haut({ art: 'boden', ecken: true, rau: 1, relief: 0.03, mass: [1, 1], doppelt: true });
      erdMat.emissive = new T.Color('#a07848'); erdMat.emissiveIntensity = 0;
      var wiesenMat = schneeFlick(H.haut({ art: 'boden', ecken: true, rau: 1, relief: 0.02, mass: [1, 1] }), 'wiese');
      var jahrWiese = [new T.Color('#9fd060'), new T.Color('#7fba4a'), new T.Color('#b0b04e'), new T.Color('#a9a888')];   // Fruehling, Sommer, Herbst, Winter
      (function () {
        var B = Bau(), nx = q.seg(60), ny = q.seg(12), ix, iy, x, y, t0, ob, R = M.rand, c = _fc;
        /* Wand: die Schnittflaeche bei z = 0 */
        for (ix = 0; ix <= nx; ix++) {
          x = -R + 2 * R * ix / nx; t0 = tiefBei(x); ob = hoeheBei(x, 0);
          for (iy = 0; iy <= ny; iy++) {
            var v = iy / ny; y = ob - v * (t0 + ob) * (1 + 0.04 * H.rausch(x * 3, 1.1, 2) * v);
            B.p.push(x, y, 0.014 * H.rausch(x * 7, y * 7, 4) * Math.sin(Math.PI * Math.min(1, v * 3) * 0.5)); B.u.push(x * 0.9, y * 0.9);
            erdfarbe(c, ob - y, x, 0); var dunkel = 1 - 0.35 * v * v; B.c.push(c.r * dunkel, c.g * dunkel, c.b * dunkel);
          }
        }
        for (ix = 0; ix < nx; ix++) for (iy = 0; iy < ny; iy++) { var a = ix * (ny + 1) + iy, b2 = a + ny + 1; B.i.push(a, a + 1, b2, a + 1, b2 + 1, b2); }
        /* Ballen: die Rueckseite, ein halber Drehkoerper */
        var na = q.seg(30), nr = q.seg(9), ia, ir, basis = B.p.length / 3;
        for (ia = 0; ia <= na; ia++) {
          var wk = Math.PI + Math.PI * ia / na;
          for (ir = 0; ir <= nr; ir++) {
            var rr = R * (1 - ir / nr) * (1 + 0.03 * H.rausch(wk * 3, ir * 0.7, 9)), px = rr * Math.cos(wk), pz = rr * Math.sin(wk);
            y = ir === 0 ? 0 : -tiefBei(rr) * (1 + 0.05 * H.rausch(px * 2, pz * 2, 5));
            B.p.push(px, y, pz); B.u.push(wk * 1.4, ir / nr * 1.2);
            erdfarbe(c, -y, px, pz); var dk = 0.8 - 0.4 * ir / nr; B.c.push(c.r * dk, c.g * dk, c.b * dk);
          }
        }
        for (ia = 0; ia < na; ia++) for (ir = 0; ir < nr; ir++) { var e = basis + ia * (nr + 1) + ir, f = e + nr + 1; B.i.push(e, f, e + 1, f, f + 1, e + 1); }
        var erde = netz(B, erdMat); erde.receiveShadow = q.schatten; bodenG.add(erde);
        /* Wiese: halbe Scheibe hinter dem Schnitt */
        var W = Bau(), nw = q.seg(9), nq = q.seg(34);
        for (ir = 0; ir <= nw; ir++) for (ia = 0; ia <= nq; ia++) {
          var r2 = R * Math.pow(ir / nw, 0.8) * (ir === nw ? 1 + 0.03 * H.rausch(ia * 0.6, 2, 9) : 1), w2 = Math.PI + Math.PI * ia / nq, qx = r2 * Math.cos(w2), qz = Math.min(0, r2 * Math.sin(w2));
          W.p.push(qx, hoeheBei(qx, qz) + (ir === nw ? -0.012 : 0), qz); W.u.push(qx * 1.6, qz * 1.6);
          var gn = 0.78 + 0.3 * H.wolke(qx * 2.2, qz * 2.2, 4, 3); W.c.push(0.5 * gn, 0.62 * gn, 0.34 * gn);
        }
        for (ir = 0; ir < nw; ir++) for (ia = 0; ia < nq; ia++) { var m0 = ir * (nq + 1) + ia, m1 = m0 + nq + 1; W.i.push(m0, m0 + 1, m1, m0 + 1, m1 + 1, m1); }
        var wiese = netz(W, wiesenMat); wiese.receiveShadow = q.schatten; bodenG.add(wiese);
      })();
      /* Gras: Bueschel aus drei Halmen */
      var grasMat = new T.MeshLambertMaterial({ color: 0xffffff, vertexColors: true, side: T.DoubleSide });
      var jahrGras = [new T.Color('#8fce4c'), new T.Color('#6aa83a'), new T.Color('#a8a848'), new T.Color('#b9b596')];
      (function () {
        var P = [], C = [], k, z = H.zufall(31), fein = q.stufe > 0;
        for (k = 0; k < 3; k++) {
          var wk = k * 2.1 + 0.4, nx = Math.cos(wk), nz = Math.sin(wk), b = 0.11, h = 0.8 + 0.2 * k, kn = 0.3 + 0.12 * k;      // Fuss, Hoehe, wie weit sich der Halm neigt
          var f1 = [nx * 0.12 - nz * b, 0, nz * 0.12 + nx * b], f2 = [nx * 0.12 + nz * b, 0, nz * 0.12 - nx * b], mi = [nx * (0.12 + kn * 0.35), h * 0.55, nz * (0.12 + kn * 0.35)], sp = [nx * (0.12 + kn), h, nz * (0.12 + kn)];
          if (fein) {
            var m1 = [mi[0] - nz * b * 0.6, mi[1], mi[2] + nx * b * 0.6], m2 = [mi[0] + nz * b * 0.6, mi[1], mi[2] - nx * b * 0.6];
            P.push(f1[0], f1[1], f1[2], f2[0], f2[1], f2[2], m1[0], m1[1], m1[2], f2[0], f2[1], f2[2], m2[0], m2[1], m2[2], m1[0], m1[1], m1[2], m1[0], m1[1], m1[2], m2[0], m2[1], m2[2], sp[0], sp[1], sp[2]);
            C.push(0.3, 0.42, 0.2, 0.3, 0.42, 0.2, 0.62, 0.78, 0.36, 0.3, 0.42, 0.2, 0.62, 0.78, 0.36, 0.62, 0.78, 0.36, 0.62, 0.78, 0.36, 0.62, 0.78, 0.36, 1, 1, 0.6);
          } else { P.push(f1[0], f1[1], f1[2], f2[0], f2[1], f2[2], sp[0], sp[1], sp[2]); C.push(0.3, 0.42, 0.2, 0.3, 0.42, 0.2, 1, 1, 0.6); }
        }
        var geo = ausDreiecken(P); geo.setAttribute('color', new T.Float32BufferAttribute(C, 3));
        var n = [520, 950, 1500][q.stufe], gras = new T.InstancedMesh(geo, grasMat, n), d = new T.Object3D(), fc = new T.Color(), i;
        for (i = 0; i < n; i++) {
          var kante = i < n * 0.16, r = kante ? 0 : M.rand * Math.sqrt(z()) * 0.985, a = Math.PI + Math.PI * z(), x = kante ? (z() * 2 - 1) * M.rand * 0.98 : r * Math.cos(a), zz = kante ? -z() * 0.05 : r * Math.sin(a);
          var hh = (0.07 + 0.08 * z()) * (0.7 + 0.5 * H.wolke(x * 1.3, zz * 1.3, 8, 2));
          d.position.set(x, hoeheBei(x, zz) - 0.004, zz); d.rotation.set((z() - 0.5) * 0.3, z() * 6.3, (z() - 0.5) * 0.3); d.scale.set(0.085 + z() * 0.05, hh, 0.085 + z() * 0.05); d.updateMatrix();
          gras.setMatrixAt(i, d.matrix); var f = 0.75 + z() * 0.45; fc.setRGB(f * (0.9 + z() * 0.25), f, f * 0.85); gras.setColorAt(i, fc);
        }
        gras.frustumCulled = false; gras.receiveShadow = q.schatten; bodenG.add(gras);
      })();
      /* Steine in der Wand */
      var steinMat = H.haut({ art: 'glatt', farbe: '#8b877c', rau: 0.95, relief: 0.01 });
      var zs = H.zufall(53);
      var steine = H.zellen({
        form: 'kugel', n: 20, material: steinMat, unruhe: 0.22, samen: 6,
        setze: function (n, o) {
          var x = (zs() * 2 - 1) * M.rand * 0.82, t0 = tiefBei(x), dd = (n < 4 ? 0.2 + zs() * 0.25 : 0.5 + zs() * 0.45) * t0, gr = 0.045 + zs() * 0.08 * (dd / t0);
          if (Math.abs(x) < 0.25 && dd < 0.35) return false;
          o.position.set(x, -dd, 0.004 + gr * 0.12); o.scale.set(gr * (1.1 + zs() * 0.9), gr * (0.6 + zs() * 0.5), gr * 0.8); o.rotation.set(0, 0, (zs() - 0.5) * 0.9);
        },
        farbe: function (n, c) { var f = 0.75 + zs() * 0.4; c.setRGB(f, f * 0.98, f * 0.93); }
      });
      steine.receiveShadow = q.schatten; bodenG.add(steine);
      /* Laubstreu (liegt ab Herbst) und Schneeflecken (Winter) */
      function laubNetz(geo, n, art, setze) {                       // InstancedMesh mit dem Laubstoff; setze(i, d, ab) legt Ort und aB fest
        var m = new T.InstancedMesh(geo, laubMat, n), d = new T.Object3D(), ab = new Float32Array(n * 4), i, o = { x: 0, y: 0.5, w: 0 };
        for (i = 0; i < n; i++) { d.position.set(0, 0, 0); d.rotation.set(0, 0, 0); d.scale.set(1, 1, 1); o.x = 0; o.y = 0.5; o.w = 0; setze(i, d, o); d.updateMatrix(); m.setMatrixAt(i, d.matrix); ab[i * 4] = o.x; ab[i * 4 + 1] = o.y; ab[i * 4 + 2] = art; ab[i * 4 + 3] = o.w; }
        geo.setAttribute('aB', new T.InstancedBufferAttribute(ab, 4));
        m.frustumCulled = false; return m;
      }
      var zl = H.zufall(67);
      var streu = laubNetz(einBlattGeo(null), [90, 170, 280][q.stufe], 2, function (i, d, o) {
        var r = 0.12 + 1.6 * Math.pow(zl(), 0.7), a = Math.PI + Math.PI * zl(), x = r * Math.cos(a), z = r * Math.sin(a);
        if (i % 9 === 0) { x = (zl() * 2 - 1) * 1.5; z = -zl() * 0.04; }
        d.position.set(x, hoeheBei(x, z) + 0.012 + zl() * 0.012, z); d.rotation.set(Math.PI / 2 + (zl() - 0.5) * 0.5, 0, zl() * 6.3); d.scale.setScalar(0.06 + zl() * 0.035);
        o.x = 0.05 + 0.9 * zl(); o.y = zl(); o.w = zl();
      });
      streu.receiveShadow = q.schatten; bodenG.add(streu);
      var schneeMat = new T.MeshLambertMaterial({ color: 0xf2f6ff, emissive: 0x8a98b0, emissiveIntensity: 0.25 });
      var schnee = (function () {
        var teile = [], z = H.zufall(71), i;
        for (i = 0; i < 16; i++) {
          var r = 0.3 + 1.55 * Math.sqrt(z()), a = Math.PI + Math.PI * (i + z()) / 16, x = r * Math.cos(a), zz = Math.min(-0.02, r * Math.sin(a)), gr = 0.22 + z() * 0.3;
          var k = new T.SphereGeometry(1, q.seg(10), q.seg(6), 0, Math.PI * 2, 0, Math.PI / 2);
          H.verforme(k, 0.12, 2.3, i); teile.push(H.lege(k, x, hoeheBei(x, zz) - 0.004, zz * 0.98 - gr * 0.3, gr * (1 + z() * 0.5), 0.035 + z() * 0.02, gr * 0.7));
        }
        var m = new T.Mesh(H.zusammen(teile), schneeMat); m.visible = false; m.receiveShadow = q.schatten; bodenG.add(m); return m;
      })();

      /* ---------- 6 · Ein Baum wird gerechnet ---------- */
      var baumG = new T.Group(); baumG.position.y = M.boden; g.add(baumG);
      var gebaut = {}, stroeme = [], folgeStoff = null;
      var knospenMat = new T.MeshLambertMaterial({ color: 0x5a3018, emissive: 0xb08a48, emissiveIntensity: 0 });
      var _d = new T.Object3D();

      function baueArt(id) {
        var S = ARTEN[id], rnd = H.zufall(S.samen), Hh = S.hoch, i, k;
        var bSt = Bau(), bA = Bau(), bZ = Bau(), bW = Bau(), aeste = [], anker = [], spitzen = [], hauptwurzeln = [];
        var ebeneJetzt = 0;
        function farbe(c, p, r) { S.rinde(c, p.y, r, ebeneJetzt); c.r = Math.pow(c.r, 2.2); c.g = Math.pow(c.g, 2.2); c.b = Math.pow(c.b, 2.2); }   // die Tabelle nennt Bildschirmfarben
        function farbeW(c, p, r) { var k2 = H.klemm(r / 0.04, 0, 1), n = 0.88 + 0.24 * H.rausch(p.x * 6, p.y * 6, p.z * 6); c.r = Math.pow((0.82 - 0.3 * k2) * n, 2.2); c.g = Math.pow((0.7 - 0.3 * k2) * n, 2.2); c.b = Math.pow((0.52 - 0.26 * k2) * n, 2.2); }

        /* Stamm: laeuft unter dem Boden in einen kurzen Stock aus */
        var nSt = q.seg(18), hSt = Hh * S.stammBis, stPts = [V(0, -0.34, 0), V(0, -0.2, 0), V(0, -0.09, 0)], stRad = [0.012, S.r0 * 0.55, S.r0 * 1.05];
        function stammRadius(u) { return S.r0 * (1 - (1 - S.stammEnd) * Math.pow(u, 0.9)) + S.r0 * 0.6 * Math.exp(-u * hSt / 0.085); }
        for (i = 0; i <= nSt; i++) {
          var u = i / nSt, wand = Math.sin(u * Math.PI) * u;
          stPts.push(V(H.rausch(u * 2.6, S.samen, 1) * S.krumm * hSt * wand * 2, u * hSt, H.rausch(u * 2.6, S.samen, 6) * S.krumm * hSt * wand * 2)); stRad.push(stammRadius(u));
        }
        ebeneJetzt = 0; rohrIn(bSt, stPts, stRad, RUND[0], farbe, S.uRep, S.vMass);
        aeste.push({ pts: stPts, rad: stRad, elt: -1, bei: 0, eb: 0 });

        function querzu(tg, roll, flachSeite) {                      // Einheitsvektor quer zu tg; flachSeite ±1 = waagrecht nach links/rechts
          var e1 = V(0, 0, 0).crossVectors(tg, Math.abs(tg.y) < 0.95 ? Y : V(1, 0, 0)).normalize();
          if (flachSeite) return e1.multiplyScalar(flachSeite);
          var e2 = V(0, 0, 0).crossVectors(tg, e1);
          return e1.multiplyScalar(Math.cos(roll)).addScaledVector(e2, Math.sin(roll));
        }
        function aufAst(a, u, ziel) {                                 // Punkt, Richtung und Radius an der Stelle u eines Astes
          var n = a.pts.length - 1, f = H.klemm(u, 0, 0.999) * n, i0 = Math.floor(f); f -= i0;
          ziel.p = a.pts[i0].clone().lerp(a.pts[i0 + 1], f); ziel.t = a.pts[i0 + 1].clone().sub(a.pts[i0]).normalize(); ziel.r = a.rad[i0] + (a.rad[i0 + 1] - a.rad[i0]) * f; ziel.i = i0;
          return ziel;
        }
        var ort = {};

        function zweig(start, dir, lang, r0, eb, elt, bei) {
          var P = S.eb[eb], n = P.glieder, pts = [start.clone()], rad = [r0], d = dir.clone().normalize(), p = start.clone(), ph = rnd() * 60, j, u2;
          for (j = 1; j <= n; j++) {
            u2 = j / n;
            d.y += (P.auf * (1 - u2) - P.haeng * u2) * 2 / n;
            d.x += H.rausch(ph + u2 * 2.3, 1.3, eb) * P.krumm * 2; d.y += H.rausch(ph + u2 * 2.3, 7.7, eb) * P.krumm; d.z += H.rausch(ph + u2 * 2.3, 4.1, eb) * P.krumm * 2;
            d.normalize(); p = p.clone().addScaledVector(d, lang / n); pts.push(p);
            rad.push(Math.max(0.0035, r0 * (1 - u2 * (1 - P.spitz))));
          }
          var ich = aeste.length, a = { pts: pts, rad: rad, elt: elt, bei: bei, eb: eb, lang: lang }; aeste.push(a);
          ebeneJetzt = eb;
          if (!(q.stufe === 0 && eb === 3)) rohrIn(eb === 1 ? bA : bZ, pts, rad, RUND[eb], farbe, 1, S.vMass);
          /* Kinder */
          if (eb < S.tief) {
            var K = S.eb[eb + 1], roll = rnd() * 6.3;
            for (j = 0; j < K.kinder; j++) {
              aufAst(a, K.von + (K.bis - K.von) * (j + 0.25 + 0.5 * rnd()) / K.kinder, ort);
              roll += 2.4 + (rnd() - 0.5) * 0.7;
              var se = querzu(ort.t, roll, K.flach ? (j % 2 ? 1 : -1) : 0), wk = grad(K.winkel[0] + rnd() * (K.winkel[1] - K.winkel[0]));
              var dk = ort.t.clone().multiplyScalar(Math.cos(wk)).addScaledVector(se, Math.sin(wk));
              var uu = (ort.i + 0.5) / n, lk = Math.max(K.min, lang * K.lang * (1 - K.ab * uu) * (0.8 + 0.4 * rnd()));
              zweig(ort.p, dk, lk, Math.max(0.0045, ort.r * K.dick), eb + 1, ich, ort.i);
            }
          } else spitzen.push(ich);
          /* Blattbueschel entlang des Zweigs */
          if (P.blatt > 0) {
            var nb = Math.max(1, Math.round(lang * P.blatt));
            for (j = 0; j < nb; j++) {
              aufAst(a, P.blattVon + (1 - P.blattVon) * (j + rnd()) / nb, ort);
              var qs = querzu(ort.t, rnd() * 6.3, S.bl.nadel ? (j % 2 ? 1 : -1) : 0);
              var db = ort.t.clone().multiplyScalar(S.bl.vor).addScaledVector(qs, S.bl.quer * (0.6 + 0.8 * rnd())); db.y += S.bl.heb; db.normalize();
              anker.push({ p: ort.p, d: db, ast: ich });
            }
          }
          return ich;
        }

        /* Aeste erster Ordnung: so lang, dass ihre Spitze die Huelle der Krone erreicht */
        var uAb = S.kronAb / S.stammBis, stamm = aeste[0], erste = [];
        for (i = 0; i < S.n1; i++) {
          var t = (i + 0.2 + 0.6 * rnd()) / S.n1, h = S.kronAb + (S.stammBis - S.kronAb) * t, uS = (3 + (h / S.stammBis) * nSt) / (nSt + 3);
          void uAb;
          aufAst(stamm, uS, ort);
          var az = S.quirl ? Math.floor(i / S.quirl) * 0.83 + (i % S.quirl) / S.quirl * Math.PI * 2 + (rnd() - 0.5) * 0.35 : i * 2.39996 + (rnd() - 0.5) * 0.5;
          var e = grad(S.neig(t) + (rnd() - 0.5) * 10), L = 0.6, hT;
          for (k = 0; k < 4; k++) { hT = H.klemm(h + L * Math.sin(e) * 0.85 / Hh, 0, 1.02); L = Math.max(0.16, S.huelle(hT)) / Math.max(0.24, Math.cos(e)); }
          if (e > 0.1) L = Math.min(L, (1.0 - h) * Hh / Math.sin(e) * 0.95 * (S.kuppel ? 0.55 + 0.45 * Math.pow(Math.sin(e), 4) : 1));   // Kuppel: nur die steilsten Aeste reichen bis ganz oben
          L = Math.max(0.14, L * (0.88 + 0.2 * rnd()));
          var dir = V(Math.cos(e) * Math.cos(az), Math.sin(e), Math.cos(e) * Math.sin(az));
          var r1 = Math.max(0.006, Math.min(ort.r * S.dick1, ort.r * 0.9) * (0.75 + 0.35 * Math.min(1, L / 1.2)));
          erste.push(zweig(ort.p.clone().addScaledVector(dir, ort.r * 0.3), dir, L, r1, 1, 0, ort.i));
        }

        /* Wurzelwerk: vorn (z > 0) liegt es frei vor der Wand, darum dort naeher an die Wand gerueckt */
        var Wz = S.wurzel;
        function wurzel(start, dir, lang, r0, eb) {
          var n = eb === 1 ? q.seg(9) : (eb === 2 ? 4 : 3), pts = [start.clone()], rad = [r0], d = dir.clone().normalize(), p = start.clone(), ph = rnd() * 40, j, u2;
          for (j = 1; j <= n; j++) {
            u2 = j / n;
            if (Wz.flach && eb === 1) d.y += (-0.04 - d.y) * 0.5;                                  // Flachwurzel: schwenkt in die Waagrechte
            d.x += H.rausch(ph + u2 * 2.6, 2.2, eb) * 0.22; d.y += H.rausch(ph + u2 * 2.6, 5.5, eb) * 0.14; d.z += H.rausch(ph + u2 * 2.6, 8.8, eb) * 0.22;
            d.normalize(); p = p.clone().addScaledVector(d, lang / n);
            var rr = Math.sqrt(p.x * p.x + p.z * p.z);
            if (rr > M.rand * 0.93) { p.x *= M.rand * 0.93 / rr; p.z *= M.rand * 0.93 / rr; rr = M.rand * 0.93; }
            var grund = -Math.min(Wz.tief + 0.1 * eb, tiefBei(rr) - 0.07);
            if (p.y < grund) { p.y = grund; d.y = Math.abs(d.y) * 0.3; }
            if (p.y > -0.035) { p.y = -0.035; d.y = -Math.abs(d.y); }
            pts.push(p); rad.push(Math.max(0.0035, r0 * (1 - u2 * 0.86)));
          }
          for (j = 0; j < pts.length; j++) if (pts[j].z > 0) pts[j] = pts[j].clone().setZ(pts[j].z * 0.6);
          if (!(q.stufe === 0 && eb === 3)) rohrIn(bW, pts, rad, eb === 1 ? RUND[1] : (eb === 2 ? RUND[2] : 3), farbeW, 1, 2);
          var a = { pts: pts, rad: rad };
          if (eb === 1) {
            hauptwurzeln.push(a);
            for (j = 0; j < Wz.kinder; j++) {
              aufAst(a, 0.22 + 0.7 * (j + rnd()) / Wz.kinder, ort);
              var se = querzu(ort.t, rnd() * 6.3, 0), dk = ort.t.clone().multiplyScalar(0.55).addScaledVector(se, 0.8); dk.y -= 0.25;
              wurzel(ort.p, dk, lang * (0.28 + 0.2 * rnd()), ort.r * 0.5, 2);
            }
            for (j = 0; j < Wz.senker; j++) {                                                       // Senker: von der flachen Wurzel senkrecht nach unten
              aufAst(a, 0.25 + 0.6 * (j + rnd()) / Wz.senker, ort);
              wurzel(ort.p, V((rnd() - 0.5) * 0.3, -1, (rnd() - 0.5) * 0.3), 0.22 + 0.2 * rnd(), ort.r * 0.55, 2);
            }
          } else if (eb === 2) {
            for (j = 0; j < 3; j++) { aufAst(a, 0.3 + 0.68 * (j + rnd()) / 3, ort); wurzel(ort.p, V(rnd() - 0.5, -0.4 - rnd() * 0.5, rnd() - 0.5), 0.09 + 0.1 * rnd(), 0.0055, 3); }
          }
        }
        for (i = 0; i < Wz.n; i++) {
          var wa = (i + 0.2 + 0.6 * rnd()) / Wz.n * Math.PI * 2 + 0.3, we = grad(Wz.neig[0] + (Wz.neig[1] - Wz.neig[0]) * ((i * 0.618 + 0.3) % 1));
          var wd = V(Math.cos(we) * Math.cos(wa), -Math.sin(we), Math.cos(we) * Math.sin(wa));
          wurzel(V(wd.x * S.r0 * 0.55, -0.045 - 0.05 * Math.sin(we), wd.z * S.r0 * 0.55), wd, Wz.lang[0] + rnd() * (Wz.lang[1] - Wz.lang[0]), S.r0 * Wz.dick * (0.75 + 0.4 * rnd()), 1);
        }

        /* Netze */
        var G = new T.Group(), mats = { stamm: rindenMat(id, 'stamm'), ast: rindenMat(id, 'ast'), zweig: rindenMat(id, 'zweig'), wurzel: rindenMat(id, 'wurzel') };
        var netze = [netz(bSt, mats.stamm), netz(bA, mats.ast), netz(bZ, mats.zweig), netz(bW, mats.wurzel)];
        for (i = 0; i < 4; i++) { netze[i].castShadow = q.schatten && i < 3; netze[i].receiveShadow = q.schatten; netze[i].frustumCulled = false; G.add(netze[i]); }

        /* Laub: Anker mischen, auf die Kappe kuerzen, Helligkeit aus der Lage in der Krone */
        for (i = anker.length - 1; i > 0; i--) { k = Math.floor(rnd() * (i + 1)); var tmp = anker[i]; anker[i] = anker[k]; anker[k] = tmp; }
        var nL = Math.min(S.kappe ? S.kappe[q.stufe] : KAPPE, anker.length), mehr = H.klemm(Math.sqrt(anker.length / nL), 1, 1.45) * [1.28, 1.22, 1][q.stufe];
        var mitteY = Hh * (S.kronAb + 1) / 2;
        function helligkeit(p) {
          var hr = p.y / Hh, env = Math.max(0.12, S.huelle(H.klemm(hr, 0, 1))), aussen = H.klemm(Math.sqrt(p.x * p.x + p.z * p.z) / env, 0, 1.1);
          var oben = H.klemm((hr - S.kronAb) / (1 - S.kronAb), 0, 1), l = Math.sqrt(p.x * p.x + (p.y - mitteY) * (p.y - mitteY) + p.z * p.z) || 1;
          var zurSonne = (p.x * LICHT.x + (p.y - mitteY) * LICHT.y + p.z * LICHT.z) / l;
          return H.klemm(0.02 + 0.56 * Math.pow(aussen, 2) + 0.3 * oben + 0.24 * zurSonne, 0, 1);
        }
        var laubGeo = bueschelGeo(S.bl);
        var laub = laubNetz(laubGeo, nL, 0, function (n, d, o) {
          var a = anker[n];
          d.position.copy(a.p); d.quaternion.setFromUnitVectors(Y, a.d); d.rotateY(rnd() * 6.3); d.scale.setScalar(S.bl.mass * mehr * (0.8 + 0.45 * rnd()));
          o.x = rnd(); o.y = helligkeit(a.p); o.w = rnd();
        });
        laub.castShadow = q.schatten; laub.receiveShadow = q.schatten; if (laubTiefe) laub.customDepthMaterial = laubTiefe;
        G.add(laub);

        /* Knospen an den Zweigspitzen */
        var nK = Math.min([160, 300, 520][q.stufe], spitzen.length), schritt = spitzen.length / Math.max(1, nK);
        var knGeo = q.stufe < 2 ? new T.ConeGeometry(0.5, 1, 4, 1) : new T.SphereGeometry(0.5, 5, 3); H.lege(knGeo, 0, 0.42, 0, 0.42, 1, 0.42);
        var knospen = new T.InstancedMesh(knGeo, knospenMat, Math.max(1, nK));
        for (i = 0; i < nK; i++) {
          var sa = aeste[spitzen[Math.floor(i * schritt)]], sp = sa.pts[sa.pts.length - 1], st = sp.clone().sub(sa.pts[sa.pts.length - 2]).normalize();
          _d.position.copy(sp); _d.quaternion.setFromUnitVectors(Y, st); _d.scale.setScalar(S.bl.nadel ? 0.034 : 0.05); _d.updateMatrix(); knospen.setMatrixAt(i, _d.matrix);
        }
        knospen.count = nK; knospen.frustumCulled = false; G.add(knospen);

        /* Blueten (Apfel) */
        var bluete = null;
        if (S.blueht) {
          var nBl = Math.min([220, 380, 620][q.stufe], Math.floor(nL / 3));
          bluete = laubNetz(blueteGeo(), nBl, 3, function (n, d, o) {
            var a = anker[n * 3];
            d.position.copy(a.p).addScaledVector(a.d, 0.03); d.quaternion.setFromUnitVectors(Y, a.d); d.rotateY(rnd() * 6.3); d.scale.setScalar(0.036 + rnd() * 0.012);
            o.x = rnd(); o.y = helligkeit(a.p); o.w = rnd();
          });
          G.add(bluete);
        }
        /* Fallende Blaetter (Herbst): starten irgendwo in der Krone */
        var fall = null;
        if (!S.immer) {
          fall = laubNetz(einBlattGeo(S.bl), [18, 34, 60][q.stufe], 1, function (n, d, o) {
            var a = anker[(n * 37) % nL];
            d.position.copy(a.p); d.rotation.set(rnd() * 6.3, rnd() * 6.3, rnd() * 6.3); d.scale.setScalar(S.bl.mass * S.bl.L * 0.95);
            o.x = rnd(); o.y = 1; o.w = rnd();
          });
          G.add(fall);
        }

        /* Orte der Teile (im Raum der Baumgruppe) */
        var O = {}, best, wert, bw;
        function waehle(liste, mass, holen) { best = null; bw = -1e9; for (var n = 0; n < liste.length; n++) { wert = mass(liste[n]); if (wert > bw) { bw = wert; best = liste[n]; } } return holen(best); }
        var hm = H.klemm((S.kronAb + 1) / 2 + 0.06, 0, 1);
        O.krone = V(0.08, Hh * hm, S.huelle(hm) * 0.8);
        O.stamm = V(0, Hh * S.kronAb * 0.6, stammRadius(S.kronAb * 0.6 / S.stammBis) * 0.95);
        O.rinde = V(-stammRadius(0.06) * 0.6, Hh * S.kronAb * 0.28, stammRadius(0.06) * 0.78);
        O.hals = V(stammRadius(0) * 0.35, 0.015, stammRadius(0) * 0.9);
        O.ast = waehle(erste, function (n) { var a = aeste[n], m = a.pts[2]; return m.z * 1.2 - Math.abs(m.x - 0.3) * 0.4 - m.y * 0.5 + a.rad[0] * 8; }, function (n) { var a = aeste[n]; return a.pts[2].clone().add(V(0, 0, a.rad[2])); });
        O.zweig = waehle(spitzen, function (n) { var p = aeste[n].pts, e = p[p.length - 1]; return e.z * 1.1 + e.x * 0.5 - e.y * 0.45; }, function (n) { var p = aeste[n].pts; return p[p.length - 1].clone(); });
        O.blatt = waehle(anker.slice(0, nL), function (a) { return a.p.z * 0.6 - a.p.x * 1.0 - (a.p.y - mitteY) * 0.7; }, function (a) { return a.p.clone().addScaledVector(a.d, S.bl.mass * 0.5); });
        O.bluete = waehle(anker.slice(0, S.blueht ? Math.floor(nL / 3) : nL).filter(function (a, n) { return !S.blueht || n % 1 === 0; }), function (a) { return a.p.z * 0.9 + a.p.x * 0.5 + (a.p.y - mitteY) * 0.45; }, function (a) { return a.p.clone().addScaledVector(a.d, 0.04); });
        if (S.blueht) O.bluete = waehle([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39], function (n) { var a = anker[n * 3]; return a.p.z * 0.9 + a.p.x * 0.5 + (a.p.y - mitteY) * 0.3; }, function (n) { var a = anker[n * 3]; return a.p.clone().addScaledVector(a.d, 0.05); });
        var hw = waehle(hauptwurzeln, function (a) { var m = a.pts[Math.floor(a.pts.length / 2)]; return m.z * 2 + m.x * 0.6 + a.rad[0] * 6; }, function (a) { return a; });
        O.wurzel = hw.pts[Math.floor(hw.pts.length * 0.45)].clone().add(V(0, 0, hw.rad[2]));
        O.boden = V(-1.25, -0.3, 0.03);

        /* Stroeme: am Holz entlang, auf der Seite zur Kamera — Wasser links, Zucker rechts am Stamm */
        function kette(n) {                                         // von der Zweigspitze bis zum Wurzelhals: Punkte und Radien
          var P = [], Rr = [], a = aeste[n], bis = a.pts.length - 1, j;
          while (a) { for (j = bis; j >= (a.elt < 0 ? 3 : 0); j--) { P.push(a.pts[j]); Rr.push(a.rad[j]); } if (a.elt < 0) break; bis = a.bei; a = aeste[a.elt]; }
          return { p: P, r: Rr };
        }
        function versetzt(K, seite) {                                // an die Oberflaeche ruecken
          var out = [], j, r;
          for (j = 0; j < K.p.length; j++) { r = K.r[j]; out.push(K.p[j].clone().add(V(seite * r * 0.6, 0, r * 0.88 + 0.014))); }
          return out;
        }
        function duenn(liste, n) { var out = [], j; for (j = 0; j < liste.length; j++) if (j % n === 0 || j === liste.length - 1) out.push(liste[j]); return out; }
        var vorn = spitzen.filter(function (n) { var p = aeste[n].pts; return p[p.length - 1].z > -0.15; }), wVorn = hauptwurzeln.filter(function (a) { return a.pts[a.pts.length - 1].z > -0.05; });
        if (wVorn.length < 2) wVorn = hauptwurzeln;
        function wurzelWeg(n, seite) { var a = wVorn[n % wVorn.length]; return versetzt({ p: a.pts, r: a.rad }, seite); }       // vom Wurzelhals zur Spitze
        var wWasser = [], wZucker = [], wZuckerAuf = [], wMineral = [], nW = 6;
        for (i = 0; i < nW; i++) {
          var sp1 = vorn[Math.floor((i + 0.5) / nW * vorn.length)], sp2 = vorn[Math.floor((i + 0.15) / nW * vorn.length)];
          var hoch = versetzt(kette(sp1), -1).reverse(), runter = versetzt(kette(sp2), 1);
          wWasser.push(H.bahn(duenn(wurzelWeg(i, -1).reverse().concat(hoch), 2)));
          var zw = duenn(runter.concat(wurzelWeg(i + 1, 1)), 2);
          wZucker.push(H.bahn(zw)); wZuckerAuf.push(H.bahn(zw.slice().reverse()));
          if (i < 3) wMineral.push(H.bahn(wurzelWeg(i * 2 + 1, -1).reverse().concat(hoch.slice(0, 4))));
        }
        /* Gase: nur an den Blaettern. CO₂ wandert hinein, Sauerstoff und Wasserdampf hinaus */
        var aussen = anker.slice(0, nL).filter(function (a) { return helligkeit(a.p) > 0.55 && a.p.z > -0.2; }), wCO2 = [], wO2 = [], wDampf = [], wLicht = [];
        if (aussen.length < 12) aussen = anker.slice(0, Math.max(12, nL));
        function hinaus(a, weit, heb, dreh) {
          var r = V(a.p.x, 0, a.p.z); if (r.lengthSq() < 0.01) r.set(0.3, 0, 0.3); r.normalize();
          var q1 = a.p.clone().addScaledVector(r, weit * 0.45).add(V(dreh * 0.12, heb * 0.3, 0)), q2 = a.p.clone().addScaledVector(r, weit).add(V(dreh * 0.2, heb, 0.1));
          return [a.p.clone(), q1, q2];
        }
        for (i = 0; i < 7; i++) {
          var a1 = aussen[Math.floor((i + 0.1) / 7 * aussen.length)], a2 = aussen[Math.floor((i + 0.45) / 7 * aussen.length)], a3 = aussen[Math.floor((i + 0.8) / 7 * aussen.length)];
          wCO2.push(H.bahn(hinaus(a1, 0.75, -0.05, i % 2 ? 1 : -1).reverse()));
          wO2.push(H.bahn(hinaus(a2, 0.8, 0.22, i % 2 ? -1 : 1)));
          if (i < 5) wDampf.push(H.bahn(hinaus(a3, 0.6, 0.5, 0)));
        }
        var sonnig = anker.slice(0, nL).filter(function (a) { var l = a.p.clone().sub(V(0, mitteY, 0)).normalize(); return l.dot(LICHT) > 0.45 && helligkeit(a.p) > 0.6; });
        if (sonnig.length < 10) sonnig = aussen;
        for (i = 0; i < 10; i++) { var sl = sonnig[Math.floor((i + 0.5) / 10 * sonnig.length)]; wLicht.push(new T.LineCurve3(sl.p.clone().addScaledVector(LICHT, 1.5), sl.p.clone())); }
        var gr = 0.034;
        var St = {
          licht: H.strom({ stoff: 'licht', bahn: wLicht, n: 9, tempo: 1.3, streuung: 0.03, groesse: 0.13, ende: 0.12, samen: S.samen + 1 }),
          wasser: H.strom({ stoff: 'wasser', bahn: wWasser, n: 30, tempo: 0.5, streuung: 0.006, groesse: gr * 0.8, ende: 0.04, samen: S.samen + 2 }),
          mineral: H.strom({ stoff: 'mineral', bahn: wMineral, n: 8, tempo: 0.34, streuung: 0.006, groesse: gr * 0.9, ende: 0.08, samen: S.samen + 3 }),
          zucker: H.strom({ stoff: 'zucker', bahn: wZucker, n: 16, tempo: 0.34, streuung: 0.006, groesse: gr * 0.95, ende: 0.04, samen: S.samen + 4 }),
          zuckerAuf: H.strom({ stoff: 'zucker', bahn: wZuckerAuf, n: 14, tempo: 0.3, streuung: 0.006, groesse: gr * 0.95, ende: 0.04, samen: S.samen + 5, staerke: 0 }),
          co2: H.strom({ stoff: 'co2', bahn: wCO2, n: 18, tempo: 0.16, streuung: 0.07, zittern: 0.03, groesse: gr * 0.85, samen: S.samen + 6 }),
          o2: H.strom({ stoff: 'o2', bahn: wO2, n: 18, tempo: 0.16, streuung: 0.07, zittern: 0.03, groesse: gr, samen: S.samen + 7 }),
          dampf: H.strom({ stoff: 'wasser', bahn: wDampf, n: 10, tempo: 0.15, streuung: 0.07, zittern: 0.03, groesse: gr * 0.8, samen: S.samen + 8 })
        };
        var liste = [];
        for (k in St) { G.add(St[k].objekt); liste.push(St[k]); stroeme.push(St[k]); }
        H.folge(liste, folgeStoff);
        return { id: id, S: S, G: G, mats: mats, laub: laub, bluete: bluete, fall: fall, O: O, St: St, liste: liste };
      }

      /* ---------- 7 · Zustand: Ziele setzen, im Bild weich nachfuehren ---------- */
      var JAHR = ['fruehling', 'sommer', 'herbst', 'winter'];
      /* Was die Jahreszeit bedeutet: [Fruehling, Sommer, Herbst, Winter]; laub = Laubbaeume, immer = Fichte */
      var TAFEL = {
        laub: { mass: [0.62, 1, 1, 1], weg: [-0.1, -0.1, 0.4, 1.1], herbst: [0, 0, 1, 1], frueh: [1, 0, 0, 0], fall: [0, 0, 1, 0], streu: [0, 0, 0.6, 1],
          tag: [0.5, 1, 0.4, 0], wasser: [0.5, 1, 0.45, 0.04], zucker: [0.12, 1, 0.8, 0.03], zuckerAuf: [1, 0, 0, 0] },
        immer: { mass: [1, 1, 1, 1], weg: [-0.1, -0.1, -0.1, -0.1], herbst: [0, 0, 0, 0], frueh: [0.85, 0, 0, 0], fall: [0, 0, 0, 0], streu: [0, 0, 0, 0],
          tag: [0.8, 1, 0.6, 0.12], wasser: [0.8, 1, 0.6, 0.1], zucker: [0.5, 1, 0.7, 0.08], zuckerAuf: [0.5, 0, 0, 0] }
      };
      var Zs = { art: null, ziel: 'buche', wachs: 1, jw: [0, 1, 0, 0], jz: [0, 1, 0, 0], bereit: false, hell: null };
      var orte = { krone: V(0, 1, 0.6), stamm: V(0, -0.4, 0.1), rinde: V(0, -0.6, 0.1), hals: V(0, M.boden, 0.1), ast: V(0.4, 0.5, 0.3), zweig: V(0.8, 0.4, 0.4), blatt: V(-0.5, 1, 0.6), bluete: V(0.5, 1.2, 0.5), wurzel: V(0.5, -1.2, 0.2), boden: V(-1.25, -1.25, 0.03) };
      function jahrWert(tafel) { return tafel[0] * Zs.jw[0] + tafel[1] * Zs.jw[1] + tafel[2] * Zs.jw[2] + tafel[3] * Zs.jw[3]; }
      /** Den gebauten Baum einhaengen: Farben, Orte der Teile. */
      function zeige(id) {
        var alt = Zs.art ? gebaut[Zs.art] : null, B = gebaut[id], k;
        if (alt) baumG.remove(alt.G);
        baumG.add(B.G); Zs.art = id;
        U.gsF0.value.set(B.S.f0).convertSRGBToLinear(); U.gsF1.value.set(B.S.f1).convertSRGBToLinear(); U.gsF2.value.set(B.S.f2).convertSRGBToLinear(); U.gsF3.value.set(B.S.f3).convertSRGBToLinear(); U.gsDurch.value = B.S.durch;
        for (k in orte) { orte[k].copy(B.O[k]); orte[k].y += M.boden; }
      }
      function waehleArt(id) {
        if (!ARTEN[id]) id = 'buche';
        if (!gebaut[id]) gebaut[id] = baueArt(id);
        Zs.ziel = id;
        if (!Zs.art) { zeige(id); Zs.wachs = 1; } else if (Zs.bereit && id !== Zs.art) w.sag('ba_sag_' + id);
      }
      function waehleJahr(id) {
        var n = Math.max(0, JAHR.indexOf(id)), i;
        for (i = 0; i < 4; i++) Zs.jz[i] = i === n ? 1 : 0;
        if (!Zs.bereit) for (i = 0; i < 4; i++) Zs.jw[i] = Zs.jz[i];
        w.stimmung(n === 3 ? { hell: 0.8, ton: '#bcd0ff' } : (n === 2 ? { hell: 0.92, ton: '#ffc890' } : { hell: 1 }));
        if (Zs.bereit) w.sag('ba_sag_' + JAHR[n]);
      }
      function ortVon(name) { return function (v) { return v.copy(orte[name]); }; }
      var HELL = { krone: ['laub', 'ast', 'zweig'], ast: ['ast'], zweig: ['zweig', 'knospe'], stamm: ['stamm'], rinde: ['stamm'], blaetter: ['laub'], bluete: ['bluete', 'knospe'], wurzelhals: ['stamm', 'wurzel'], wurzeln: ['wurzel'], boden: ['erde'] };
      var _c = new T.Color(), AN = { stamm: 0, ast: 0, zweig: 0, wurzel: 0, knospe: 0, erde: 0, laub: 0, bluete: 0 };

      /* ---------- 8 · Rueckgabe an den Kern ---------- */
      return {
        kamera: { auf: [0, 0.5, 0], abstand: 7.5, winkel: 14, hoehe: 5, min: 1.1, max: 15, hoeheMin: -14, hoeheMax: 62, schwenk: 2.6, nebel: [0.35, 5] },
        stoffe: ['licht', 'wasser', 'mineral', 'co2', 'o2', 'zucker'],
        teile: [
          { id: 'krone', titel: 'ba_krone', satz: 'ba_krone_s', mehr: 'ba_krone_m', ort: ortVon('krone'), rang: 1, blick: { abstand: 6.2, winkel: 16, hoehe: 10 } },
          { id: 'blaetter', nur: [{ jahr: ['sommer', 'fruehling', 'herbst'] }, { baum: 'fichte' }], titel: 'ba_blaetter', satz: 'ba_blaetter_s', mehr: 'ba_blaetter_m', ort: ortVon('blatt'), rang: 1, tiefer: 'blatt', blick: { abstand: 1.7, winkel: -14, hoehe: 8 } },
          { id: 'stamm', titel: 'ba_stamm', satz: 'ba_stamm_s', mehr: 'ba_stamm_m', ort: ortVon('stamm'), rang: 1, tiefer: 'stamm', blick: { abstand: 2.6, winkel: 12, hoehe: 4 } },
          { id: 'wurzeln', titel: 'ba_wurzeln', satz: 'ba_wurzeln_s', mehr: 'ba_wurzeln_m', ort: ortVon('wurzel'), rang: 1, tiefer: 'wurzel', blick: { abstand: 3.0, winkel: 10, hoehe: 0 } },
          { id: 'ast', titel: 'ba_ast', satz: 'ba_ast_s', ort: ortVon('ast'), rang: 2, blick: { abstand: 2.6, winkel: 18, hoehe: 6 } },
          { id: 'bluete', titel: 'ba_bluete', satz: 'ba_bluete_s', mehr: 'ba_bluete_m', ort: ortVon('bluete'), rang: 2, tiefer: 'bluete', blick: { abstand: 1.5, winkel: 16, hoehe: 10 } },
          { id: 'boden', titel: 'ba_boden', satz: 'ba_boden_s', mehr: 'ba_boden_m', ort: ortVon('boden'), rang: 2, blick: { abstand: 2.8, winkel: -8, hoehe: 2 } },
          { id: 'wurzelhals', titel: 'ba_hals', satz: 'ba_hals_s', ort: ortVon('hals'), rang: 2, blick: { abstand: 1.7, winkel: 14, hoehe: 4 } },
          { id: 'zweig', titel: 'ba_zweig', satz: 'ba_zweig_s', mehr: 'ba_zweig_m', ort: ortVon('zweig'), rang: 3, blick: { abstand: 1.25, winkel: 22, hoehe: 6 } },
          { id: 'rinde', titel: 'ba_rinde', satz: 'ba_rinde_s', mehr: 'ba_rinde_m', ort: ortVon('rinde'), rang: 3, blick: { abstand: 1.3, winkel: -16, hoehe: 4 } }
        ],
        regler: [
          { id: 'baum', titel: 'ba_r_baum', art: 'wahl', start: 'buche', wechsel: function (wert) { waehleArt(wert); },
            werte: [{ id: 'fichte', titel: 'ba_fichte' }, { id: 'buche', titel: 'ba_buche' }, { id: 'birke', titel: 'ba_birke' }, { id: 'pappel', titel: 'ba_pappel' }, { id: 'apfel', titel: 'ba_apfel' }] },
          { id: 'jahr', titel: 'ba_r_jahr', art: 'wahl', start: 'sommer', wechsel: function (wert) { waehleJahr(wert); Zs.bereit = true; },
            werte: [{ id: 'fruehling', titel: 'ba_fruehling' }, { id: 'sommer', titel: 'ba_sommer' }, { id: 'herbst', titel: 'ba_herbst' }, { id: 'winter', titel: 'ba_winter' }] }
        ],

        bild: function (dt, t) {
          var i, B, s, tf;
          /* Baumwechsel: der alte zieht sich zurueck, der neue waechst */
          if (Zs.art !== Zs.ziel) { Zs.wachs = Math.max(0, Zs.wachs - dt * 3.4); if (Zs.wachs <= 0.002) zeige(Zs.ziel); }
          else if (Zs.wachs < 1) Zs.wachs = Math.min(1, Zs.wachs + dt * (w.ruhig ? 4 : 1.15));
          s = H.gleiten(Zs.wachs); baumG.scale.set(0.02 + 0.98 * Math.pow(s, 0.7), 0.002 + 0.998 * s, 0.02 + 0.98 * Math.pow(s, 0.7));
          B = gebaut[Zs.art]; if (!B) return;
          /* Jahreszeit: vier Gewichte */
          for (i = 0; i < 4; i++) Zs.jw[i] = H.geh(Zs.jw[i], Zs.jz[i], 1.5, dt);
          tf = B.S.immer ? TAFEL.immer : TAFEL.laub;
          U.gsZeit.value = t; U.gsMass.value = jahrWert(tf.mass); U.gsWeg.value = jahrWert(tf.weg); U.gsHerbst.value = jahrWert(tf.herbst); U.gsFrueh.value = jahrWert(tf.frueh);
          U.gsFall.value = jahrWert(tf.fall); U.gsStreu.value = jahrWert(tf.streu); U.gsBluete.value = B.S.blueht ? Zs.jw[0] : 0; U.gsSchnee.value = Zs.jw[3];
          U.gsWind.value = w.ruhig ? 0.004 : 0.011 + 0.004 * Math.sin(t * 0.31);
          if (B.fall) B.fall.visible = U.gsFall.value > 0.01;
          if (B.bluete) B.bluete.visible = U.gsBluete.value > 0.01;
          streu.visible = U.gsStreu.value > 0.03;
          schnee.visible = Zs.jw[3] > 0.02; if (schnee.visible) schnee.scale.set(1, Zs.jw[3], 1);
          wiesenMat.color.copy(jahrWiese[0]).multiplyScalar(Zs.jw[0]); grasMat.color.copy(jahrGras[0]).multiplyScalar(Zs.jw[0]);
          for (i = 1; i < 4; i++) { wiesenMat.color.add(_c.copy(jahrWiese[i]).multiplyScalar(Zs.jw[i])); grasMat.color.add(_c.copy(jahrGras[i]).multiplyScalar(Zs.jw[i])); }
          /* Stroeme */
          var tag = jahrWert(tf.tag), St = B.St;
          St.licht.staerke = Math.min(1, tag * 1.6 + 0.25); St.co2.staerke = tag; St.o2.staerke = tag; St.dampf.staerke = tag;
          St.wasser.staerke = jahrWert(tf.wasser); St.mineral.staerke = St.wasser.staerke; St.zucker.staerke = jahrWert(tf.zucker); St.zuckerAuf.staerke = jahrWert(tf.zuckerAuf);
          for (i = 0; i < B.liste.length; i++) B.liste[i].takt(dt);
          /* Hervorhebung: das gewaehlte Teil leuchtet sanft */
          var puls = 0.5 + 0.5 * Math.sin(t * 2.6), halb = Zs.hell === 'krone' ? 0.5 : 1;
          B.mats.stamm.emissiveIntensity = AN.stamm * (0.1 + 0.12 * puls); B.mats.ast.emissiveIntensity = AN.ast * (0.14 + 0.16 * puls) * halb;
          B.mats.zweig.emissiveIntensity = AN.zweig * (0.16 + 0.18 * puls) * halb; B.mats.wurzel.emissiveIntensity = AN.wurzel * (0.12 + 0.14 * puls);
          knospenMat.emissiveIntensity = AN.knospe * (0.3 + 0.3 * puls); erdMat.emissiveIntensity = AN.erde * (0.05 + 0.06 * puls);
          U.gsHellArt.value = AN.laub ? 0 : (AN.bluete ? 3 : -1); U.gsHell.value = (AN.laub || AN.bluete) * (0.12 + 0.22 * puls);
        },
        folge: function (stoff) { folgeStoff = stoff; H.folge(stroeme, stoff); },
        zeigen: function (id) { var k, hl = id ? HELL[id] : null; Zs.hell = id; for (k in AN) AN[k] = hl && hl.indexOf(k) >= 0 ? 1 : 0; },
        weg: function () {                                           // Baeume, die gerade nicht in der Gruppe haengen, raeumt der Kern nicht
          for (var k in gebaut) if (gebaut[k].G.parent !== baumG) gebaut[k].G.traverse(function (o) { if (o.geometry) o.geometry.dispose(); if (o.material && o.material.dispose) o.material.dispose(); if (o.isInstancedMesh && o.dispose) o.dispose(); });
          if (birkenTex) birkenTex.dispose();
          if (laubTiefe) laubTiefe.dispose();
        }
      };
    }
  });

  /* ================================================================ Texte (de · fr · it · en · es) */
  A.texte({
    ba_titel: { de: 'Der Baum', fr: 'L’arbre', it: 'L’albero', en: 'The tree', es: 'El árbol' },
    ba_satz: {
      de: 'Ein Baum von der Krone bis zu den Wurzeln. Wähle die Baumart und die Jahreszeit.',
      fr: 'Un arbre, de la couronne aux racines. Choisis l’espèce et la saison.',
      it: 'Un albero, dalla chioma alle radici. Scegli la specie e la stagione.',
      en: 'A tree from crown to roots. Choose the species and the season.',
      es: 'Un árbol, de la copa a las raíces. Elige la especie y la estación.'
    },
    ba_mehr: {
      de: 'Das Bild zeigt einen jungen Baum. Der Boden ist vorn aufgeschnitten, damit du die Wurzeln siehst. Die Stoffe sind stark vergrössert gezeichnet; in Wirklichkeit sind sie unsichtbar.',
      fr: 'L’image montre un jeune arbre. Le sol est coupé à l’avant pour laisser voir les racines. Les substances sont dessinées très agrandies ; en réalité, elles sont invisibles.',
      it: 'L’immagine mostra un albero giovane. Il terreno è tagliato sul davanti per mostrare le radici. Le sostanze sono disegnate molto ingrandite; in realtà sono invisibili.',
      en: 'The picture shows a young tree. The soil is cut open at the front so that you can see the roots. The substances are drawn greatly enlarged; in reality they are invisible.',
      es: 'La imagen muestra un árbol joven. El suelo está cortado por delante para que veas las raíces. Las sustancias están dibujadas muy ampliadas; en realidad son invisibles.'
    },
    ba_q1: {
      de: 'Lehrbuch: Strasburger, Lehrbuch der Pflanzenwissenschaften (Springer)', fr: 'Manuel : Strasburger, Lehrbuch der Pflanzenwissenschaften (Springer)', it: 'Manuale: Strasburger, Lehrbuch der Pflanzenwissenschaften (Springer)',
      en: 'Textbook: Strasburger, Lehrbuch der Pflanzenwissenschaften (Springer)', es: 'Manual: Strasburger, Lehrbuch der Pflanzenwissenschaften (Springer)'
    },
    ba_q2: {
      de: 'Kutschera & Lichtenegger: Wurzelatlas mitteleuropäischer Waldbäume und Sträucher (Stocker)', fr: 'Kutschera & Lichtenegger : Wurzelatlas mitteleuropäischer Waldbäume und Sträucher (Stocker)', it: 'Kutschera & Lichtenegger: Wurzelatlas mitteleuropäischer Waldbäume und Sträucher (Stocker)',
      en: 'Kutschera & Lichtenegger: Wurzelatlas mitteleuropäischer Waldbäume und Sträucher (Stocker)', es: 'Kutschera & Lichtenegger: Wurzelatlas mitteleuropäischer Waldbäume und Sträucher (Stocker)'
    },
    ba_q3: {
      de: 'waldwissen.net (WSL, BFW, FVA, LWF): Beiträge zu Baumarten und Wurzeln', fr: 'waldwissen.net (WSL, BFW, FVA, LWF) : articles sur les essences et les racines', it: 'waldwissen.net (WSL, BFW, FVA, LWF): articoli su specie arboree e radici',
      en: 'waldwissen.net (WSL, BFW, FVA, LWF): articles on tree species and roots', es: 'waldwissen.net (WSL, BFW, FVA, LWF): artículos sobre especies arbóreas y raíces'
    },

    ba_krone: { de: 'Krone', fr: 'Couronne', it: 'Chioma', en: 'Crown', es: 'Copa' },
    ba_krone_s: {
      de: 'Die Krone hält die Blätter ins Licht. Jede Baumart baut sie anders, daran erkennst du viele Bäume schon von weitem.',
      fr: 'La couronne expose les feuilles à la lumière. Chaque espèce la construit à sa façon : on reconnaît ainsi beaucoup d’arbres de loin.',
      it: 'La chioma porta le foglie alla luce. Ogni specie la costruisce a modo suo: così riconosci molti alberi da lontano.',
      en: 'The crown holds the leaves up to the light. Each species builds it differently, so you can tell many trees from afar.',
      es: 'La copa lleva las hojas hacia la luz. Cada especie la construye a su manera: así reconoces muchos árboles desde lejos.'
    },
    ba_krone_m: {
      de: 'Bei der Fichte läuft der Stamm bis zur Spitze durch, die Krone wird ein Kegel. Bei der Buche teilt er sich in starke Äste, die Krone wölbt sich. Wer frei steht, wird breiter als im dichten Wald.',
      fr: 'Chez l’épicéa, le tronc monte jusqu’à la cime et la couronne forme un cône. Chez le hêtre, il se divise en grosses branches et la couronne s’arrondit. Un arbre isolé devient plus large qu’en forêt dense.',
      it: 'Nell’abete rosso il tronco arriva fino alla cima e la chioma forma un cono. Nel faggio si divide in grossi rami e la chioma si arrotonda. Un albero isolato diventa più largo che nel bosco fitto.',
      en: 'In spruce the trunk runs right up to the tip and the crown forms a cone. In beech it divides into strong branches and the crown becomes a dome. A tree standing alone grows wider than one in dense forest.',
      es: 'En la pícea el tronco llega hasta la punta y la copa forma un cono. En el haya se divide en ramas gruesas y la copa se redondea. Un árbol aislado crece más ancho que en un bosque denso.'
    },
    ba_blaetter: { de: 'Blätter', fr: 'Feuilles', it: 'Foglie', en: 'Leaves', es: 'Hojas' },
    ba_blaetter_s: {
      de: 'In den Blättern entsteht aus Licht, Wasser und Kohlendioxid Zucker. Dabei wird Sauerstoff frei.',
      fr: 'Dans les feuilles, la lumière, l’eau et le dioxyde de carbone donnent du sucre. De l’oxygène est alors libéré.',
      it: 'Nelle foglie luce, acqua e anidride carbonica diventano zucchero. Così si libera ossigeno.',
      en: 'In the leaves, light, water and carbon dioxide are turned into sugar. Oxygen is released in the process.',
      es: 'En las hojas, la luz, el agua y el dióxido de carbono se convierten en azúcar. Al hacerlo se libera oxígeno.'
    },
    ba_blaetter_m: {
      de: 'Durch winzige Spaltöffnungen gelangt Kohlendioxid ins Blatt, Sauerstoff und Wasserdampf treten aus. Auch die Nadeln der Fichte sind Blätter; sie bleiben mehrere Jahre am Zweig.',
      fr: 'Le dioxyde de carbone entre dans la feuille par de minuscules stomates ; l’oxygène et la vapeur d’eau en sortent. Les aiguilles de l’épicéa sont aussi des feuilles ; elles restent plusieurs années sur le rameau.',
      it: 'L’anidride carbonica entra nella foglia attraverso minuscoli stomi; ossigeno e vapore acqueo ne escono. Anche gli aghi dell’abete rosso sono foglie; restano sul ramo per diversi anni.',
      en: 'Carbon dioxide enters the leaf through tiny stomata; oxygen and water vapour leave through them. The needles of spruce are leaves too; they stay on the twig for several years.',
      es: 'El dióxido de carbono entra en la hoja por unos estomas diminutos; el oxígeno y el vapor de agua salen por ellos. Las acículas de la pícea también son hojas; permanecen varios años en la rama.'
    },
    ba_stamm: { de: 'Stamm', fr: 'Tronc', it: 'Tronco', en: 'Trunk', es: 'Tronco' },
    ba_stamm_s: {
      de: 'Der Stamm trägt die Krone. Im Holz steigt Wasser nach oben, im Bast, dem inneren Teil der Rinde, wandert Zucker.',
      fr: 'Le tronc porte la couronne. L’eau monte dans le bois ; le sucre circule dans le liber, la partie interne de l’écorce.',
      it: 'Il tronco sostiene la chioma. Nel legno sale l’acqua; nel libro, la parte interna della corteccia, viaggia lo zucchero.',
      en: 'The trunk carries the crown. Water rises in the wood; sugar travels in the inner bark.',
      es: 'El tronco sostiene la copa. El agua sube por la madera; el azúcar viaja por el líber, la parte interna de la corteza.'
    },
    ba_stamm_m: {
      de: 'Zwischen Holz und Bast liegt eine dünne Schicht, das Kambium. Es bildet jedes Jahr nach innen neues Holz und nach aussen neuen Bast. So wird der Stamm dicker, und es entstehen Jahrringe.',
      fr: 'Entre le bois et le liber se trouve une couche mince, le cambium. Chaque année, il forme du bois neuf vers l’intérieur et du liber neuf vers l’extérieur. Le tronc s’épaissit ainsi et les cernes apparaissent.',
      it: 'Tra il legno e il libro c’è uno strato sottile, il cambio. Ogni anno forma nuovo legno verso l’interno e nuovo libro verso l’esterno. Così il tronco si ingrossa e nascono gli anelli annuali.',
      en: 'Between the wood and the inner bark lies a thin layer, the cambium. Each year it forms new wood on the inside and new inner bark on the outside. This is how the trunk thickens and annual rings arise.',
      es: 'Entre la madera y el líber hay una capa fina, el cámbium. Cada año forma madera nueva hacia dentro y líber nuevo hacia fuera. Así engrosa el tronco y surgen los anillos anuales.'
    },
    ba_wurzeln: { de: 'Wurzeln', fr: 'Racines', it: 'Radici', en: 'Roots', es: 'Raíces' },
    ba_wurzeln_s: {
      de: 'Die Wurzeln verankern den Baum im Boden. Sie nehmen Wasser und darin gelöste Mineralstoffe auf.',
      fr: 'Les racines ancrent l’arbre dans le sol. Elles absorbent l’eau et les sels minéraux qui y sont dissous.',
      it: 'Le radici ancorano l’albero al suolo. Assorbono l’acqua e i sali minerali che vi sono disciolti.',
      en: 'The roots anchor the tree in the soil. They take up water and the minerals dissolved in it.',
      es: 'Las raíces anclan el árbol al suelo. Absorben agua y las sales minerales disueltas en ella.'
    },
    ba_wurzeln_m: {
      de: 'Die Fichte wurzelt meist flach und schickt einzelne Senker nach unten. Buche und Birke bilden eine Herzwurzel: Mehrere starke Wurzeln wachsen schräg in die Tiefe. Wie ein Baum wirklich wurzelt, hängt stark vom Boden ab.',
      fr: 'L’épicéa s’enracine le plus souvent en surface et pousse quelques racines verticales vers le bas. Le hêtre et le bouleau forment un système en cœur : plusieurs fortes racines plongent en oblique. L’enracinement réel dépend beaucoup du sol.',
      it: 'L’abete rosso ha di solito radici superficiali, con alcune radici verticali verso il basso. Faggio e betulla formano un apparato a cuore: più radici robuste scendono oblique. Come un albero radica davvero dipende molto dal suolo.',
      en: 'Spruce usually roots shallowly and sends a few sinker roots downwards. Beech and birch form a heart root system: several strong roots grow down at an angle. How a tree actually roots depends strongly on the soil.',
      es: 'La pícea suele enraizar en superficie y envía algunas raíces verticales hacia abajo. El haya y el abedul forman un sistema en corazón: varias raíces fuertes bajan en diagonal. Cómo enraíza de verdad un árbol depende mucho del suelo.'
    },
    ba_ast: { de: 'Ast', fr: 'Branche', it: 'Ramo', en: 'Branch', es: 'Rama' },
    ba_ast_s: {
      de: 'Äste tragen Zweige und Blätter weit nach aussen. Vom Stamm bis zur Zweigspitze werden sie Schritt für Schritt dünner.',
      fr: 'Les branches portent rameaux et feuilles loin vers l’extérieur. Du tronc au bout du rameau, elles s’amincissent peu à peu.',
      it: 'I rami portano rametti e foglie lontano verso l’esterno. Dal tronco alla punta si assottigliano a poco a poco.',
      en: 'Branches carry twigs and leaves far outwards. From the trunk to the tip of a twig they become thinner step by step.',
      es: 'Las ramas llevan ramillas y hojas lejos hacia fuera. Del tronco a la punta se vuelven cada vez más finas.'
    },
    ba_bluete: { de: 'Blüte', fr: 'Fleur', it: 'Fiore', en: 'Flower', es: 'Flor' },
    ba_bluete_s: {
      de: 'Auch Bäume blühen. Aus bestäubten Blüten werden Früchte mit Samen, bei der Fichte Zapfen.',
      fr: 'Les arbres fleurissent aussi. Les fleurs pollinisées donnent des fruits contenant des graines ; chez l’épicéa, des cônes.',
      it: 'Anche gli alberi fioriscono. Dai fiori impollinati nascono frutti con i semi; nell’abete rosso, pigne.',
      en: 'Trees flower too. Pollinated flowers develop into fruits with seeds; in spruce, into cones.',
      es: 'Los árboles también florecen. De las flores polinizadas nacen frutos con semillas; en la pícea, piñas.'
    },
    ba_bluete_m: {
      de: 'Der Apfelbaum blüht im Frühling weiss bis rosa; Insekten bestäuben ihn. Fichte, Buche, Birke und Pappel blühen unscheinbar, ihren Pollen trägt der Wind. Darum zeigt das Bild auffällige Blüten am Apfelbaum im Frühling.',
      fr: 'Le pommier fleurit au printemps, du blanc au rose ; les insectes le pollinisent. L’épicéa, le hêtre, le bouleau et le peuplier ont des fleurs discrètes dont le vent emporte le pollen. L’image montre donc des fleurs voyantes sur le pommier au printemps.',
      it: 'Il melo fiorisce in primavera, dal bianco al rosa; lo impollinano gli insetti. Abete rosso, faggio, betulla e pioppo hanno fiori poco vistosi e il loro polline viaggia col vento. Per questo l’immagine mostra fiori vistosi sul melo in primavera.',
      en: 'The apple tree flowers in spring, white to pink; insects pollinate it. Spruce, beech, birch and poplar have inconspicuous flowers whose pollen is carried by the wind. That is why the picture shows showy flowers on the apple tree in spring.',
      es: 'El manzano florece en primavera, de blanco a rosa; lo polinizan los insectos. La pícea, el haya, el abedul y el chopo tienen flores poco vistosas y el viento lleva su polen. Por eso la imagen muestra flores llamativas en el manzano en primavera.'
    },
    ba_boden: { de: 'Boden', fr: 'Sol', it: 'Suolo', en: 'Soil', es: 'Suelo' },
    ba_boden_s: {
      de: 'Im Boden findet der Baum Halt, Wasser und Mineralstoffe. Oben liegt dunkler Humus, darunter hellerer Unterboden.',
      fr: 'Dans le sol, l’arbre trouve appui, eau et sels minéraux. En haut, l’humus sombre ; en dessous, un sous-sol plus clair.',
      it: 'Nel suolo l’albero trova sostegno, acqua e sali minerali. In alto c’è l’humus scuro, sotto il sottosuolo più chiaro.',
      en: 'In the soil the tree finds support, water and minerals. Dark humus lies on top, with lighter subsoil beneath.',
      es: 'En el suelo el árbol encuentra sostén, agua y sales minerales. Arriba está el humus oscuro; debajo, el subsuelo más claro.'
    },
    ba_boden_m: {
      de: 'Wurzeln atmen. Den Sauerstoff dafür holen sie aus den luftgefüllten Poren des Bodens. Die meisten feinen Wurzeln wachsen in den oberen Schichten: Dort finden sie mehr Luft und mehr Mineralstoffe.',
      fr: 'Les racines respirent. Elles puisent l’oxygène nécessaire dans les pores du sol remplis d’air. La plupart des racines fines poussent dans les couches supérieures : elles y trouvent plus d’air et plus de sels minéraux.',
      it: 'Le radici respirano. Prendono l’ossigeno dai pori del suolo pieni d’aria. La maggior parte delle radici fini cresce negli strati superiori: lì trova più aria e più sali minerali.',
      en: 'Roots respire. They take the oxygen for this from the air-filled pores of the soil. Most fine roots grow in the upper layers, where they find more air and more minerals.',
      es: 'Las raíces respiran. Toman el oxígeno de los poros del suelo llenos de aire. La mayoría de las raíces finas crece en las capas superiores: allí encuentra más aire y más sales minerales.'
    },
    ba_hals: { de: 'Wurzelhals', fr: 'Collet', it: 'Colletto', en: 'Root collar', es: 'Cuello de la raíz' },
    ba_hals_s: {
      de: 'Am Wurzelhals geht der Stamm in die Wurzeln über. Er liegt an der Oberfläche des Bodens.',
      fr: 'Au collet, le tronc se prolonge par les racines. Il se trouve à la surface du sol.',
      it: 'Al colletto il tronco continua nelle radici. Si trova alla superficie del suolo.',
      en: 'At the root collar the trunk merges into the roots. It lies at the surface of the soil.',
      es: 'En el cuello de la raíz el tronco se continúa en las raíces. Se encuentra en la superficie del suelo.'
    },
    ba_zweig: { de: 'Zweig mit Knospen', fr: 'Rameau et bourgeons', it: 'Rametto con gemme', en: 'Twig with buds', es: 'Ramilla con yemas' },
    ba_zweig_s: {
      de: 'An den Zweigen sitzen Knospen. In ihnen liegen die Blätter und Triebe für das nächste Jahr schon bereit.',
      fr: 'Les rameaux portent des bourgeons. Les feuilles et les pousses de l’année suivante y sont déjà prêtes.',
      it: 'Sui rametti ci sono le gemme. Dentro sono già pronti le foglie e i germogli dell’anno seguente.',
      en: 'Buds sit on the twigs. Inside them, the leaves and shoots for the next year are already prepared.',
      es: 'En las ramillas hay yemas. Dentro, las hojas y los brotes del año siguiente ya están preparados.'
    },
    ba_zweig_m: {
      de: 'Der Baum legt die Knospen schon im Sommer an. Feste Schuppen schützen sie im Winter. Im Frühling treiben sie aus.',
      fr: 'L’arbre forme ses bourgeons dès l’été. Des écailles solides les protègent en hiver. Au printemps, ils débourrent.',
      it: 'L’albero forma le gemme già in estate. Squame robuste le proteggono in inverno. In primavera germogliano.',
      en: 'The tree forms its buds as early as summer. Tough scales protect them through the winter. In spring they open.',
      es: 'El árbol forma las yemas ya en verano. Unas escamas firmes las protegen en invierno. En primavera brotan.'
    },
    ba_rinde: { de: 'Rinde', fr: 'Écorce', it: 'Corteccia', en: 'Bark', es: 'Corteza' },
    ba_rinde_s: {
      de: 'Die Rinde schützt den Stamm vor Austrocknen, Hitze, Frost und Verletzungen.',
      fr: 'L’écorce protège le tronc du dessèchement, de la chaleur, du gel et des blessures.',
      it: 'La corteccia protegge il tronco da disidratazione, caldo, gelo e ferite.',
      en: 'The bark protects the trunk from drying out, heat, frost and injury.',
      es: 'La corteza protege el tronco de la desecación, el calor, las heladas y las heridas.'
    },
    ba_rinde_m: {
      de: 'Aussen liegt die tote Borke, darunter der lebende Bast. Bei der Buche bleibt die Rinde glatt und grau, bei der Birke ist sie weiss. Bei vielen Bäumen reisst die Borke mit dem Alter auf.',
      fr: 'À l’extérieur se trouve l’écorce morte, en dessous le liber vivant. Chez le hêtre, l’écorce reste lisse et grise ; chez le bouleau, elle est blanche. Chez beaucoup d’arbres, elle se fissure avec l’âge.',
      it: 'All’esterno c’è la corteccia morta, sotto il libro vivo. Nel faggio la corteccia resta liscia e grigia, nella betulla è bianca. In molti alberi si fessura con l’età.',
      en: 'On the outside lies the dead outer bark, beneath it the living inner bark. In beech the bark stays smooth and grey; in birch it is white. In many trees the outer bark cracks with age.',
      es: 'Por fuera está la corteza muerta; debajo, el líber vivo. En el haya la corteza se mantiene lisa y gris; en el abedul es blanca. En muchos árboles se agrieta con la edad.'
    },

    ba_r_baum: { de: 'Baum', fr: 'Arbre', it: 'Albero', en: 'Tree', es: 'Árbol' },
    ba_fichte: { de: 'Fichte', fr: 'Épicéa', it: 'Abete rosso', en: 'Spruce', es: 'Pícea' },
    ba_buche: { de: 'Buche', fr: 'Hêtre', it: 'Faggio', en: 'Beech', es: 'Haya' },
    ba_birke: { de: 'Birke', fr: 'Bouleau', it: 'Betulla', en: 'Birch', es: 'Abedul' },
    ba_pappel: { de: 'Pappel', fr: 'Peuplier', it: 'Pioppo', en: 'Poplar', es: 'Chopo' },
    ba_apfel: { de: 'Apfel', fr: 'Pommier', it: 'Melo', en: 'Apple', es: 'Manzano' },
    ba_r_jahr: { de: 'Jahreszeit', fr: 'Saison', it: 'Stagione', en: 'Season', es: 'Estación' },
    ba_fruehling: { de: 'Frühling', fr: 'Printemps', it: 'Primavera', en: 'Spring', es: 'Primavera' },
    ba_sommer: { de: 'Sommer', fr: 'Été', it: 'Estate', en: 'Summer', es: 'Verano' },
    ba_herbst: { de: 'Herbst', fr: 'Automne', it: 'Autunno', en: 'Autumn', es: 'Otoño' },
    ba_winter: { de: 'Winter', fr: 'Hiver', it: 'Inverno', en: 'Winter', es: 'Invierno' },

    ba_sag_fichte: {
      de: 'Fichte: kegelförmige Krone, flache Wurzeln mit Senkern. Die Nadeln bleiben im Winter grün.',
      fr: 'Épicéa : couronne conique, racines superficielles avec quelques racines verticales. Les aiguilles restent vertes en hiver.',
      it: 'Abete rosso: chioma conica, radici superficiali con alcune radici verticali. Gli aghi restano verdi in inverno.',
      en: 'Norway spruce: conical crown, shallow roots with sinkers. The needles stay green in winter.',
      es: 'Pícea: copa cónica, raíces superficiales con algunas verticales. Las acículas siguen verdes en invierno.'
    },
    ba_sag_buche: {
      de: 'Rotbuche: glatte graue Rinde, hoch gewölbte Krone, Herzwurzel.',
      fr: 'Hêtre : écorce lisse et grise, couronne en dôme élevé, racines en cœur.',
      it: 'Faggio: corteccia liscia e grigia, chioma alta e arrotondata, radici a cuore.',
      en: 'European beech: smooth grey bark, tall domed crown, heart root system.',
      es: 'Haya: corteza lisa y gris, copa alta y abovedada, raíces en corazón.'
    },
    ba_sag_birke: {
      de: 'Hängebirke: weisse Rinde, lockere Krone, die dünnen Zweige hängen über.',
      fr: 'Bouleau verruqueux : écorce blanche, couronne légère, rameaux fins retombants.',
      it: 'Betulla bianca: corteccia bianca, chioma leggera, rametti sottili pendenti.',
      en: 'Silver birch: white bark, airy crown, thin drooping twigs.',
      es: 'Abedul común: corteza blanca, copa ligera, ramillas finas colgantes.'
    },
    ba_sag_pappel: {
      de: 'Pyramidenpappel, eine Zuchtform der Schwarzpappel: Die Äste streben steil nach oben, die Krone bleibt schmal.',
      fr: 'Peuplier d’Italie, forme cultivée du peuplier noir : les branches montent à la verticale, la couronne reste étroite.',
      it: 'Pioppo cipressino, forma coltivata del pioppo nero: i rami salgono ripidi, la chioma resta stretta.',
      en: 'Lombardy poplar, a cultivated form of black poplar: the branches rise steeply and the crown stays narrow.',
      es: 'Chopo lombardo, forma cultivada del chopo negro: las ramas suben muy empinadas y la copa queda estrecha.'
    },
    ba_sag_apfel: {
      de: 'Apfelbaum: kurzer Stamm, breite Krone. Im Frühling blüht er.',
      fr: 'Pommier : tronc court, couronne large. Il fleurit au printemps.',
      it: 'Melo: tronco corto, chioma larga. Fiorisce in primavera.',
      en: 'Apple tree: short trunk, broad crown. It flowers in spring.',
      es: 'Manzano: tronco corto, copa ancha. Florece en primavera.'
    },
    ba_sag_fruehling: {
      de: 'Frühling: Die Knospen treiben aus. Bei Laubbäumen kommt der Zucker dafür aus Vorräten in Zweigen, Stamm und Wurzeln.',
      fr: 'Printemps : les bourgeons débourrent. Chez les feuillus, le sucre nécessaire vient des réserves des rameaux, du tronc et des racines.',
      it: 'Primavera: le gemme germogliano. Nelle latifoglie lo zucchero necessario viene dalle riserve in rametti, tronco e radici.',
      en: 'Spring: the buds open. In broadleaved trees the sugar for this comes from reserves in twigs, trunk and roots.',
      es: 'Primavera: las yemas brotan. En los árboles de hoja ancha el azúcar necesario viene de las reservas de ramillas, tronco y raíces.'
    },
    ba_sag_sommer: {
      de: 'Sommer: Die Blätter bilden Zucker. Er wandert dorthin, wo der Baum wächst oder Vorräte anlegt.',
      fr: 'Été : les feuilles produisent du sucre. Il va là où l’arbre pousse ou fait des réserves.',
      it: 'Estate: le foglie producono zucchero. Va dove l’albero cresce o accumula riserve.',
      en: 'Summer: the leaves make sugar. It travels to wherever the tree is growing or laying down reserves.',
      es: 'Verano: las hojas producen azúcar. Viaja adonde el árbol crece o guarda reservas.'
    },
    ba_sag_herbst: {
      de: 'Herbst: Laubbäume bauen das Blattgrün ab, gelbe Farbstoffe werden sichtbar, manche Arten bilden nun auch rote. Dann fallen die Blätter.',
      fr: 'Automne : les feuillus dégradent la chlorophylle, les pigments jaunes deviennent visibles, certaines espèces en forment aussi de rouges. Puis les feuilles tombent.',
      it: 'Autunno: le latifoglie degradano la clorofilla, i pigmenti gialli diventano visibili, alcune specie ne formano ora anche di rossi. Poi le foglie cadono.',
      en: 'Autumn: broadleaved trees break down the chlorophyll, yellow pigments become visible, and some species now make red ones too. Then the leaves fall.',
      es: 'Otoño: los árboles de hoja ancha degradan la clorofila y se hacen visibles los pigmentos amarillos; algunas especies forman ahora también pigmentos rojos. Después caen las hojas.'
    },
    ba_sag_winter: {
      de: 'Winter: Laubbäume ruhen ohne Blätter. Die Fichte behält ihre Nadeln.',
      fr: 'Hiver : les feuillus sont au repos, sans feuilles. L’épicéa garde ses aiguilles.',
      it: 'Inverno: le latifoglie riposano senza foglie. L’abete rosso conserva gli aghi.',
      en: 'Winter: broadleaved trees rest without leaves. Spruce keeps its needles.',
      es: 'Invierno: los árboles de hoja ancha reposan sin hojas. La pícea conserva sus acículas.'
    }
  });
})();
