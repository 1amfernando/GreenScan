/* GreenScan · Atelier · Helfer (GSAtelier.H)
 *
 * Bausteine fuer die Szenen (docs/ATELIER.md §4). Alles entsteht aus Rechnung: keine Dateien, kein Netz.
 * Regeln fuer alles hier:
 *   - Bauen darf anlegen (new), der Takt je Bild nicht: `takt(dt)` und `setze(…)` arbeiten nur mit Vorhandenem.
 *   - Gleicher Samen, gleiches Bild: Zufall kommt aus `H.zufall(samen)`, nie aus Math.random.
 *   - Texturen sind Canvas-Bilder und werden je Art EINMAL gerechnet (H._tex); die Farbe kommt vom Material.
 */
(function () {
  'use strict';
  var A = window.GSAtelier = window.GSAtelier || {};
  var H = A.H = A.H || {};
  var T = null;                                   // THREE, gesetzt in H._start (three.min.js kann spaeter kommen)

  /* Lebende Stellgroessen des Kerns: Teilchendichte (Qualitaet) und Tempo (weniger Bewegung). */
  H.dichte = 1;
  H.tempoFaktor = 1;
  H.q = { stufe: 2, teilchen: 1, schatten: false, seg: function (n) { return n; } };

  /* ---------- Farben (§6): Stoffe ueberall gleich ---------- */
  H.farbe = {
    licht: '#ffd76a', wasser: '#5cc8ff', co2: '#b9c3cc', o2: '#ff7f6b', zucker: '#ffb547', mineral: '#c79bff',
    elektron: '#7df9ff', proton: '#ff9ecb', atp: '#ffa24d', nadph: '#9dff8a', spore: '#e8dcc0',
    /* Gewebe */
    blattgruen: '#3f8f3a', blattgruenTief: '#1f5a2a', palisade: '#8fc46a', schwamm: '#a9cf7c', oberhaut: '#d9e8c4',
    wachs: '#f3f1d8', holz: '#7fb7d9', sieb: '#e0a35c', scheide: '#c9d79a', zellwand: '#cfe3a8',
    borke: '#6b5343', bast: '#b98a5e', kambium: '#d9e39a', splint: '#e2c89a', kern: '#a8744a', mark: '#f0e2c0',
    boden: '#4a3a2c', wurzel: '#d9c7a3', pilzhut: '#b5693c', lamelle: '#ead9c0', pilzstiel: '#efe6d4', myzel: '#f4f0e6',
    /* Buehne */
    grund: '#07120f', grundHell: '#173229', nebel: '#0b1a16', tinte: '#f2f5ee'
  };

  H._start = function (THREE) { T = THREE; _hilf(); };

  /* ---------- Zufall und Rauschen ---------- */
  H.zufall = function (samen) {                    // mulberry32
    var a = (samen >>> 0) || 1;
    return function () {
      a |= 0; a = a + 0x6D2B79F5 | 0;
      var t = Math.imul(a ^ a >>> 15, 1 | a);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  };
  function h3(x, y, z) {                           // Gitterwert 0..1
    var n = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(z, 2147483647) | 0;
    n = Math.imul(n ^ n >>> 13, 1274126177);
    return ((n ^ n >>> 16) >>> 0) / 4294967296;
  }
  function sm(t) { return t * t * (3 - 2 * t); }
  /** Weiches Rauschen in 3D, Ergebnis −1 … 1. Gleiche Stelle, gleicher Wert. */
  H.rausch = function (x, y, z) {
    y = y || 0; z = z || 0;
    var xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
    var u = sm(x - xi), v = sm(y - yi), w = sm(z - zi);
    var a = h3(xi, yi, zi), b = h3(xi + 1, yi, zi), c = h3(xi, yi + 1, zi), d = h3(xi + 1, yi + 1, zi);
    var e = h3(xi, yi, zi + 1), f = h3(xi + 1, yi, zi + 1), g = h3(xi, yi + 1, zi + 1), k = h3(xi + 1, yi + 1, zi + 1);
    var p = a + (b - a) * u, q = c + (d - c) * u, r = e + (f - e) * u, s = g + (k - g) * u;
    var m = p + (q - p) * v, n = r + (s - r) * v;
    return (m + (n - m) * w) * 2 - 1;
  };
  /** Rauschen in mehreren Schichten (okt 1…6), Ergebnis rund −1 … 1. */
  H.wolke = function (x, y, z, okt) {
    var s = 0, a = 0.5, f = 1, n = okt || 4, i;
    for (i = 0; i < n; i++) { s += a * H.rausch(x * f, y * f, z * f); f *= 2.03; a *= 0.5; }
    return s / (1 - Math.pow(0.5, n));
  };

  /* ---------- kleine Rechner ---------- */
  /** Weiches Nachfuehren: geh(a, b, k) mischt; geh(a, b, tempo, dt) ist bildratenunabhaengig. */
  H.geh = function (a, b, k, dt) { return a + (b - a) * (dt === undefined ? k : 1 - Math.exp(-k * dt)); };
  /** Uebergangskurve 0…1 → 0…1, sanft an beiden Enden. */
  H.gleiten = function (t) { t = t < 0 ? 0 : t > 1 ? 1 : t; return t * t * t * (t * (t * 6 - 15) + 10); };
  H.klemm = function (x, a, b) { return x < a ? a : x > b ? b : x; };
  H.misch = function (a, b, t) { return a + (b - a) * t; };

  /* ---------- Hilfsobjekte (einmal, fuer den Takt) ---------- */
  var _m, _q, _p, _s, _v1, _v2, _v3, _e, _auf;
  function _hilf() {
    _m = new T.Matrix4(); _q = new T.Quaternion(); _p = new T.Vector3(); _s = new T.Vector3();
    _v1 = new T.Vector3(); _v2 = new T.Vector3(); _v3 = new T.Vector3(); _e = new T.Euler(); _auf = new T.Vector3(0, 1, 0);
  }

  /* ---------- Geometrie ---------- */
  /** Verschmilzt Geometrien zu einer (ein Zeichenaufruf). Fehlende Farben werden weiss, uv/normal nur, wenn alle sie haben. */
  H.zusammen = function (liste) {
    var i, j, g, n = 0, ni = 0, hatUv = true, hatN = true, hatC = false;
    var gs = [];
    for (i = 0; i < liste.length; i++) { if (liste[i]) gs.push(liste[i]); }
    for (i = 0; i < gs.length; i++) {
      g = gs[i]; n += g.attributes.position.count;
      ni += g.index ? g.index.count : g.attributes.position.count;
      if (!g.attributes.uv) hatUv = false;
      if (!g.attributes.normal) hatN = false;
      if (g.attributes.color) hatC = true;
    }
    var pos = new Float32Array(n * 3), nor = hatN ? new Float32Array(n * 3) : null, uv = hatUv ? new Float32Array(n * 2) : null;
    var col = hatC ? new Float32Array(n * 3) : null, idx = n > 65535 ? new Uint32Array(ni) : new Uint16Array(ni);
    var o = 0, oi = 0;
    for (i = 0; i < gs.length; i++) {
      g = gs[i]; var c = g.attributes.position.count;
      pos.set(g.attributes.position.array.subarray(0, c * 3), o * 3);
      if (nor) nor.set(g.attributes.normal.array.subarray(0, c * 3), o * 3);
      if (uv) uv.set(g.attributes.uv.array.subarray(0, c * 2), o * 2);
      if (col) { if (g.attributes.color) col.set(g.attributes.color.array.subarray(0, c * 3), o * 3); else col.fill(1, o * 3, (o + c) * 3); }
      if (g.index) { var ia = g.index.array; for (j = 0; j < g.index.count; j++) idx[oi++] = ia[j] + o; }
      else { for (j = 0; j < c; j++) idx[oi++] = j + o; }
      o += c;
    }
    var aus = new T.BufferGeometry();
    aus.setAttribute('position', new T.BufferAttribute(pos, 3));
    if (nor) aus.setAttribute('normal', new T.BufferAttribute(nor, 3));
    if (uv) aus.setAttribute('uv', new T.BufferAttribute(uv, 2));
    if (col) aus.setAttribute('color', new T.BufferAttribute(col, 3));
    aus.setIndex(new T.BufferAttribute(idx, 1));
    if (!nor) aus.computeVertexNormals();
    for (i = 0; i < gs.length; i++) gs[i].dispose();
    return aus;
  };

  /** Faerbt eine Geometrie je Ecke: faerbe(geo, '#aabbcc') oder faerbe(geo, function (x, y, z, farbe) { farbe.setRGB(…) }). */
  H.faerbe = function (geo, f) {
    var p = geo.attributes.position, n = p.count, a = new Float32Array(n * 3), c = new T.Color(), i;
    var fest = typeof f !== 'function'; if (fest) c.set(f);
    for (i = 0; i < n; i++) { if (!fest) { c.setRGB(1, 1, 1); f(p.getX(i), p.getY(i), p.getZ(i), c); } a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; }
    geo.setAttribute('color', new T.BufferAttribute(a, 3));
    return geo;
  };

  /** Verschiebt/dreht/skaliert eine Geometrie und gibt sie zurueck (zum Verketten vor `zusammen`). */
  H.lege = function (geo, x, y, z, sx, sy, sz, rx, ry, rz) {
    if (rx || ry || rz) { _e.set(rx || 0, ry || 0, rz || 0); _q.setFromEuler(_e); } else _q.set(0, 0, 0, 1);
    _p.set(x || 0, y || 0, z || 0);
    _s.set(sx === undefined ? 1 : sx, sy === undefined ? (sx === undefined ? 1 : sx) : sy, sz === undefined ? (sx === undefined ? 1 : sx) : sz);
    geo.applyMatrix4(_m.compose(_p, _q, _s));
    return geo;
  };

  /** Macht eine Form unregelmaessig: jede Ecke wandert entlang ihrer Normale um Rauschen. Lebendiger als jede glatte Kugel. */
  H.verforme = function (geo, staerke, mass, samen) {
    var p = geo.attributes.position, nn = geo.attributes.normal, i, x, y, z, d, s = samen || 0;
    mass = mass || 1;
    for (i = 0; i < p.count; i++) {
      x = p.getX(i); y = p.getY(i); z = p.getZ(i);
      d = H.wolke(x * mass + s * 7.1, y * mass - s * 3.3, z * mass + s * 1.7, 2) * staerke;
      p.setXYZ(i, x + nn.getX(i) * d, y + nn.getY(i) * d, z + nn.getZ(i) * d);
    }
    p.needsUpdate = true;
    return geo;
  };

  /** Quader mit runden Kanten (b × h × t, Rundung r). Ecken teilen ihre Normalen: wirkt wie gegossen. */
  H.rundquader = function (b, h, t, r, seg) {
    seg = seg || 3;
    var g = new T.BoxGeometry(b, h, t, seg, seg, seg), p = g.attributes.position, n = g.attributes.normal, i;
    var hx = b / 2 - r, hy = h / 2 - r, hz = t / 2 - r, x, y, z, ix, iy, iz, l;
    for (i = 0; i < p.count; i++) {
      x = p.getX(i); y = p.getY(i); z = p.getZ(i);
      ix = H.klemm(x, -hx, hx); iy = H.klemm(y, -hy, hy); iz = H.klemm(z, -hz, hz);
      x -= ix; y -= iy; z -= iz; l = Math.sqrt(x * x + y * y + z * z) || 1;
      n.setXYZ(i, x / l, y / l, z / l);
      p.setXYZ(i, ix + x / l * r, iy + y / l * r, iz + z / l * r);
    }
    return g;
  };

  /** Kapsel (Walze mit runden Enden) entlang Y: Radius r, Gesamthoehe h. */
  H.kapsel = function (r, h, rund, hoch) {
    rund = rund || 10; hoch = hoch || 4;
    var pts = [], i, a, hz = Math.max(0, h / 2 - r);
    for (i = 0; i <= hoch; i++) { a = -Math.PI / 2 + (Math.PI / 2) * i / hoch; pts.push(new T.Vector2(Math.max(1e-4, Math.cos(a) * r), -hz + Math.sin(a) * r)); }
    for (i = 0; i <= hoch; i++) { a = (Math.PI / 2) * i / hoch; pts.push(new T.Vector2(Math.max(1e-4, Math.cos(a) * r), hz + Math.sin(a) * r)); }
    return new T.LatheGeometry(pts, rund);
  };

  /** Bahn aus Punkten: bahn([[x,y,z], …], { zu: false, spannung: 0.5 }) → Kurve fuer `rohr` und `strom`. */
  H.bahn = function (punkte, opt) {
    opt = opt || {};
    var v = [], i, p;
    for (i = 0; i < punkte.length; i++) { p = punkte[i]; v.push(p.isVector3 ? p : new T.Vector3(p[0], p[1], p[2])); }
    return new T.CatmullRomCurve3(v, !!opt.zu, 'catmullrom', opt.spannung === undefined ? 0.5 : opt.spannung);
  };

  /** Rohr entlang einer Kurve mit wechselnder Dicke: rohr(kurve, function (u) { return radius; }, { lang: 32, rund: 8, kappen: true }). */
  H.rohr = function (kurve, radius, opt) {
    opt = opt || {};
    var L = opt.lang || 32, R = opt.rund || 8, kappen = opt.kappen !== false && !kurve.closed;
    var rf = typeof radius === 'function' ? radius : function () { return radius; };
    var fr = kurve.computeFrenetFrames(L, !!kurve.closed);
    var pos = [], nor = [], uv = [], idx = [], i, j, u, r, c, s, P = new T.Vector3(), N, B, nx, ny, nz;
    for (i = 0; i <= L; i++) {
      u = i / L; kurve.getPointAt(u, P); r = rf(u); N = fr.normals[i]; B = fr.binormals[i];
      for (j = 0; j <= R; j++) {
        c = Math.cos(j / R * Math.PI * 2); s = Math.sin(j / R * Math.PI * 2);
        nx = c * N.x + s * B.x; ny = c * N.y + s * B.y; nz = c * N.z + s * B.z;
        pos.push(P.x + nx * r, P.y + ny * r, P.z + nz * r); nor.push(nx, ny, nz); uv.push(j / R, u);
      }
    }
    for (i = 0; i < L; i++) for (j = 0; j < R; j++) {
      var a = i * (R + 1) + j, b = a + R + 1;
      idx.push(a, a + 1, b, b, a + 1, b + 1);                                  // Umlauf nach aussen, wie die Normalen: sonst zeichnet ein einseitiges Material nur die Rueckwand
    }
    if (kappen) {
      for (var e = 0; e < 2; e++) {
        i = e ? L : 0; u = e ? 1 : 0; kurve.getPointAt(u, P); var Tn = fr.tangents[i], vz = e ? 1 : -1, m = pos.length / 3;
        pos.push(P.x, P.y, P.z); nor.push(Tn.x * vz, Tn.y * vz, Tn.z * vz); uv.push(0.5, u);
        r = rf(u); N = fr.normals[i]; B = fr.binormals[i];
        for (j = 0; j <= R; j++) {
          c = Math.cos(j / R * Math.PI * 2); s = Math.sin(j / R * Math.PI * 2);
          pos.push(P.x + (c * N.x + s * B.x) * r, P.y + (c * N.y + s * B.y) * r, P.z + (c * N.z + s * B.z) * r);
          nor.push(Tn.x * vz, Tn.y * vz, Tn.z * vz); uv.push(j / R, u);
        }
        for (j = 0; j < R; j++) { if (e) idx.push(m, m + 1 + j, m + 2 + j); else idx.push(m, m + 2 + j, m + 1 + j); }
      }
    }
    var g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3));
    g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
    g.setIndex(idx);
    return g;
  };

  /** Drehkoerper um Y aus einem Profil [[radius, hoehe], …]: drehform(profil, { seg: 24, glatt: 4 (Zwischenpunkte je Abschnitt), winkel }). */
  H.drehform = function (profil, opt) {
    opt = opt || {};
    var pts = [], i;
    for (i = 0; i < profil.length; i++) pts.push(new T.Vector2(Math.max(1e-4, profil[i][0]), profil[i][1]));
    if (opt.glatt !== 0 && pts.length > 2) {
      var k = new T.SplineCurve(pts);
      pts = k.getPoints((pts.length - 1) * (opt.glatt || 4));
      for (i = 0; i < pts.length; i++) pts[i].x = Math.max(1e-4, pts[i].x);
    }
    return new T.LatheGeometry(pts, opt.seg || 24, 0, opt.winkel === undefined ? Math.PI * 2 : opt.winkel);
  };

  /** Blattflaeche aus einem Umriss [[x, y], …] (gegen den Uhrzeigersinn, Stielansatz bei y = 0, Spitze oben).
   *  blech(umriss, { teilung: 2, woelbung: 0.12 (Rinne entlang der Mittelrippe), bogen: 0.2 (Spitze haengt), welle: 0.02, form: function (x, y) → z })
   *  Die Flaeche liegt in XY, die Oberseite zeigt nach +Z. uv = Lage im Umriss (0…1). */
  H.blech = function (umriss, opt) {
    opt = opt || {};
    var kontur = [], i, x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
    for (i = 0; i < umriss.length; i++) {
      kontur.push(new T.Vector2(umriss[i][0], umriss[i][1]));
      x0 = Math.min(x0, umriss[i][0]); x1 = Math.max(x1, umriss[i][0]); y0 = Math.min(y0, umriss[i][1]); y1 = Math.max(y1, umriss[i][1]);
    }
    if (T.ShapeUtils.isClockWise(kontur)) kontur.reverse();
    var drei = T.ShapeUtils.triangulateShape(kontur, []);
    var px = [], py = [], idx = [], tabelle = {}, t, n = opt.teilung === undefined ? 2 : opt.teilung;
    for (i = 0; i < kontur.length; i++) { px.push(kontur[i].x); py.push(kontur[i].y); }
    for (i = 0; i < drei.length; i++) idx.push(drei[i][0], drei[i][1], drei[i][2]);
    function mitte(a, b) {
      var k = a < b ? a + '_' + b : b + '_' + a;
      if (tabelle[k] === undefined) { tabelle[k] = px.length; px.push((px[a] + px[b]) / 2); py.push((py[a] + py[b]) / 2); }
      return tabelle[k];
    }
    for (t = 0; t < n; t++) {
      var neu = []; tabelle = {};
      for (i = 0; i < idx.length; i += 3) {
        var a = idx[i], b = idx[i + 1], c = idx[i + 2], ab = mitte(a, b), bc = mitte(b, c), ca = mitte(c, a);
        neu.push(a, ab, ca, ab, b, bc, ca, bc, c, ab, bc, ca);
      }
      idx = neu;
    }
    var W = Math.max(1e-6, x1 - x0), L = Math.max(1e-6, y1 - y0), mx = (x0 + x1) / 2;
    var woe = opt.woelbung === undefined ? 0.12 : opt.woelbung, bogen = opt.bogen || 0, welle = opt.welle || 0;
    var pos = new Float32Array(px.length * 3), uv = new Float32Array(px.length * 2), x, y, z, u, v;
    for (i = 0; i < px.length; i++) {
      x = px[i]; y = py[i]; u = (x - x0) / W; v = (y - y0) / L;
      z = Math.abs(x - mx) / (W / 2) * woe * W * 0.5;                    // Rinne: Raender hoeher als die Mitte
      z -= bogen * L * v * v;                                             // Spitze haengt
      if (welle) z += H.rausch(x * 6 / W, y * 6 / L, 3.1) * welle * W;
      if (opt.form) z += opt.form(x, y, u, v);
      pos[i * 3] = x; pos[i * 3 + 1] = y; pos[i * 3 + 2] = z; uv[i * 2] = u; uv[i * 2 + 1] = v;
    }
    var g = new T.BufferGeometry();
    g.setAttribute('position', new T.BufferAttribute(pos, 3));
    g.setAttribute('uv', new T.BufferAttribute(uv, 2));
    g.setIndex(idx);
    g.computeVertexNormals();
    return g;
  };

  /* ---------- Texturen aus Rechnung ---------- */
  H._tex = {};
  H._halb = {};                                     // Bilder, an denen gerade gerechnet wird: { Name: [Schritte, die noch fehlen] }
  /* Ein Bild wird feldweise gerechnet, nicht Punkt fuer Punkt: Jedes Gitter wird einmal gelesen, jede Spalte einmal vorbereitet. Die Teilrechnungen sammeln sich als
   * Schritte S von rund einer Millisekunde: `textur` macht alle auf einmal, `vorrat` im Leerlauf so viele, wie Platz haben. */
  function teilen(S, B, n, fn) { for (var i = 0; i < n; i++) (function (von, bis) { S.push(function () { fn(von, bis); }); })(B / n * i, B / n * (i + 1)); }
  /** z += a × weiches, kachelbares Rauschen 0…1 mit px × py Gitterschritten, Zeilen von…bis. `schief` verschiebt den Ort in x (Borke: die Rippen biegen sich). */
  function feld(B, z, px, py, s, a, von, bis, schief, mal) {
    var b = px + 1, g = new Float64Array(b * (py + 1)), li = new Int32Array(B), su = new Float64Array(B), i, j, o = von * B, x, y, u, v, r0, r1, m, n;
    for (j = 0; j <= py; j++) for (i = 0; i <= px; i++) g[j * b + i] = h3(i % px, j % py, s);
    for (i = 0; i < B; i++) { x = i / B * px; li[i] = Math.floor(x); su[i] = sm(x - li[i]); }
    for (j = von; j < bis; j++) {
      y = j / B * py; r0 = Math.floor(y); v = sm(y - r0); r1 = (r0 + 1) * b; r0 *= b;
      for (i = 0; i < B; i++, o++) {
        if (schief) { y = (i / B * (px / mal) + schief[o] * 0.8) * mal; x = Math.floor(y); u = sm(y - x); x %= px; } else { x = li[i]; u = su[i]; }
        m = g[r0 + x]; m += (g[r0 + x + 1] - m) * u; n = g[r1 + x]; n += (g[r1 + x + 1] - n) * u; z[o] += a * (m + (n - m) * v);
      }
    }
  }
  function wolken(B, S, px, py, s, okt, schief) {   // mehrere Lagen Rauschen uebereinander, 0…1
    var z = new Float64Array(B * B), ganz = 1 - Math.pow(0.5, okt);
    for (var i = 0; i < okt; i++) (function (n, f, a) {
      teilen(S, B, 2, function (von, bis) { feld(B, z, px * f, py * f, s + n, a, von, bis, schief, f); if (n === okt - 1) for (var o = von * B; o < bis * B; o++) z[o] /= ganz; });
    })(i, 1 << i, Math.pow(0.5, i + 1));
    return z;
  }
  function koernig(B, S, px, py, s) { var z = new Float64Array(B * B); teilen(S, B, 2, function (von, bis) { feld(B, z, px, py, s, 1, von, bis); }); return z; }
  function waben(B, S, per, s) {                    // kachelbares Zellmuster: Abstand zur Wand (wand) und ein Wert je Zelle (zelle)
    var r = { wand: new Float64Array(B * B), zelle: new Float64Array(B * B) }, b = per + 2, ax = new Float64Array(b * b), ay = new Float64Array(b * b), aw = new Float64Array(b * b), i, j, k, x, y;
    for (j = -1; j <= per; j++) for (i = -1; i <= per; i++) { k = (j + 1) * b + i + 1; x = (i + per) % per; y = (j + per) % per; ax[k] = i + 0.15 + 0.7 * h3(x, y, s); ay[k] = j + 0.15 + 0.7 * h3(x, y, s + 1); aw[k] = h3(x, y, s + 2); }
    teilen(S, B, 8, function (von, bis) {
      var i, j, o = von * B, x, y, yi, k, m, n, dx, dy, d, d1, d2, w;
      for (j = von; j < bis; j++) { y = j / B * per; yi = Math.floor(y);
        for (i = 0; i < B; i++, o++) { x = i / B * per; d1 = d2 = 81; w = 0;
          for (n = 0; n < 3; n++) { k = (yi + n) * b + Math.floor(x); for (m = 0; m < 3; m++, k++) { dx = ax[k] - x; dy = ay[k] - y; d = dx * dx + dy * dy; if (d < d1) { d2 = d1; d1 = d; w = aw[k]; } else if (d < d2) d2 = d; } }
          r.wand[o] = Math.sqrt(d2) - Math.sqrt(d1); r.zelle[o] = w; } }
    });
    return r;
  }
  /* Jede Art ist ein Graubild 0…1 (hell = erhaben und hell), nahtlos kachelbar. Die Farbe gibt das Material. Eine Art legt ihre Schritte in S und gibt den Wert je Bildpunkt o (Spalte i) zurueck. */
  var ARTEN = {
    glatt: function (B, S) { var p = wolken(B, S, 6, 6, 11, 3); return function (o) { return 0.9 + 0.1 * p[o]; }; },
    gewebe: function (B, S) { var c = waben(B, S, 9, 21), k = koernig(B, S, 40, 40, 5); return function (o) { return 0.62 + 0.38 * Math.min(1, c.wand[o] * 5) - 0.1 * c.zelle[o] + 0.06 * k[o]; }; },
    zellen: function (B, S) { var c = waben(B, S, 6, 27); return function (o) { return 0.5 + 0.5 * Math.min(1, c.wand[o] * 7) - 0.08 * c.zelle[o]; }; },
    blatt: function (B, S) {
      var a = waben(B, S, 7, 31), b = waben(B, S, 22, 37), p = wolken(B, S, 8, 8, 3, 3);
      return function (o) { return 0.9 - 0.26 * Math.max(0, 1 - a.wand[o] * 9) - 0.12 * Math.max(0, 1 - b.wand[o] * 6) + 0.1 * (p[o] - 0.5); };
    },
    borke: function (B, S) {
      var n = wolken(B, S, 10, 3, 41, 4), r = wolken(B, S, 7, 2, 47, 3, n), k = koernig(B, S, 60, 20, 9);
      return function (o) { return 0.25 + 0.75 * Math.pow(1 - Math.abs(2 * r[o] - 1), 1.6) - 0.15 * k[o]; };
    },
    faser: function (B, S) { var p = wolken(B, S, 48, 3, 53, 3), k = koernig(B, S, 120, 6, 4); return function (o) { return 0.7 + 0.3 * p[o] - 0.1 * k[o]; }; },
    boden: function (B, S) { var n = wolken(B, S, 12, 12, 61, 5), k = koernig(B, S, 90, 90, 7); return function (o) { return 0.45 + 0.5 * n[o] + (k[o] > 0.82 ? 0.25 : 0) - (k[o] < 0.12 ? 0.2 : 0); }; },
    pilzhaut: function (B, S) { var p = wolken(B, S, 5, 5, 71, 4), f = wolken(B, S, 64, 4, 73, 2), k = koernig(B, S, 80, 80, 2); return function (o) { return 0.72 + 0.2 * p[o] + 0.1 * f[o] - 0.08 * k[o]; }; },
    holz: function (B, S) { var n = wolken(B, S, 3, 3, 81, 3), k = koernig(B, S, 90, 8, 6); return function (o, i) { return 0.6 + 0.3 * (0.5 + 0.5 * Math.sin((i / B * 14 + n[o] * 2.2) * Math.PI * 2)) + 0.1 * k[o]; }; }
  };
  function mass() { return H.q.stufe === 0 ? 256 : 512; }
  /** Was fuer dieses Bild noch zu rechnen ist (angefangen oder neu); der letzte Schritt legt es fertig ab. */
  function rest(art, B) {
    var k = art + '_' + B, S = H._halb[k]; if (S) return S;
    var f, c, x, bild; S = H._halb[k] = []; f = ARTEN[art](B, S);
    S.push(function () { c = document.createElement('canvas'); c.width = c.height = B; x = c.getContext('2d'); bild = x.createImageData(B, B); });
    teilen(S, B, 4, function (von, bis) { for (var d = bild.data, o = von * B, q = o * 4, w; o < bis * B; o++) { w = f(o, o % B); w = Math.round(255 * (w < 0 ? 0 : w > 1 ? 1 : w)); d[q++] = w; d[q++] = w; d[q++] = w; d[q++] = 255; } });
    S.push(function () { x.putImageData(bild, 0, 0); H._tex[k] = { canvas: c }; delete H._halb[k]; });
    return S;
  }
  /** Im Leerlauf vorausrechnen: rund `ms` Millisekunden an den Bildern in `namen` (ohne Angabe: an allen). Gibt true zurueck, solange davon noch etwas fehlt. */
  H.vorrat = function (ms, namen) {
    var t0 = performance.now(), l = namen || Object.keys(ARTEN), B = mass(), i = 0;
    while (i < l.length) {
      if (!ARTEN[l[i]] || H._tex[l[i] + '_' + B]) { i++; continue; }
      if (performance.now() - t0 >= ms) return true;
      rest(l[i], B).shift()();
    }
    return false;
  };
  /** Graubild einer Art als Textur (gemeinsam fuer Farbe und Relief). groesse 256 | 512 | 1024. */
  H.textur = function (art, groesse) {
    art = ARTEN[art] ? art : 'glatt';
    groesse = groesse || mass();
    var k = art + '_' + groesse, S;
    if (!H._tex[k]) { S = rest(art, groesse); while (S.length) S.shift()(); }
    var t = new T.CanvasTexture(H._tex[k].canvas);
    t.wrapS = t.wrapT = T.RepeatWrapping; t.encoding = T.sRGBEncoding; t.anisotropy = 4;
    return t;
  };

  /* ---------- Materialien ---------- */
  /** Oberflaeche mit gerechneter Struktur.
   *  haut({ art: 'glatt'|'gewebe'|'zellen'|'blatt'|'borke'|'faser'|'boden'|'pilzhaut'|'holz', farbe, rau: 0.7, mass: 1 (Wiederholung, Zahl oder [u, v]),
   *         relief: 0.02, durchsicht: 0…1 (0 = dicht), doppelt, leuchten: '#hex', leuchtkraft, ecken: true (Farben je Ecke), flach, glanz }) */
  H.haut = function (o) {
    o = o || {};
    var tx = o.art === null ? null : H.textur(o.art || 'glatt', o.groesse);
    if (tx) {                                                             // je Art und Mass genau EINE Textur, wie oft `haut` auch gerufen wird
      var mu = !o.mass ? 1 : (o.mass.length ? o.mass[0] : o.mass), mv = !o.mass ? 1 : (o.mass.length ? o.mass[1] : o.mass);
      var ks = 't|' + (o.art || 'glatt') + '|' + tx.image.width + '|' + mu + '|' + mv;
      if (H._tex[ks]) tx = H._tex[ks]; else { tx.repeat.set(mu, mv); H._tex[ks] = tx; }
    }
    var m;
    if (H.q.stufe === 0 && !o.flach) {                                    // schwache Geraete: Licht je Ecke, kein Relief
      m = new T.MeshLambertMaterial({ color: new T.Color(o.farbe || '#ffffff'), map: tx, side: o.doppelt ? T.DoubleSide : T.FrontSide, vertexColors: !!o.ecken });
    } else {
      m = new T.MeshStandardMaterial({
        color: new T.Color(o.farbe || '#ffffff'), roughness: o.rau === undefined ? 0.7 : o.rau, metalness: o.metall || 0,
        map: tx, bumpMap: tx && o.relief !== 0 ? tx : null, bumpScale: o.relief === undefined ? 0.02 : o.relief,
        side: o.doppelt ? T.DoubleSide : T.FrontSide, vertexColors: !!o.ecken, flatShading: !!o.flach
      });
    }
    if (o.leuchten) { m.emissive = new T.Color(o.leuchten); m.emissiveIntensity = o.leuchtkraft === undefined ? 0.4 : o.leuchtkraft; }
    if (o.durchsicht) { m.transparent = true; m.opacity = 1 - o.durchsicht; m.depthWrite = o.tiefe === true; }
    if (m.isMeshStandardMaterial) m.envMapIntensity = o.glanz === undefined ? 0.7 : o.glanz;
    return m;
  };

  /** Durchsichtige Huelle (Zellwand, Wasser, Wachs): von vorn klar, am Rand dichter — so liest das Auge eine Blase.
   *  glas({ farbe, durchsicht: 0.75, rand: 0.6 (wie stark der Rand zunimmt), rau: 0.2, doppelt, ecken, leuchten, leuchtkraft, glanz: 0.45 })
   *  Auf Stufe 2 mit Glanzlichtern; darunter ein leichteres Material (Licht je Ecke gerechnet): Viele durchsichtige Schichten
   *  uebereinander sind auf einem Telefon das Teuerste am ganzen Bild. Beide haben `emissive` und `opacity`. */
  H.glas = function (o) {
    o = o || {};
    var fein = H.q.stufe >= 2 && !o.einfach;
    var p = { color: new T.Color(o.farbe || '#dff0d0'), transparent: true, opacity: 1 - (o.durchsicht === undefined ? 0.75 : o.durchsicht), depthWrite: false, side: o.doppelt ? T.DoubleSide : T.FrontSide, vertexColors: !!o.ecken };
    var m;
    if (fein) { p.roughness = o.rau === undefined ? 0.2 : o.rau; p.metalness = 0; m = new T.MeshStandardMaterial(p); m.envMapIntensity = o.glanz === undefined ? 0.45 : o.glanz; }
    else { m = new T.MeshLambertMaterial(p); m.color.multiplyScalar(1.12); }
    if (o.leuchten) { m.emissive = new T.Color(o.leuchten); m.emissiveIntensity = o.leuchtkraft === undefined ? 0.25 : o.leuchtkraft; }
    var rand = o.rand === undefined ? 0.6 : o.rand;
    m.userData.gsRand = { value: rand };
    _flick(m, 'glas', function (sh) {
      sh.uniforms.gsRand = m.userData.gsRand;
      /* Der Randwert entsteht je Ecke (billig) und wird ueber die Flaeche gemittelt */
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying float gsRandV;')
        .replace('#include <project_vertex>', '#include <project_vertex>\ngsRandV = pow( 1.0 - abs( dot( normalize( transformedNormal ), normalize( mvPosition.xyz ) ) ), 2.5 );');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float gsRand;\nvarying float gsRandV;')
        .replace('gl_FragColor = vec4( outgoingLight, diffuseColor.a );', 'gl_FragColor = vec4( outgoingLight, clamp( diffuseColor.a + gsRandV * gsRand, 0.0, 1.0 ) );');
    });
    return m;
  };

  /* Mehrere Flicken an einem Material (glas + rand) vertragen sich: jeder haengt sich an, der Schluessel haelt die Programme auseinander. */
  function _flick(m, name, fn) {
    var alt = m.onBeforeCompile, altKey = m.customProgramCacheKey;
    var vor = (m.userData.gsFlick || '');
    m.userData.gsFlick = vor + '|' + name;
    m.onBeforeCompile = function (sh, r) { if (vor) alt.call(m, sh, r); fn(sh); };
    m.customProgramCacheKey = function () { return m.userData.gsFlick; };
    void altKey;
    m.needsUpdate = true;
  }

  /** Bildpunkte wegwerfen, aber erst nach der letzten Textur. Wie grob eine Textur zu lesen ist, rechnet der Grafikchip aus den Nachbarpunkten; nach einem `discard` rechnen die
   *  nicht mehr mit, und der Wert ist laut Norm undefiniert: Die Schnittkante flackert auf manchen Geraeten, auch wenn alles stillsteht. (Der Schatten-Durchgang liest keine Textur.) */
  H.wirfWeg = function (sh, wann) {
    var ort = sh.fragmentShader.indexOf('#include <dithering_fragment>') < 0 ? '#include <clipping_planes_fragment>' : '#include <dithering_fragment>';
    sh.fragmentShader = sh.fragmentShader.replace(ort, ort + '\nif ( ' + wann + ' ) discard;');
  };

  /** Weicher Rand: Das Material laeuft nach aussen aus (waagrecht gemessen, in Weltkoordinaten).
   *  rand(material, { mitte: [x, z], halb: [hx, hz] (bis hier voll sichtbar), weich: 0.6 (Breite des Auslaufs), vorn: true (Seite +Z bleibt hart),
   *                   grund: '#0e221c' (Farbe der Buehne dahinter) })
   *  Dichte Flaechen gehen erst in die Farbe der Buehne ueber und loesen sich dann in Rasterpunkte auf (keine Sortierfehler,
   *  die Tiefe bleibt richtig); durchsichtige werden einfach durchsichtiger. Gibt das Material zurueck. */
  H.rand = function (m, o) {
    o = o || {};
    var u = { value: new T.Vector4((o.mitte || [0, 0])[0], (o.mitte || [0, 0])[1], (o.halb || [1, 1])[0], (o.halb || [1, 1])[1]) };
    var w = { value: new T.Vector3(o.weich === undefined ? 0.6 : o.weich, o.vorn === false ? 0 : 1, m.transparent ? 1 : 0) };
    var gf = { value: new T.Color(o.grund || '#0e221c') };
    m.userData.gsRandU = u; m.userData.gsRandW = w;
    _flick(m, 'rand', function (sh) {
      sh.uniforms.gsRandU = u; sh.uniforms.gsRandW = w; sh.uniforms.gsRandG = gf;
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 gsWelt;')
        .replace('#include <project_vertex>', '#include <project_vertex>\nvec4 gsW4 = vec4( transformed, 1.0 );\n#ifdef USE_INSTANCING\ngsW4 = instanceMatrix * gsW4;\n#endif\ngsWelt = ( modelMatrix * gsW4 ).xyz;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 gsWelt;\nuniform vec4 gsRandU;\nuniform vec3 gsRandW;\nuniform vec3 gsRandG;')
        .replace('#include <dithering_fragment>',
          '#include <dithering_fragment>\n' +
          'vec2 gsD = abs( gsWelt.xz - gsRandU.xy ) - gsRandU.zw;\n' +
          'if ( gsRandW.y > 0.5 && gsWelt.z > gsRandU.y ) gsD.y = 0.0;\n' +
          'float gsA = 1.0 - smoothstep( 0.0, gsRandW.x, length( max( gsD, 0.0 ) ) );\n' +
          'if ( gsA < 0.999 ) {\n' +
          '  if ( gsRandW.z > 0.5 ) { gl_FragColor.a *= gsA * gsA; if ( gl_FragColor.a < 0.004 ) discard; }\n' +
          '  else {\n' +
          '    float gsN = fract( 52.9829189 * fract( dot( gl_FragCoord.xy, vec2( 0.06711056, 0.00583715 ) ) ) );\n' +
          '    if ( gsA < 0.5 && gsA * 2.0 < gsN * 0.98 + 0.02 ) discard;\n' +
          '    gl_FragColor.rgb = mix( gsRandG, gl_FragColor.rgb, smoothstep( 0.12, 0.95, gsA ) );\n' +
          '  }\n' +
          '}');
    });
    return m;
  };

  /** Derselbe Auslauf als Zahl 1 … 0, fuer dichte Dinge, die am Rand lieber kleiner werden als sich aufzuloesen: scale *= H.randMass(o, x, z). */
  H.randMass = function (o, x, z) {
    var m = o.mitte || [0, 0], h = o.halb || [1, 1], w = o.weich === undefined ? 0.6 : o.weich;
    var dx = Math.max(0, Math.abs(x - m[0]) - h[0]), dz = Math.max(0, Math.abs(z - m[1]) - h[1]);
    if (o.vorn !== false && z > m[1]) dz = 0;
    var t = H.klemm(Math.sqrt(dx * dx + dz * dz) / Math.max(1e-6, w), 0, 1);
    return 1 - t * t * (3 - 2 * t);
  };

  /** Weicher Lichtfleck (Sprite), z. B. als Schein um einen Blattgruenkoerper oder als Sonnenfleck. */
  H.schein = function (o) {
    o = o || {};
    var e = H._tex.schein;
    if (!e) {
      var c = document.createElement('canvas'); c.width = c.height = 64;
      var x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
      g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.35, 'rgba(255,255,255,0.35)'); g.addColorStop(1, 'rgba(255,255,255,0)');
      x.fillStyle = g; x.fillRect(0, 0, 64, 64);
      e = H._tex.schein = { canvas: c };
    }
    var m = new T.SpriteMaterial({ map: new T.CanvasTexture(e.canvas), color: new T.Color(o.farbe || '#ffffff'), transparent: true, opacity: o.kraft === undefined ? 0.6 : o.kraft, blending: T.AdditiveBlending, depthWrite: false });
    var s = new T.Sprite(m); s.scale.setScalar(o.groesse || 1);
    return s;
  };

  /** Material in der Farbe eines Stoffs (leuchtet leicht von selbst, bleibt also auch im Schatten lesbar). */
  H.stoff = function (name, o) {
    o = o || {};
    var f = new T.Color(H.farbe[name] || '#ffffff');
    if (name === 'licht' || name === 'elektron') {
      return new T.MeshBasicMaterial({ color: f, transparent: true, opacity: name === 'licht' ? 0.5 : 0.95, blending: T.AdditiveBlending, depthWrite: false, vertexColors: !!o.ecken, side: T.DoubleSide });
    }
    /* Teilchen leuchten vor allem aus sich selbst, und die Helligkeit der Buehne gilt fuer sie nicht (toneMapped): So hat ein Stoff ueberall die Farbe seines Knopfs,
     * auch nachts und auf der abgedunkelten Buehne */
    f.convertSRGBToLinear();
    return new T.MeshLambertMaterial({ color: f.clone().multiplyScalar(0.12), emissive: f, emissiveIntensity: o.leuchtkraft === undefined ? 0.82 : o.leuchtkraft * 1.8, transparent: true, vertexColors: !!o.ecken, toneMapped: false });
  };

  /* ---------- Teilchen: jede Sorte hat ihre eigene Form ---------- */
  function kugel(r, x, y, z, hell) {
    var s = H.q.stufe, g = s === 2 ? new T.SphereGeometry(r, 6, 4) : (s === 1 ? new T.SphereGeometry(r, 5, 3) : new T.IcosahedronGeometry(r, 0));
    H.lege(g, x, y, z);
    H.faerbe(g, new T.Color(hell, hell, hell));
    return g;
  }
  var FORMEN = {
    o2: function () { return [kugel(0.5, -0.36, 0, 0, 1), kugel(0.5, 0.36, 0, 0, 1)]; },
    co2: function () { return [kugel(0.4, 0, 0, 0, 0.5), kugel(0.44, -0.72, 0, 0, 1), kugel(0.44, 0.72, 0, 0, 1)]; },
    wasser: function () { return [kugel(0.5, 0, 0, 0, 1), kugel(0.3, 0.46, 0.36, 0, 1.25), kugel(0.3, -0.46, 0.36, 0, 1.25)]; },
    zucker: function () { var a = [], i; for (i = 0; i < 6; i++) a.push(kugel(0.3, Math.cos(i * Math.PI / 3) * 0.52, Math.sin(i * Math.PI / 3) * 0.52, 0, i === 0 ? 1.5 : 1)); return a; },
    mineral: function () { var g = new T.OctahedronGeometry(0.6, 0); H.faerbe(g, '#ffffff'); return [g]; },
    proton: function () { return [kugel(0.42, 0, 0, 0, 1)]; },
    elektron: function () { return [kugel(0.3, 0, 0, 0, 1)]; },
    atp: function () { return [kugel(0.42, -0.6, -0.1, 0, 0.7), kugel(0.32, 0, 0.12, 0, 1.2), kugel(0.32, 0.5, 0.12, 0, 1.2), kugel(0.32, 0.98, 0, 0, 1.4)]; },
    nadph: function () { return [kugel(0.42, -0.4, 0, 0, 1), kugel(0.42, 0.4, 0, 0, 0.75), kugel(0.24, 0.86, 0.22, 0, 1.6)]; },
    spore: function () { var g = kugel(0.5, 0, 0, 0, 1); H.lege(g, 0, 0, 0, 1.35, 0.9, 0.9); return [g]; },
    licht: function () {                              // Strich entlang Y: zwei gekreuzte Blaettchen, vorn hell, hinten auslaufend
      var a = [], i, g, c, k;
      for (i = 0; i < 2; i++) {
        g = new T.PlaneGeometry(0.1, 1, 1, 3); c = new Float32Array(g.attributes.position.count * 3);
        for (k = 0; k < g.attributes.position.count; k++) { var v = (g.attributes.position.getY(k) + 0.5); v = 1 - v; v = v * v; c[k * 3] = c[k * 3 + 1] = c[k * 3 + 2] = 0.05 + 0.95 * (1 - v); }
        g.setAttribute('color', new T.BufferAttribute(c, 3));
        if (i) g.rotateY(Math.PI / 2);
        a.push(g);
      }
      return a;
    }
  };
  H.formen = FORMEN;

  /** Instanzierte Teilchen eines Stoffs. teilchen(stoff, n, { groesse: 1 }) → Mesh mit
   *  setze(i, x, y, z, groesse, drehung) · richte(i, x, y, z, groesse, dx, dy, dz) (Laengsachse in Flugrichtung) · fertig() · daempfe(k 0…1) · betone(ja|nein) */
  H.teilchen = function (stoff, n, o) {
    o = o || {};
    var form = FORMEN[stoff] || FORMEN.proton, geo = H.zusammen(form());
    var mat = H.stoff(stoff, { ecken: true });
    var m = new T.InstancedMesh(geo, mat, n);
    m.frustumCulled = false; m.renderOrder = 6; m.userData.stoff = stoff;
    var arr = m.instanceMatrix.array, i;
    for (i = 0; i < arr.length; i++) arr[i] = 0;
    m.instanceMatrix.setUsage(T.DynamicDrawUsage);
    var basis = o.groesse || 1;
    m.setze = function (i, x, y, z, g, dreh) {
      dreh = dreh || 0; _e.set(dreh * 0.7, dreh, dreh * 1.3); _q.setFromEuler(_e);
      _p.set(x, y, z); _s.setScalar((g === undefined ? 1 : g) * basis * m.mass);
      _m.compose(_p, _q, _s); _m.toArray(arr, i * 16);
    };
    m.richte = function (i, x, y, z, g, dx, dy, dz) {
      _v1.set(dx, dy, dz); if (_v1.lengthSq() < 1e-12) _v1.set(0, 1, 0); _v1.normalize();
      _q.setFromUnitVectors(_auf, _v1); _p.set(x, y, z); _s.setScalar((g === undefined ? 1 : g) * basis * m.mass);
      _m.compose(_p, _q, _s); _m.toArray(arr, i * 16);
    };
    m.fertig = function () { m.mass += (m.massZiel - m.mass) * 0.12; m.instanceMatrix.needsUpdate = true; };
    var voll = mat.opacity, kraft = mat.emissiveIntensity;
    m.mass = m.massZiel = 1;                                                    // wer diesem Stoff folgt, sieht ihn groesser und heller
    m.betone = function (an) { m.massZiel = an ? Math.min(2.6, Math.max(1.5, 0.06 / basis)) : 1; if (kraft !== undefined && an) mat.emissiveIntensity = kraft * 1.15; };
    m.daempfe = function (k) { mat.opacity = voll * (0.1 + 0.9 * k); if (kraft !== undefined) mat.emissiveIntensity = kraft * (0.15 + 0.85 * k); mat.depthWrite = k > 0.5 && stoff !== 'licht' && stoff !== 'elektron'; };
    return m;
  };

  /** Fliessende Teilchen entlang einer oder mehrerer Bahnen.
   *  strom({ stoff, bahn: Kurve | [Kurven], n: 40, tempo: 0.5 (Einheiten je Sekunde), streuung: 0.05 (seitlich), groesse: 0.05,
   *          zittern: 0 (Unruhe wie bei Gas), ende: 0.15 (Anteil der Bahn zum Ein- und Ausblenden), samen: 1, dreh: 1, fest: false })
   *  `n` gilt fuer die beste Stufe; auf schwaecheren Geraeten nimmt der Helfer von selbst weniger (q.teilchen), ausser mit fest: true.
   *  → { objekt (in die Gruppe haengen), takt(dt), staerke (0…1: wie viel fliesst, weich nachgefuehrt), tempo, daempfe(k), stoff } */
  H.strom = function (o) {
    var bahnen = o.bahn && o.bahn.length !== undefined && !o.bahn.getPoint ? o.bahn : [o.bahn];
    var n = Math.max(2, Math.round((o.n || 40) * (o.fest ? 1 : H.q.teilchen))), K = 48, nb = bahnen.length, i, j, b;
    var tab = new Float32Array(nb * (K + 1) * 3), lang = new Float32Array(nb), P = new T.Vector3();
    for (b = 0; b < nb; b++) {
      lang[b] = Math.max(1e-6, bahnen[b].getLength());
      for (j = 0; j <= K; j++) { bahnen[b].getPointAt(j / K, P); tab[(b * (K + 1) + j) * 3] = P.x; tab[(b * (K + 1) + j) * 3 + 1] = P.y; tab[(b * (K + 1) + j) * 3 + 2] = P.z; }
    }
    var rnd = H.zufall(o.samen || 7 + n * 13 + nb), mesh = H.teilchen(o.stoff, n, { groesse: o.groesse || 0.05 });
    var u = new Float32Array(n), wo = new Uint16Array(n), ox = new Float32Array(n), oy = new Float32Array(n), ph = new Float32Array(n), sicht = new Float32Array(n), gr = new Float32Array(n);
    for (i = 0; i < n; i++) {
      wo[i] = i % nb; u[i] = rnd(); var a = rnd() * Math.PI * 2, r = Math.sqrt(rnd());
      ox[i] = Math.cos(a) * r; oy[i] = Math.sin(a) * r; ph[i] = rnd() * 100; sicht[i] = 0; gr[i] = 0.8 + rnd() * 0.4;
    }
    /* Reihenfolge mischen: wer bei geringer Staerke uebrig bleibt, soll ueber alle Bahnen verteilt sein. */
    var rang = new Float32Array(n); for (i = 0; i < n; i++) rang[i] = (i * 0.61803398875) % 1;
    var richten = o.stoff === 'licht', zeit = 0;
    var S = {
      objekt: mesh, stoff: o.stoff, staerke: o.staerke === undefined ? 1 : o.staerke, tempo: o.tempo === undefined ? 0.5 : o.tempo,
      streuung: o.streuung === undefined ? 0.05 : o.streuung, zittern: o.zittern || 0, ende: o.ende === undefined ? 0.15 : o.ende, dreh: o.dreh === undefined ? 1 : o.dreh,
      daempfe: function (k) { mesh.daempfe(k); }, betone: function (an) { mesh.betone(an); },
      takt: function (dt) {
        var tf = H.tempoFaktor, anteil = S.staerke * H.dichte, k, f, x, y, z, tx, ty, tz, l, ax, ay, az, bx, by, bz, g, ee = S.ende, uu, o3, zi = S.zittern, st = S.streuung;
        zeit += dt * tf;
        var nach = 1 - Math.exp(-dt * 3);
        for (i = 0; i < n; i++) {
          b = wo[i];
          uu = u[i] + dt * tf * S.tempo / lang[b];
          if (uu >= 1) uu -= Math.floor(uu); else if (uu < 0) uu -= Math.floor(uu);
          u[i] = uu;
          sicht[i] += ((rang[i] < anteil ? 1 : 0) - sicht[i]) * nach;
          if (sicht[i] < 0.01) { mesh.setze(i, 0, 0, 0, 0, 0); continue; }
          f = uu * K; k = Math.floor(f); if (k >= K) k = K - 1; f -= k; o3 = (b * (K + 1) + k) * 3;
          tx = tab[o3 + 3] - tab[o3]; ty = tab[o3 + 4] - tab[o3 + 1]; tz = tab[o3 + 5] - tab[o3 + 2];
          x = tab[o3] + tx * f; y = tab[o3 + 1] + ty * f; z = tab[o3 + 2] + tz * f;
          l = Math.sqrt(tx * tx + ty * ty + tz * tz) || 1; tx /= l; ty /= l; tz /= l;
          /* zwei Richtungen quer zur Bahn (ohne Kreuzprodukt-Objekte) */
          if (Math.abs(ty) < 0.9) { ax = tz; ay = 0; az = -tx; } else { ax = 0; ay = -tz; az = ty; }
          l = Math.sqrt(ax * ax + ay * ay + az * az) || 1; ax /= l; ay /= l; az /= l;
          bx = ty * az - tz * ay; by = tz * ax - tx * az; bz = tx * ay - ty * ax;
          var qx = ox[i] * st, qy = oy[i] * st;
          if (zi) { qx += Math.sin(zeit * 1.7 + ph[i]) * zi + Math.sin(zeit * 3.1 + ph[i] * 1.7) * zi * 0.5; qy += Math.cos(zeit * 1.3 + ph[i] * 2.1) * zi + Math.sin(zeit * 2.7 + ph[i] * 0.6) * zi * 0.5; }
          x += ax * qx + bx * qy; y += ay * qx + by * qy; z += az * qx + bz * qy;
          g = gr[i] * sicht[i];
          if (ee > 0) { if (uu < ee) g *= uu / ee; else if (uu > 1 - ee) g *= (1 - uu) / ee; }
          if (richten) mesh.richte(i, x, y, z, g, tx, ty, tz); else mesh.setze(i, x, y, z, g, (zeit * 0.9 * S.dreh + ph[i]));
        }
        mesh.fertig();
      }
    };
    S.takt(0);
    return S;
  };

  /** „Folge dem Stoff": dieser Strom wird groesser und heller, alle anderen werden gedaempft. folge(stroeme, 'o2') · folge(stroeme, null) hebt es auf. */
  H.folge = function (stroeme, stoff) {
    for (var i = 0; i < stroeme.length; i++) {
      var ihm = !!stoff && stroeme[i].stoff === stoff;
      stroeme[i].daempfe(!stoff || ihm ? 1 : 0.12); if (stroeme[i].betone) stroeme[i].betone(ihm);
    }
  };

  /** Viele aehnliche Zellkoerper als EIN Zeichenaufruf.
   *  zellen({ form: 'kugel'|'saeule'|'quader'|'ei' | Geometrie, n, material, unruhe: 0.08, seg,
   *           setze: function (i, o) { o.position.set(…); o.scale.set(…); o.rotation.set(…); return true/false; }, farbe: function (i, farbe) {…} })
   *  → InstancedMesh (count = Zahl der gesetzten Zellen). `setze` darf `false` liefern: diese Zelle entfaellt. */
  H.zellen = function (o) {
    var seg = o.seg || (H.q.stufe === 2 ? 3 : 2), geo;
    if (o.form && o.form.isBufferGeometry) geo = o.form;
    else if (o.form === 'saeule') geo = H.rundquader(1, 1, 1, 0.32, seg);
    else if (o.form === 'quader') geo = H.rundquader(1, 1, 1, 0.2, Math.max(2, seg - 1));
    else if (o.form === 'ei') { geo = new T.SphereGeometry(0.5, 3 + seg * 2, 1 + seg * 2); H.lege(geo, 0, 0, 0, 1, 1.3, 1); }
    else geo = new T.SphereGeometry(0.5, 3 + seg * 2, 1 + seg * 2);
    if (o.unruhe !== 0 && !(o.form && o.form.isBufferGeometry)) H.verforme(geo, o.unruhe === undefined ? 0.06 : o.unruhe, 2.2, o.samen || 1);
    var m = new T.InstancedMesh(geo, o.material, o.n), d = new T.Object3D(), c = new T.Color(), k = 0, i;
    for (i = 0; i < o.n; i++) {
      d.position.set(0, 0, 0); d.rotation.set(0, 0, 0); d.scale.set(1, 1, 1);
      if (o.setze(i, d) === false) continue;
      d.updateMatrix(); m.setMatrixAt(k, d.matrix);
      if (o.farbe) { c.setRGB(1, 1, 1); o.farbe(i, c); m.setColorAt(k, c); }
      k++;
    }
    m.count = k; m.instanceMatrix.needsUpdate = true;
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
    m.frustumCulled = false;
    return m;
  };
})();
