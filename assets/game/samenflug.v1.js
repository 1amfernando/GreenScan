/* Samenflug (v33.126). Entwurf: docs/superpowers/specs/2026-12-22-samenflug-design.md
   RECHNUNG (deterministisch, ohne DOM) · BILD · TON · SPEICHER/OBERFLAECHE. Texte vom Wirt (gsSamenTexte).
   Masse: 10 px = 1 m. y zaehlt nach OBEN. */
(function () {
'use strict';
var DT = 1 / 60, M = 10, WIND = 92, DECKE = 1100, REVIER = 200, SPEICHER = 'gs_samenflug', MAXBAUM = 120;
/* Samenarten: [Sinken, Sturz-Schwere, Schwung-Ausbeute, Kronen-Kraft, frei ab Auftraegen] */
var SAMEN = [
  { sink: 56, schwer: 430, schwung: 0.3, krone: 1.0, frei: 0 },
  { sink: 70, schwer: 520, schwung: 0.4, krone: 1.18, frei: 3 },
  { sink: 44, schwer: 370, schwung: 0.26, krone: 0.95, frei: 8 }
];

/* ─────────────── 1 · RECHNUNG ─────────────── */
function mix(a, b, c) { var h = Math.imul((a | 0) ^ 0x9E3779B9, 0x85EBCA6B); h = Math.imul(h ^ (b | 0) ^ (h >>> 13), 0xC2B2AE35); h = Math.imul(h ^ (c | 0) ^ (h >>> 16), 0x27D4EB2F); return ((h ^ (h >>> 15)) >>> 0) / 4294967296; }
function zone(x) { var m = x / M; return m < 150 ? 0 : m < 400 ? 1 : m < 800 ? 2 : m < 1400 ? 3 : 4; } // Wiese, Fluss, Bergwald, Alp, Firn
var ZONE_WASSER = [0.08, 0.6, 0.18, 0.14, 0.2], ZONE_HOCH = [26, 14, 78, 130, 100];

function wasserIm(seed, i) { // Becken im Abschnitt i (je 620 px)
  if (i < 1) return null;
  if (mix(seed, i, 11) > ZONE_WASSER[zone(i * 620)]) return null;
  var a = i * 620 + 80 + mix(seed, i, 12) * 200; return [a, a + 120 + mix(seed, i, 13) * 190];
}
function wasser(seed, x) { var w = wasserIm(seed, Math.floor(x / 620)); return !!w && x >= w[0] && x <= w[1]; }
function boden(seed, x) {
  var hoch = ZONE_HOCH[zone(x)], p = mix(seed, 1, 2) * 6.28;
  var h = (Math.sin(x * 0.0043 + p) * 0.55 + Math.sin(x * 0.0117 + p * 2.3) * 0.3 + Math.sin(x * 0.029 + p) * 0.08 + 0.75) * hoch * Math.min(1, x / 500);
  var i = Math.floor(x / 620);
  for (var k = i - 1; k <= i + 1; k++) { var w = wasserIm(seed, k); if (!w) continue; var d = x < w[0] ? w[0] - x : x > w[1] ? x - w[1] : 0; if (d < 110) h *= d / 110; }
  return Math.max(0, h);
}
function thermik(seed, i) { // Aufwindsaeule im Abschnitt i (je 560 px); je weiter, desto seltener
  if (i < 1) return null;
  var w = Math.max(0.28, 0.72 - i * 0.012);
  if (i > 1 && mix(seed, i, 21) > w) return null;
  return { x: i * 560 + mix(seed, i, 22) * 300, b: 58 + mix(seed, i, 23) * 36, h: 260 + mix(seed, i, 24) * 220 };
}
function tropfen(seed, i) { // Bogen aus 5 Tropfen (je 430 px)
  if (i < 1 || mix(seed, i, 31) > 0.72) return [];
  var x0 = i * 430 + mix(seed, i, 32) * 120, y0 = boden(seed, x0 + 100) + 70 + mix(seed, i, 33) * 220, bogen = (mix(seed, i, 34) - 0.5) * 110, aus = [];
  for (var n = 0; n < 5; n++) aus.push({ x: x0 + n * 46, y: y0 + Math.sin(n / 4 * Math.PI) * bogen, k: i * 8 + n });
  return aus;
}
function baumMasse(seed, b) { // Stamm und Krone eines gepflanzten Baums
  var hoehe = 52 + b.g * 24, grund = boden(seed, b.x);
  return { grund: grund, hoehe: hoehe, cx: b.x, cy: grund + hoehe * 0.8, r: 20 + b.g * 7 };
}

function neu(seed, art, startM, baeume) {
  var x = startM * M;
  return { v: 1, seed: seed | 0, art: art, x: x, y: boden(seed, x) + 190, vx: 165, vy: 150, offen: true, start: startM, t: 0, vorbei: false, nass: false,
    tropfen: 0, kette: 0, ketteRest: 0, kronen: 0, thermiken: 0, hoch: 0, vogel: 0, weg: {}, ev: [], baeume: baeume || [] };
}

function schritt(s, halten) {
  if (s.vorbei) return;
  var S = SAMEN[s.art] || SAMEN[0];
  s.t += DT;
  if (halten !== s.offen) {
    s.offen = halten;
    if (halten && s.vy < -90) { // Abfangen: Sturz wird zu Schwung
      var w = -s.vy; s.vx += w * S.schwung; s.vy *= 0.12; s.ev.push({ t: 'schwung', w: w });
    } else s.ev.push({ t: halten ? 'auf' : 'zu' });
  }
  if (s.vogel > 0) {
    s.vogel -= DT; s.vx += (270 - s.vx) * 4 * DT; s.vy += (95 - s.vy) * 4 * DT;
  } else if (halten) {
    var zuviel = Math.max(0, s.vx - WIND);
    s.vy += ((-S.sink - s.vy) * 1.5 + zuviel * 1.0) * DT;
    s.vx -= zuviel * 0.8 * DT; s.vx += Math.max(0, WIND - s.vx) * 2 * DT;
  } else {
    s.vy = Math.max(-360, s.vy - S.schwer * DT);
    if (s.vy < 0) s.vx += -s.vy * 0.3 * DT;
    s.vx -= (s.vx - WIND) * 0.1 * DT;
  }
  var th = thermik(s.seed, Math.floor(s.x / 560)) , th2 = th || thermik(s.seed, Math.floor(s.x / 560) - 1);
  if (th2 && s.x > th2.x && s.x < th2.x + th2.b && s.y < th2.h) {
    s.vy = Math.min(halten ? 105 : Math.max(s.vy, 30), s.vy + (halten ? 430 : 170) * DT);
    s.vx -= (s.vx - 70) * (halten ? 1.1 : 0.2) * DT;
    var tk = 't' + Math.round(th2.x); if (halten && !s.weg[tk]) { s.weg[tk] = 1; s.thermiken++; s.ev.push({ t: 'thermik' }); }
  }
  s.vx = Math.max(40, Math.min(430, s.vx));
  s.x += s.vx * DT; s.y += s.vy * DT;
  if (s.y > DECKE) { s.y = DECKE; if (s.vy > 0) s.vy = 0; }
  if (s.ketteRest > 0) { s.ketteRest -= DT; if (s.ketteRest <= 0) s.kette = 0; }
  var i = Math.floor(s.x / 430);
  for (var k = i - 1; k <= i; k++) {
    var tr = tropfen(s.seed, k);
    for (var n = 0; n < tr.length; n++) {
      var d = tr[n]; if (s.weg['d' + d.k] || Math.abs(d.x - s.x) > 22 || Math.abs(d.y - s.y) > 22) continue;
      s.weg['d' + d.k] = 1; s.tropfen++; s.kette++; s.ketteRest = 1.6; s.vy = Math.max(s.vy, 0) + 18; s.vx += 8; s.ev.push({ t: 'tropfen', x: d.x, y: d.y, kette: s.kette });
    }
  }
  for (var j = 0; j < s.baeume.length; j++) {
    var b = s.baeume[j]; if (Math.abs(b.x - s.x) > 200) continue;
    var bm = baumMasse(s.seed, b);
    if (!halten && s.vy < 0 && !s.weg['b' + b.x] && Math.hypot(s.x - bm.cx, s.y - bm.cy) < bm.r + 6) {
      s.weg['b' + b.x] = 1; s.kronen++; s.vy = Math.min(460, (230 - s.vy * 0.55) * S.krone); s.vx = Math.min(430, s.vx + 55);
      s.ev.push({ t: 'krone', x: bm.cx, y: bm.cy, baum: b });
    }
    if (b.g >= 4 && !s.weg['v' + b.x] && Math.hypot(s.x - bm.cx, s.y - (bm.cy + bm.r + 46)) < 30) { s.weg['v' + b.x] = 1; s.vogel = 1.5; s.ev.push({ t: 'vogel' }); }
  }
  s.hoch = Math.max(s.hoch, (s.y - boden(s.seed, s.x)) / M);
  var g = boden(s.seed, s.x);
  if (s.y <= g) { s.y = g; s.vorbei = true; s.nass = wasser(s.seed, s.x); s.ev.push({ t: s.nass ? 'platsch' : 'landung' }); }
}
function weite(s) { return Math.floor(s.x / M); }

/* Der gelandete Same wird zum Baum — oder laesst einen nahen wachsen. Alle anderen altern. */
function pflanze(D, s) {
  D.baeume.forEach(function (b) { b.z = (b.z || 0) + 1; if (b.z % 6 === 0 && b.g < 5) b.g++; });
  if (s.nass) return null;
  var gut = Math.min(5, 1 + Math.floor(s.tropfen / 8) + Math.floor((weite(s) - s.start) / 250));
  var nah = null; D.baeume.forEach(function (b) { if (Math.abs(b.x - s.x) < 60 && (!nah || Math.abs(b.x - s.x) < Math.abs(nah.x - s.x))) nah = b; });
  if (nah) { nah.g = Math.min(5, Math.max(nah.g + 1, gut)); return { baum: nah, neu: false }; }
  var z = zone(s.x), art = z === 0 ? (mix(s.seed, s.x | 0, 5) < .5 ? 0 : 4) : z === 1 ? 1 : z === 2 ? (mix(s.seed, s.x | 0, 5) < .5 ? 2 : 0) : z === 3 ? 2 : 3;
  var baum = { x: Math.round(s.x), a: art, g: gut, z: 0, v: Math.floor(mix(s.seed, s.x | 0, 6) * 1000) };
  D.baeume.push(baum);
  if (D.baeume.length > MAXBAUM) { var k = 0; D.baeume.forEach(function (b, i) { if (b !== baum && (b.g < D.baeume[k].g || D.baeume[k] === baum)) k = i; }); D.baeume.splice(k, 1); }
  return { baum: baum, neu: true };
}

/* Auftraege: immer drei, jeder erledigte macht dem naechsten Platz. */
var AUFTRAG = ['strecke', 'tropfen', 'kronen', 'thermik', 'hoehe'];
function neuerAuftrag(n) {
  var t = AUFTRAG[n % AUFTRAG.length], stufe = Math.floor(n / AUFTRAG.length);
  return { t: t, ziel: t === 'strecke' ? 100 + stufe * 150 : t === 'tropfen' ? 10 + stufe * 8 : t === 'kronen' ? 1 + stufe : t === 'thermik' ? 2 + stufe : 40 + stufe * 15 };
}
function stand(a, s) { return a.t === 'strecke' ? weite(s) - s.start : a.t === 'tropfen' ? s.tropfen : a.t === 'kronen' ? s.kronen : a.t === 'thermik' ? s.thermiken : Math.floor(s.hoch); }

/* Selbsttest: ein einfacher Pilot fliegt Lauf um Lauf in DENSELBEN Wald. */
function selbsttest(laeufe) {
  var D = leer(), aus = { weiten: [], fehler: [], baeume: 0, kronen: 0 };
  for (var n = 0; n < (laeufe || 20); n++) {
    var s = neu(4711, 0, 0, D.baeume), t = 0, sturz = 0;
    while (!s.vorbei && t < 60 * 600) {
      var alt = s.y - boden(s.seed, s.x), th = thermik(s.seed, Math.floor(s.x / 560)), inTh = th && s.x > th.x && s.x < th.x + th.b;
      if (sturz > 0) sturz--; else if (!inTh && alt > 120 + (n % 5) * 20 && s.vy < 0 && t % 90 === 0) sturz = 24 + (n % 3) * 8;
      schritt(s, !(sturz > 0 && alt > 60)); s.ev.length = 0; t++;
    }
    if (!s.vorbei) aus.fehler.push('Flug ' + n + ' landet nicht');
    if (!isFinite(s.x + s.y + s.vx + s.vy)) aus.fehler.push('Flug ' + n + ': keine Zahl');
    aus.weiten.push(weite(s)); aus.kronen += s.kronen; pflanze(D, s);
  }
  aus.baeume = D.baeume.length;
  return aus;
}

/* ─────────────── 2 · BILD ─────────────── */
var HIMMEL = [ // oben, unten, ferne Berge, nahe Berge, Boden hell, Boden dunkel
  ['#3f8fd0', '#d9f0e2', '#8fc0c4', '#5a9c86', '#86c24f', '#2f6b35'],
  ['#2c76b8', '#ffe9c4', '#93b3c9', '#4f8a94', '#79b865', '#245c42'],
  ['#2a4f7c', '#ffc48a', '#8a86ab', '#4b5c78', '#5f9457', '#1d432f'],
  ['#2b2b66', '#ff9a8b', '#7c6a9e', '#43406e', '#7d9a72', '#2f4a43'],
  ['#050b23', '#2b4d77', '#26406a', '#172a4c', '#c7dbe8', '#5b7894']
];
function rgb(h) { return [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)]; }
function zwischen(a, b, t) { var A = rgb(a), B = rgb(b); return 'rgb(' + Math.round(A[0] + (B[0] - A[0]) * t) + ',' + Math.round(A[1] + (B[1] - A[1]) * t) + ',' + Math.round(A[2] + (B[2] - A[2]) * t) + ')'; }
function farben(x) {
  var z = zone(x), vor = zone(Math.max(0, x - 500));
  if (vor === z) return HIMMEL[z];
  var grenze = [0, 1500, 4000, 8000, 14000][z], t = Math.max(0, Math.min(1, (x - grenze) / 500));
  return HIMMEL[z].map(function (c, i) { return zwischen(HIMMEL[vor][i], c, t); });
}
function leinwand(w, h) { var c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; }

var LAUB = [['#4f9a3c', '#74bb48', '#a6d65c'], ['#6ea955', '#97c867', '#c5e07f'], ['#245b41', '#377a4e', '#55975a'], ['#1d4f4a', '#2f6e5f', '#4d9178'], ['#8fb83f', '#c3d44f', '#f0dd6a']];
/* Ein Baum, aus Zufall und Art gewachsen. w = Wuchs 0..1 (fuer die Wachstums-Szene). Fusspunkt (0,0), nach oben. */
function male(g, b, w, wind) {
  var z = b.v + 1, rnd = function () { z = (z * 9301 + 49297) % 233280; return z / 233280; };
  var H = (52 + b.g * 24) * Math.min(1, w * 1.35), R = (20 + b.g * 7) * Math.max(0, Math.min(1, (w - .35) / .65));
  var birke = b.a === 4, stamm = birke ? '#e8e4d8' : b.a === 2 ? '#7a4a2e' : '#4f3524';
  var dick = (3 + b.g * 1.5) * Math.min(1, w * 1.6), biege = (rnd() - .5) * 10;
  var cx = biege * .4 + wind * 2.5, cy = -H * .8;
  g.lineCap = 'round';
  g.fillStyle = stamm; g.beginPath(); g.moveTo(-dick, 2); g.quadraticCurveTo(-dick * .35, -H * .4, cx - dick * .25, -H * .72); g.lineTo(cx + dick * .25, -H * .72); g.quadraticCurveTo(dick * .45, -H * .4, dick, 2); g.fill();
  if (birke) { g.strokeStyle = '#3a372f'; g.lineWidth = 1; for (var q = 0; q < 6; q++) { var qy = -H * (.08 + q * .1); g.beginPath(); g.moveTo(-dick * .5, qy); g.lineTo(dick * .2 * rnd(), qy - 1); g.stroke(); } }
  if (w < .25) { g.fillStyle = '#9ed45e'; g.beginPath(); g.ellipse(-5, -H - 2, 6, 3, -.6, 0, 7); g.ellipse(5, -H - 2, 6, 3, .6, 0, 7); g.fill(); return; }
  g.strokeStyle = stamm;
  for (var a = 0; a < 4; a++) { var seite = a % 2 ? 1 : -1, ay = -H * (.45 + a * .08); g.lineWidth = Math.max(1, dick * .4); g.beginPath(); g.moveTo(cx * .5, ay); g.quadraticCurveTo(cx + seite * R * .35, ay - 6, cx + seite * R * (.5 + rnd() * .3), ay - 14 - rnd() * 12); g.stroke(); }
  var F = LAUB[b.a] || LAUB[0];
  function ballen(x, y, r) { // ein Laubballen aus Schatten, Mitte, Licht und Blaettern
    g.fillStyle = F[0]; g.beginPath(); g.arc(x + r * .08, y + r * .16, r, 0, 7); g.fill();
    g.fillStyle = F[1]; g.beginPath(); g.arc(x, y - r * .04, r * .86, 0, 7); g.fill();
    g.fillStyle = F[2]; for (var i = 0; i < 9; i++) { var wi = 3.5 + rnd() * 2.6, d = Math.sqrt(rnd()) * r * .82; g.beginPath(); g.ellipse(x - r * .16 + Math.cos(wi) * d * .2 + (rnd() - .5) * r * 1.2, y - r * .2 + (rnd() - .5) * r * 1.1, 2.6, 1.6, rnd() * 3, 0, 7); g.fill(); }
  }
  if (R <= 0) return;
  if (b.a === 3) { // Arve: Kegel aus Stufen
    for (var k = 0; k < 6; k++) { var t = k / 5, br = R * (1.15 - t * .85), ky = -H * .3 - t * H * .75; g.fillStyle = F[k % 2]; g.beginPath(); g.moveTo(cx * t - br, ky + 8); g.quadraticCurveTo(cx * t, ky - 2, cx * t + br, ky + 8); g.lineTo(cx * t, ky - R * .75); g.fill(); g.strokeStyle = 'rgba(235,247,255,.55)'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(cx * t - br * .7, ky + 5); g.lineTo(cx * t, ky - R * .62); g.stroke(); }
  } else if (b.a === 2) { // Foehre: flache Schirme
    [[0, -.98, 1.0], [-.62, -.82, .72], [.66, -.8, .7], [-.3, -.66, .55], [.34, -.64, .5]].forEach(function (p) { g.save(); g.translate(cx + p[0] * R, H * p[1]); g.scale(1.25, .55); ballen(0, 0, R * p[2] * .8); g.restore(); });
  } else {
    ballen(cx - R * .55, cy + R * .22, R * .66); ballen(cx + R * .58, cy + R * .18, R * .64); ballen(cx, cy - R * .34, R * .82); ballen(cx + R * .06, cy + R * .2, R * .72);
    if (b.a === 1) { g.lineWidth = 1.3; for (var h = 0; h < 22; h++) { var hx = cx + (rnd() - .5) * R * 2.2, hy = cy + (rnd() - .2) * R * .7, l = R * (.7 + rnd()); g.strokeStyle = F[1 + (h % 2)]; g.beginPath(); g.moveTo(hx, hy); g.quadraticCurveTo(hx + wind * 6, hy + l * .5, hx + wind * 10 + (rnd() - .5) * 6, Math.min(-4, hy + l)); g.stroke(); } }
    if (b.g >= 3 && b.a === 0) { g.fillStyle = '#fff3b0'; for (var bl = 0; bl < b.g * 4; bl++) { g.beginPath(); g.arc(cx + (rnd() - .5) * R * 1.7, cy + (rnd() - .5) * R * 1.2, 1.6, 0, 7); g.fill(); } }
  }
}
var baumCache = new Map();
function baumBild(b) {
  var key = b.a + ':' + b.g + ':' + b.v, c = baumCache.get(key); if (c) return c;
  if (baumCache.size > 160) baumCache.clear();
  c = leinwand(440, 560); var g = c.getContext('2d'); g.translate(220, 520); g.scale(2, 2); male(g, b, 1, 0); baumCache.set(key, c); return c;
}
function setzeBaum(g, b, x, y, mass, schwank) { g.save(); g.translate(x, y); g.rotate(schwank); g.scale(mass, mass); g.drawImage(baumBild(b), -110, -260, 220, 280); g.restore(); }

function malSamen(g, art, offen, t) { // (0,0) = Mitte
  g.lineCap = 'round';
  if (art === 1) { // Ahorn-Fluegelfrucht
    g.save(); g.rotate(offen ? Math.sin(t * 9) * .5 : 1.25);
    [-1, 1].forEach(function (s) { g.save(); g.scale(s, 1); var v = g.createLinearGradient(0, 0, 24, -6); v.addColorStop(0, '#c9893a'); v.addColorStop(1, 'rgba(255,224,160,.9)'); g.fillStyle = v; g.beginPath(); g.moveTo(1, 1); g.quadraticCurveTo(10, -13, 26, -7); g.quadraticCurveTo(20, 6, 2, 4); g.fill(); g.strokeStyle = 'rgba(120,70,20,.6)'; g.lineWidth = .8; g.beginPath(); g.moveTo(2, 2); g.lineTo(22, -5); g.moveTo(8, 0); g.lineTo(18, 1); g.stroke(); g.restore(); });
    g.fillStyle = '#7a4a1e'; g.beginPath(); g.arc(0, 3, 4, 0, 7); g.fill(); g.restore(); return;
  }
  var n = art === 2 ? 26 : 18, L = art === 2 ? 20 : 17, auf = offen ? 1 : .28;
  g.strokeStyle = art === 2 ? 'rgba(235,205,255,.92)' : 'rgba(255,255,255,.95)'; g.lineWidth = .9;
  for (var i = 0; i < n; i++) {
    var a = -Math.PI / 2 + (i / (n - 1) - .5) * 3.5 * auf, l = L * (.82 + .18 * Math.sin(i * 7)) * (offen ? 1 : 1.15), ex = Math.cos(a) * l, ey = Math.sin(a) * l - 3;
    g.beginPath(); g.moveTo(0, -3); g.quadraticCurveTo(ex * .4, ey * .7 - 3, ex, ey); g.stroke();
    g.fillStyle = '#fff'; g.beginPath(); g.arc(ex, ey, 1.25, 0, 7); g.fill();
  }
  g.strokeStyle = 'rgba(255,240,200,.9)'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(0, -3); g.lineTo(0, 9); g.stroke();
  g.fillStyle = art === 2 ? '#6b3f86' : '#8a5a22'; g.beginPath(); g.ellipse(0, 11, 2.6, 5, 0, 0, 7); g.fill();
}
function malVogel(g, x, y, t, mass) {
  var f = Math.sin(t * 11) * .7;
  g.save(); g.translate(x, y); g.scale(mass, mass); g.fillStyle = '#26333f';
  g.beginPath(); g.ellipse(0, 0, 10, 5, 0, 0, 7); g.fill(); g.beginPath(); g.arc(9, -3, 4, 0, 7); g.fill();
  g.fillStyle = '#f08a2a'; g.beginPath(); g.moveTo(12, -4); g.lineTo(18, -2); g.lineTo(12, -1); g.fill();
  g.fillStyle = '#3d5163'; g.beginPath(); g.moveTo(-4, -2); g.quadraticCurveTo(-2, -20 * f - 6, -16, -18 * f - 3); g.quadraticCurveTo(-8, -3, 5, -1); g.fill();
  g.restore();
}

/* Himmel, Sonne, zwei Bergketten — auf dem Schirm, mit Versatz aus der Welt */
function kulisse(g, seed, camX, camY, w, h, t, F) {
  var v = g.createLinearGradient(0, 0, 0, h); v.addColorStop(0, F[0]); v.addColorStop(.78, F[1]); g.fillStyle = v; g.fillRect(0, 0, w, h);
  var nacht = zone(camX) === 4;
  if (nacht) { g.fillStyle = '#fff'; for (var i = 0; i < 70; i++) { g.globalAlpha = .25 + .55 * Math.abs(Math.sin(t * .8 + i)); g.fillRect((mix(9, i, 1) * w - camX * .02 % w + w) % w, mix(9, i, 2) * h * .6, 1.4, 1.4); } g.globalAlpha = 1; }
  var sx = w * .74, sy = h * (.16 + zone(camX) * .045) + camY * .03;
  var so = g.createRadialGradient(sx, sy, 3, sx, sy, 170); so.addColorStop(0, nacht ? 'rgba(235,242,255,.95)' : 'rgba(255,248,214,.98)'); so.addColorStop(.11, nacht ? 'rgba(220,232,255,.85)' : 'rgba(255,230,160,.6)'); so.addColorStop(1, 'rgba(255,220,150,0)'); g.fillStyle = so; g.fillRect(0, 0, w, h);
  [[.08, .62, 130, F[2], 190], [.2, .74, 100, F[3], 120]].forEach(function (L, li) {
    g.fillStyle = L[3]; g.beginPath(); g.moveTo(0, h);
    for (var x = 0; x <= w + 8; x += 8) {
      var u = x + camX * L[0], p = u / L[4], i0 = Math.floor(p), f = p - i0, a = mix(seed, i0, 41 + li), b = mix(seed, i0 + 1, 41 + li);
      var y = h * L[1] - (a + (b - a) * (f * f * (3 - 2 * f))) * L[2] - Math.abs(Math.sin(u * .019)) * 7 + camY * L[0] * .9;
      g.lineTo(x, y);
    }
    g.lineTo(w, h); g.fill();
    var n = g.createLinearGradient(0, h * L[1] - 40, 0, h); n.addColorStop(0, 'rgba(255,255,255,0)'); n.addColorStop(1, 'rgba(255,255,255,' + (nacht ? .05 : .22) + ')'); g.fillStyle = n; g.fillRect(0, h * L[1] - 40, w, h);
  });
  g.fillStyle = 'rgba(255,255,255,' + (nacht ? .06 : .5) + ')';
  for (var c = 0; c < 5; c++) { var cx = ((mix(seed, c, 51) * 900 - camX * .05 - t * 5) % (w + 220) + w + 220) % (w + 220) - 110, cy = 40 + mix(seed, c, 52) * h * .3 + camY * .05; g.beginPath(); g.ellipse(cx, cy, 46, 13, 0, 0, 7); g.ellipse(cx + 26, cy - 8, 28, 14, 0, 0, 7); g.ellipse(cx - 24, cy - 3, 24, 11, 0, 0, 7); g.fill(); }
}

/* ─────────────── 3 · TON ─────────────── */
var ac = null, rauschen = null;
function klangAn() { try { if (!ac) { var K = window.AudioContext || window.webkitAudioContext; if (!K) return null; ac = new K(); } if (ac.state === 'suspended') ac.resume(); } catch (_) {} return ac; }
function ton(f, dauer, art, laut, wann, bis) {
  try {
    if (!klangAn()) return;
    var t = ac.currentTime + (wann || 0), o = ac.createOscillator(), g = ac.createGain();
    o.type = art || 'sine'; o.frequency.setValueAtTime(f, t); if (bis) o.frequency.exponentialRampToValueAtTime(bis, t + dauer);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(laut || .12, t + .015); g.gain.exponentialRampToValueAtTime(0.0001, t + dauer);
    o.connect(g); g.connect(ac.destination); o.start(t); o.stop(t + dauer + .03);
  } catch (_) {}
}
function windTon(staerke) { // gefiltertes Rauschen, lauter und heller mit dem Tempo
  try {
    if (!ac) return;
    if (!rauschen) {
      var n = ac.sampleRate * 2, buf = ac.createBuffer(1, n, ac.sampleRate), d = buf.getChannelData(0), l = 0;
      for (var i = 0; i < n; i++) { l = l * .96 + (Math.random() * 2 - 1) * .04; d[i] = l * 3; }
      var q = ac.createBufferSource(); q.buffer = buf; q.loop = true;
      var f = ac.createBiquadFilter(); f.type = 'lowpass'; var g = ac.createGain(); g.gain.value = 0;
      q.connect(f); f.connect(g); g.connect(ac.destination); q.start(); rauschen = { q: q, f: f, g: g };
    }
    rauschen.g.gain.setTargetAtTime(staerke * .32, ac.currentTime, .12);
    rauschen.f.frequency.setTargetAtTime(280 + staerke * 1700, ac.currentTime, .12);
  } catch (_) {}
}
function windAus() { try { if (rauschen) { rauschen.q.stop(); rauschen = null; } } catch (_) {} }
var LEITER = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24];
function note(i) { return 392 * Math.pow(2, LEITER[Math.min(i, LEITER.length - 1)] / 12); }

/* ─────────────── 4 · SPEICHER UND OBERFLAECHE ─────────────── */
var host = { texte: function () { return {}; }, konto: function () { return 'gast'; }, meldeVoll: function () {} };
function leer() { return { welt: 0, baeume: [], best: 0, top: [], fluege: 0, auftraege: [neuerAuftrag(0), neuerAuftrag(1), neuerAuftrag(2)], erledigt: 0, naechster: 3, samen: 0, ton: true, gesehen: false, lauf: null }; }
function alles() {
  try { var x = JSON.parse(localStorage.getItem(SPEICHER) || 'null'); if (x && typeof x === 'object' && x.konten && typeof x.konten === 'object') return x; } catch (_) {}
  return { v: 1, konten: {} };
}
function lies(konto) {
  var x = alles().konten, k = Object.prototype.hasOwnProperty.call(x, konto) ? x[konto] : null, D = leer();
  if (k && typeof k === 'object') {
    D.welt = k.welt | 0; D.best = +k.best || 0; D.fluege = +k.fluege || 0; D.erledigt = +k.erledigt || 0; D.naechster = +k.naechster || 3; D.ton = k.ton !== false; D.gesehen = !!k.gesehen;
    D.samen = SAMEN[k.samen | 0] && D.erledigt >= SAMEN[k.samen | 0].frei ? k.samen | 0 : 0;
    if (Array.isArray(k.baeume)) D.baeume = k.baeume.filter(function (b) { return b && isFinite(b.x) && isFinite(b.g); }).slice(-MAXBAUM).map(function (b) { return { x: +b.x, a: (b.a | 0) % 5, g: Math.max(1, Math.min(5, b.g | 0)), z: b.z | 0, v: b.v | 0 }; });
    if (Array.isArray(k.top)) D.top = k.top.filter(function (r) { return r && isFinite(r.m); }).slice(0, 5);
    if (Array.isArray(k.auftraege) && k.auftraege.length === 3 && k.auftraege.every(function (a) { return a && AUFTRAG.indexOf(a.t) >= 0 && a.ziel > 0; })) D.auftraege = k.auftraege;
    if (k.lauf && k.lauf.v === 1 && !k.lauf.vorbei && isFinite(k.lauf.x + k.lauf.y + k.lauf.vx + k.lauf.vy)) D.lauf = k.lauf;
  }
  if (!D.welt) D.welt = (Date.now() & 0x7fffffff) || 1;
  return D;
}
var voll = false;
function schreib(konto, D) {
  var x = alles(); x.konten[konto] = D;
  var ok = true;
  try { ok = localStorage.setItem(SPEICHER, JSON.stringify(x)) !== false; } catch (_) { ok = false; }
  if (!ok && !voll) { voll = true; host.meldeVoll(); }
  if (ok) voll = false;
  return ok;
}
/* Flug abschliessen: Baum, Bestweite, Auftraege. Gibt zurueck, was die Anzeige erzaehlt. */
function abschliessen(D, s) {
  var m = weite(s), aus = { m: m, rekord: m > D.best && D.fluege > 0, erledigt: [], baum: pflanze(D, s) };
  D.fluege++; D.best = Math.max(D.best, m);
  D.top.push({ m: m }); D.top.sort(function (a, b) { return b.m - a.m; }); D.top = D.top.slice(0, 5);
  D.auftraege = D.auftraege.map(function (a) {
    if (stand(a, s) < a.ziel) return a;
    D.erledigt++; aus.erledigt.push(a);
    var n = neuerAuftrag(D.naechster++); return n;
  });
  D.lauf = null;
  return aus;
}
function reviere(D) { // Startpunkte: je Revier, in dem schon ein Baum steht
  var r = [0];
  D.baeume.forEach(function (b) { var m = Math.floor(b.x / M / REVIER) * REVIER; if (m > 0 && r.indexOf(m) < 0) r.push(m); });
  return r.sort(function (a, b) { return a - b; });
}

function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
function knopf(cls, text, tun) { var b = el('button', cls, text); b.type = 'button'; b.addEventListener('click', tun); return b; }
function zahl(n) { try { return Math.round(n).toLocaleString(window.gsLocale ? window.gsLocale() : 'de-CH'); } catch (_) { return String(Math.round(n)); } }
function satz(vorlage, a, b) { return String(vorlage || '').replace('{1}', a).replace('{2}', b); }

var CSS = '.sf-lobby{color:#eef6ee;background:#0d2230;padding:0 0 30px;min-height:100%;text-align:center}'
  + '.sf-wald{overflow-x:auto;overflow-y:hidden;scrollbar-width:none;background:#3f8fd0}.sf-wald::-webkit-scrollbar{display:none}.sf-wald canvas{display:block}'
  + '.sf-inhalt{padding:14px 16px 0;max-width:420px;margin:0 auto}'
  + '.sf-best{font-family:"Playfair Display",serif;font-weight:900;font-size:46px;line-height:1.05;color:#ffe08a;font-variant-numeric:tabular-nums}'
  + '.sf-klein{font-size:13px;color:#b9d2dc;line-height:1.45;margin:4px 0 0}'
  + '.sf-los{display:block;width:100%;margin:14px auto 0;min-height:52px;border:0;border-radius:16px;background:#ffe08a;color:#23170a;font:800 17px "DM Sans",sans-serif;cursor:pointer}'
  + '.sf-neben{display:block;width:100%;margin:10px auto 0;min-height:46px;border:1.5px solid rgba(238,246,238,.35);border-radius:14px;background:transparent;color:#eef6ee;font:700 14px "DM Sans",sans-serif;cursor:pointer}'
  + '.sf-reihe{display:flex;gap:8px;flex-wrap:wrap;justify-content:center;margin-top:10px}.sf-reihe>button{margin:0;flex:1 1 90px;width:auto}'
  + '.sf-lobby h3{font-family:"Playfair Display",serif;font-size:19px;margin:24px 0 8px!important;color:#eef6ee}'
  + '.sf-auftrag{display:flex;gap:10px;align-items:center;text-align:left;background:rgba(238,246,238,.08);border-radius:14px;padding:10px 12px;margin-top:8px;font-size:14px;line-height:1.35}'
  + '.sf-auftrag b{margin-left:auto;font-variant-numeric:tabular-nums;color:#ffe08a;white-space:nowrap}'
  + '.sf-samen button{background:rgba(238,246,238,.08);border:2px solid transparent;border-radius:14px;color:#eef6ee;padding:8px 4px 10px;font:700 12px "DM Sans",sans-serif;cursor:pointer}'
  + '.sf-samen button[aria-pressed="true"]{border-color:#ffe08a}.sf-samen button:disabled{opacity:.55;cursor:default}.sf-samen canvas{width:52px;height:52px;display:block;margin:0 auto}'
  + '.sf-samen span{display:block;font-weight:500;color:#b9d2dc}'
  + '.sf-spiel{position:fixed;inset:0;background:#0d2230;touch-action:none;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none}'
  + '.sf-spiel>canvas{position:absolute;inset:0;width:100%;height:100%;touch-action:none;outline:none}'
  + '.sf-hud{position:absolute;left:0;right:0;top:0;padding:calc(10px + env(safe-area-inset-top,0px)) 12px 0;display:flex;gap:8px;align-items:flex-start;pointer-events:none;color:#fff;text-shadow:0 1px 6px rgba(0,0,0,.75)}'
  + '.sf-hud>div{flex:1}.sf-weite{font-family:"Playfair Display",serif;font-weight:900;font-size:38px;line-height:1;font-variant-numeric:tabular-nums}'
  + '.sf-hud button{pointer-events:auto;width:44px;height:44px;border-radius:50%;border:0;background:rgba(6,20,28,.55);color:#fff;font-size:17px;cursor:pointer;flex-shrink:0}'
  + '.sf-tipp{position:absolute;left:16px;right:16px;bottom:calc(26px + env(safe-area-inset-bottom,0px));text-align:center;pointer-events:none}'
  + '.sf-tipp span{display:inline-block;background:rgba(6,20,28,.68);color:#fff;border-radius:14px;padding:10px 14px;font:700 14px "DM Sans",sans-serif;line-height:1.4}.sf-tipp span:empty{display:none}'
  + '.sf-tafel{position:absolute;inset:0;display:flex;align-items:flex-end;justify-content:center;padding:16px 16px calc(16px + env(safe-area-inset-bottom,0px));overflow:auto}'
  + '.sf-tafel>div{width:100%;max-width:380px;background:rgba(10,32,42,.94);color:#eef6ee;border:1px solid rgba(255,224,138,.3);border-radius:22px;padding:18px 16px 16px;text-align:center}'
  + '.sf-tafel h3{font-family:"Playfair Display",serif;font-size:21px;margin:0 0 4px!important;color:#eef6ee}'
  + '.sf-tafel ul{list-style:none;padding:0;margin:10px 0 0;text-align:left;font-size:14px;line-height:1.5}.sf-tafel li{margin:8px 0;display:flex;gap:10px}'
  + '.sf-spiel button:focus-visible,.sf-lobby button:focus-visible{outline:3px solid #fff;outline-offset:2px}';
function cssRein() { if (document.getElementById('sf-css')) return; var s = el('style'); s.id = 'sf-css'; s.textContent = CSS; document.head.appendChild(s); }

function auftragText(T, a) { return satz(T['auftrag_' + a.t], zahl(a.ziel)); }

var PRO_M = 1.15; /* Panorama-px je Meter */
/* Der eigene Wald als Panorama — die Bestenliste, die man ansehen kann */
function panorama(D, breite) {
  var proM = PRO_M, weitest = 0; D.baeume.forEach(function (b) { weitest = Math.max(weitest, b.x / M); });
  var w = Math.min(3600, Math.max(breite, Math.max(D.best, weitest) * proM + breite * .5)), h = 230, dpr = Math.min(2, window.devicePixelRatio || 1);
  var c = leinwand(w * dpr, h * dpr); c.style.width = w + 'px'; c.style.height = h + 'px';
  var g = c.getContext('2d'); g.scale(dpr, dpr);
  var ko = proM / M; /* Welt-px -> Panorama-px */
  /* EIN durchgehender Himmel: die Zonenfarben laufen waagrecht ineinander */
  var stufen = [0, 150, 400, 800, 1400].map(function (m) { return (m * proM + (m ? 120 : 0)) / w; });
  [0, 1].forEach(function (teil) {
    var q = g.createLinearGradient(0, 0, w, 0);
    stufen.forEach(function (t, z) { if (t <= 1) q.addColorStop(t, HIMMEL[z][teil]); });
    if (!teil) { g.fillStyle = q; g.fillRect(0, 0, w, h); }
    else { var u = leinwand(c.width, c.height), ug = u.getContext('2d'); ug.scale(dpr, dpr); ug.fillStyle = q; ug.fillRect(0, 0, w, h); ug.globalCompositeOperation = 'destination-in'; var v = ug.createLinearGradient(0, 0, 0, h); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(.85, '#000'); ug.fillStyle = v; ug.fillRect(0, 0, w, h); g.drawImage(u, 0, 0, w, h); }
  });
  [[.62, 62, 'rgba(70,110,150,.35)', 90], [.76, 46, 'rgba(30,85,80,.45)', 57]].forEach(function (L, li) {
    g.fillStyle = L[2]; g.beginPath(); g.moveTo(0, h);
    for (var x = 0; x <= w + 6; x += 6) { var t = x / L[3], a = Math.floor(t), f = t - a; f = f * f * (3 - 2 * f); g.lineTo(x, h * L[0] - (mix(D.welt, a, 71 + li) * (1 - f) + mix(D.welt, a + 1, 71 + li) * f) * L[1]); }
    g.lineTo(w, h); g.fill();
  });
  function grund(px) { return h - 24 - boden(D.welt, (px - 26) / ko) * .35; }
  g.fillStyle = HIMMEL[0][4]; g.beginPath(); g.moveTo(0, h); for (var i = 0; i <= w; i += 4) g.lineTo(i, grund(i)); g.lineTo(w, h); g.fill();
  g.fillStyle = 'rgba(20,70,40,.55)'; g.fillRect(0, h - 16, w, 16);
  g.strokeStyle = '#57b8ea'; g.lineWidth = 4; for (var p = 0; p < w; p += 4) if (wasser(D.welt, (p - 26) / ko)) { g.beginPath(); g.moveTo(p, grund(p) + 1); g.lineTo(p + 4, grund(p + 4) + 1); g.stroke(); }
  setzeBaum(g, { a: 0, g: 5, v: 7 }, 26, grund(26) + 2, .62, 0);
  D.baeume.slice().sort(function (a, b) { return a.g - b.g; }).forEach(function (b) { var px = b.x * ko + 26; setzeBaum(g, b, px, grund(px) + 2, .56, 0); });
  g.fillStyle = '#fff'; g.font = '700 11px "DM Sans",sans-serif'; g.textAlign = 'center';
  for (var m = 100; m * proM + 26 < w; m += 100) g.fillText(m + ' m', m * proM + 26, h - 4);
  if (D.best) { var bx = D.best * proM + 26; g.strokeStyle = '#ffe08a'; g.lineWidth = 2; g.beginPath(); g.moveTo(bx, h - 24); g.lineTo(bx, 34); g.stroke(); g.fillStyle = '#ffe08a'; g.beginPath(); g.moveTo(bx, 34); g.lineTo(bx - 20, 42); g.lineTo(bx, 50); g.fill(); }
  return c;
}

var lobbyOrt = null, lobbyStart = 0;
function zeigeLobby(ort) {
  cssRein(); lobbyOrt = ort || lobbyOrt; if (!lobbyOrt) return;
  var T = host.texte(), konto = host.konto(), D = lies(konto), w = el('div', 'sf-lobby');
  if (!alles().konten[konto]) schreib(konto, D); /* die Welt steht ab jetzt fest */
  var wald = el('div', 'sf-wald'); w.appendChild(wald);
  var inn = el('div', 'sf-inhalt'); w.appendChild(inn);
  if (D.fluege) { inn.appendChild(el('div', 'sf-best', zahl(D.best) + ' m')); inn.appendChild(el('p', 'sf-klein', satz(T.bestzeile, D.baeume.length, D.fluege))); }
  else inn.appendChild(el('p', 'sf-klein', T.leererWald));
  var R = reviere(D); if (R.indexOf(lobbyStart) < 0) lobbyStart = 0;
  if (D.lauf) {
    inn.appendChild(knopf('sf-los', satz(T.weiterFliegen, zahl(Math.floor(D.lauf.x / M))), function () { fliege({ weiter: true }); }));
    inn.appendChild(knopf('sf-neben', T.neuerSamen, function () { fliege({ start: lobbyStart }); }));
  } else inn.appendChild(knopf('sf-los', T.los, function () { fliege({ start: lobbyStart }); }));
  if (R.length > 1) {
    var sw = el('p', 'sf-klein', T.startWahl); sw.style.marginTop = '14px'; inn.appendChild(sw);
    var rr = el('div', 'sf-reihe');
    [0].concat(R.slice(1).slice(-3)).forEach(function (m) { var b = knopf('sf-neben', zahl(m) + ' m', function () { lobbyStart = m; zeigeLobby(); }); b.setAttribute('aria-pressed', String(m === lobbyStart)); if (m === lobbyStart) b.style.borderColor = '#ffe08a'; rr.appendChild(b); });
    inn.appendChild(rr);
  }
  inn.appendChild(el('h3', '', T.auftraege));
  D.auftraege.forEach(function (a) { var z = el('div', 'sf-auftrag'); z.appendChild(el('span', '', auftragText(T, a))); inn.appendChild(z); });
  inn.appendChild(el('h3', '', T.samenTitel));
  var sr = el('div', 'sf-reihe sf-samen');
  SAMEN.forEach(function (S, i) {
    var frei = D.erledigt >= S.frei, b = knopf('', null, function () { var d = lies(konto); d.samen = i; schreib(konto, d); zeigeLobby(); });
    var c = leinwand(104, 104), g = c.getContext('2d'); g.translate(52, 56); g.scale(2, 2); malSamen(g, i, true, .1);
    b.appendChild(c); b.appendChild(document.createTextNode(T.samen[i])); b.appendChild(el('span', '', frei ? T.samenArt[i] : satz(T.samenAb, S.frei - D.erledigt)));
    b.disabled = !frei; b.setAttribute('aria-pressed', String(D.samen === i)); sr.appendChild(b);
  });
  inn.appendChild(sr);
  lobbyOrt.textContent = ''; lobbyOrt.appendChild(w);
  var bild = panorama(D, Math.max(280, wald.clientWidth || 375)); bild.setAttribute('role', 'img'); bild.setAttribute('aria-label', satz(T.waldName, D.baeume.length, zahl(D.best))); wald.appendChild(bild);
}

var lauf = null; // der offene Flug
function fliege(opt) {
  cssRein();
  if (lauf) return;
  var T = host.texte(), konto = host.konto(), D = lies(konto);
  var s, wartet = true;
  if (opt.weiter && D.lauf) { s = D.lauf; s.baeume = D.baeume; s.ev = []; if (!s.weg) s.weg = {}; }
  else {
    if (D.lauf) { D.lauf.baeume = D.baeume; if (D.lauf.x / M - D.lauf.start > 20) { D.lauf.weg = D.lauf.weg || {}; abschliessen(D, D.lauf); } D.lauf = null; }
    s = neu(D.welt, D.samen, opt.start || 0, D.baeume);
  }
  var ov = el('div', 'sf-spiel'); ov.id = 'sf-spiel'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-label', T.name);
  var cv = el('canvas'); cv.tabIndex = 0; cv.setAttribute('aria-label', T.tastatur); ov.appendChild(cv);
  var hud = el('div', 'sf-hud'), links = el('div'), wEl = el('div', 'sf-weite'), uEl = el('div', 'sf-klein'); uEl.style.color = '#fff'; links.appendChild(wEl); links.appendChild(uEl);
  var tonBtn = knopf('', D.ton ? '🔊' : '🔇', function () { D.ton = !D.ton; tonBtn.textContent = D.ton ? '🔊' : '🔇'; tonBtn.setAttribute('aria-pressed', String(!D.ton)); if (!D.ton) windAus(); sichern(); }); tonBtn.setAttribute('aria-label', T.ton);
  var pBtn = knopf('', '❚❚', function () { pause(); }); pBtn.setAttribute('aria-label', T.pause);
  hud.appendChild(links); hud.appendChild(tonBtn); hud.appendChild(pBtn); ov.appendChild(hud);
  var tipp = el('div', 'sf-tipp'), tippText = el('span'); tipp.appendChild(tippText); tipp.setAttribute('aria-live', 'polite'); ov.appendChild(tipp);
  document.body.appendChild(ov);

  var ruhig = false; try { ruhig = matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (_) {}
  var g = cv.getContext('2d'), skala = 1, BW = 390, BH = 760;
  function masse() {
    var r = ov.getBoundingClientRect(), dpr = Math.min(2, window.devicePixelRatio || 1);
    cv.width = Math.round(r.width * dpr); cv.height = Math.round(r.height * dpr);
    skala = Math.min(cv.width / 360, cv.height / 600); BW = cv.width / skala; BH = cv.height / skala;
  }
  masse();
  var halten = false, zeiger = {}, pausiert = false, fertig = false, raf = 0, zuletzt = 0, rest = 0, seit = 0, T0 = 0;
  var camX = s.x, camY = 0, zoom = 1, spur = [], teile = [], schrift = [], wackel = {}, wuchs = null, tafelEl = null, tippZeit = 0, tippStufe = D.gesehen ? 9 : 0;

  function sichern() {
    if (!fertig && !wartet) { var k = {}; for (var n in s) if (n !== 'baeume' && n !== 'ev') k[n] = s[n]; k.ev = []; D.lauf = k; }
    return schreib(konto, D);
  }
  function sagTipp(t, dauer) { tippText.textContent = t || ''; tippZeit = dauer || 0; }
  function tafelWeg() { if (tafelEl) { tafelEl.remove(); tafelEl = null; } }
  function tafel(bau) { tafelWeg(); tafelEl = el('div', 'sf-tafel'); var k = el('div'); bau(k); tafelEl.appendChild(k); ov.appendChild(tafelEl); var b = k.querySelector('button'); if (b) b.focus({ preventScroll: true }); }
  function pause() {
    if (fertig || pausiert) return;
    pausiert = true; halten = false; zeiger = {}; sichern(); windTon(0);
    tafel(function (k) {
      k.appendChild(el('h3', '', T.pause)); k.appendChild(el('p', 'sf-klein', T.gespeichert));
      k.appendChild(knopf('sf-los', T.weiter, weiter)); k.appendChild(knopf('sf-neben', T.zumWald, schliessen));
    });
  }
  function weiter() { pausiert = false; tafelWeg(); zuletzt = 0; wartet = true; sagTipp(T.halteZumStart); cv.focus({ preventScroll: true }); }
  function anleitung() {
    pausiert = true;
    tafel(function (k) {
      k.appendChild(el('h3', '', T.anleitungTitel));
      var u = el('ul'); [['👇', T.regel1], ['🌪️', T.regel2], ['🌳', T.regel3], ['💧', T.regel4]].forEach(function (r) { var li = el('li'); var e = el('span', '', r[0]); e.setAttribute('aria-hidden', 'true'); li.appendChild(e); li.appendChild(el('span', '', r[1])); u.appendChild(li); }); k.appendChild(u);
      k.appendChild(knopf('sf-los', T.verstanden, function () { D.gesehen = true; schreib(konto, D); weiter(); }));
    });
  }
  function ergebnis(e) {
    var baumName = e.baum ? T.baum[e.baum.baum.a] : '';
    tafel(function (k) {
      k.appendChild(el('h3', '', e.rekord ? T.rekord : s.nass ? T.versunken : e.baum.neu ? satz(T.gewachsen, baumName) : satz(T.groesser, baumName)));
      k.appendChild(el('div', 'sf-best', zahl(e.m) + ' m'));
      k.appendChild(el('p', 'sf-klein', satz(T.bilanz, s.tropfen, s.kronen) + (e.rekord ? '' : ' ' + satz(T.bisRekord, zahl(Math.max(0, D.best - e.m))))));
      e.erledigt.forEach(function (a) { var z = el('div', 'sf-auftrag'); z.appendChild(el('span', '', '✓ ' + auftragText(T, a))); k.appendChild(z); });
      D.auftraege.forEach(function (a) { if (e.erledigt.length) return; var z = el('div', 'sf-auftrag'); z.appendChild(el('span', '', auftragText(T, a))); z.appendChild(el('b', '', zahl(Math.min(a.ziel, stand(a, s))) + ' / ' + zahl(a.ziel))); k.appendChild(z); });
      k.appendChild(knopf('sf-los', T.neuerSamen, function () { var start = s.start; schliessen(); fliege({ start: start }); }));
      k.appendChild(knopf('sf-neben', T.zumWald, schliessen));
    });
  }
  function ende() {
    fertig = true; windTon(0); sagTipp('');
    var e = abschliessen(D, s); s.baeume = D.baeume; schreib(konto, D);
    if (e.baum) { wuchs = { b: e.baum.baum, w: 0 }; if (D.ton) [0, 2, 4, 7].forEach(function (n, i) { ton(note(n) / 2, 1.3, 'sine', .09, i * .16); }); setTimeout(function () { if (ov.isConnected) ergebnis(e); }, ruhig ? 250 : 1700); }
    else setTimeout(function () { if (ov.isConnected) ergebnis(e); }, ruhig ? 250 : 800);
  }
  function funke(x, y, farbe, n, wucht, schwer) {
    if (ruhig) n = Math.ceil(n / 4);
    for (var i = 0; i < n; i++) { var a = Math.random() * 6.28, v = (.3 + Math.random()) * wucht; teile.push({ x: x, y: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, l: 1, f: farbe, g: 1.5 + Math.random() * 3, s: schwer == null ? 220 : schwer }); }
    if (teile.length > 300) teile.splice(0, teile.length - 300);
  }
  function text(t, gr, farbe) { var oben = schrift.reduce(function (m, c) { return c.l > .55 ? Math.max(m, c.y + 32) : m; }, s.y + 38); schrift.push({ x: s.x, y: oben, t: t, gr: gr, f: farbe, l: 1 }); if (schrift.length > 4) schrift.shift(); }
  function verarbeite(e) {
    var tn = D.ton;
    if (e.t === 'tropfen') { if (tn) ton(note(e.kette - 1), .35, 'sine', .14); funke(e.x, e.y, '#bfeaff', 8, 80, 60); if (e.kette >= 5) text('×' + e.kette, 22, '#bfeaff'); }
    else if (e.t === 'schwung') { if (tn) ton(200, .3, 'triangle', .1, 0, 200 + e.w * 2); funke(s.x, s.y, '#fff', Math.min(22, e.w / 14), 90, 0); if (e.w > 250) text(T.schwung, 20, '#fff'); }
    else if (e.t === 'krone') { if (tn) { ton(160, .35, 'triangle', .2, 0, 520); } funke(e.x, e.y, (LAUB[e.baum.a] || LAUB[0])[2], 30, 170); wackel[e.baum.x] = 1; text(T.kronensprung, 22, '#d9ff9a'); vib(35); }
    else if (e.t === 'thermik') { if (tn) ton(280, .7, 'sine', .07, 0, 620); text(T.aufwind, 17, '#fff3c4'); }
    else if (e.t === 'vogel') { if (tn) { ton(1400, .12, 'square', .05); ton(1900, .14, 'square', .05, .1); } text(T.vogel, 20, '#ffd29a'); vib(25); }
    else if (e.t === 'platsch') { if (tn) ton(300, .5, 'triangle', .14, 0, 60); funke(s.x, s.y + 4, '#9fdcff', 46, 190, 420); vib(60); ende(); }
    else if (e.t === 'landung') { if (tn) ton(140, .25, 'sine', .14, 0, 80); funke(s.x, s.y + 4, '#c9f07a', 24, 110); ende(); }
  }
  function vib(n) { try { if (navigator.vibrate) navigator.vibrate(n); } catch (_) {} }

  function takt(dt) {
    T0 += dt;
    if (!pausiert && !fertig && !wartet) {
      rest += dt; while (rest >= DT && !s.vorbei) { schritt(s, halten); rest -= DT; }
      seit += dt; if (seit > 1) { seit = 0; sichern(); }
      if (tippStufe === 0 && s.t > .7) { sagTipp(T.tippLos, 3); tippStufe = 1; }
      else if (tippStufe === 1 && s.t > 4.5) { sagTipp(T.tippOeffnen, 3.5); tippStufe = 2; }
      if (tippZeit > 0) { tippZeit -= dt; if (tippZeit <= 0) sagTipp(''); }
      if (D.ton) windTon(Math.min(1, Math.hypot(s.vx, s.vy) / 430));
    }
    while (s.ev.length) verarbeite(s.ev.shift());
    zeichne(pausiert ? 0 : dt); zeigeHud();
  }
  var hudAlt = '';
  function zeigeHud() {
    var m = weite(s), alt = Math.max(0, Math.round((s.y - boden(s.seed, s.x)) / M)), t = m + '|' + alt + '|' + s.tropfen;
    if (t === hudAlt) return; hudAlt = t;
    wEl.textContent = zahl(m) + ' m';
    uEl.textContent = '↕ ' + alt + ' m · 💧 ' + s.tropfen + (D.best ? ' · ★ ' + zahl(D.best) + ' m' : '');
  }

  function zeichne(dt) {
    var hoehe = s.y - boden(s.seed, s.x);
    var zZiel = fertig ? 1.25 : Math.max(.56, Math.min(1, 1 - Math.max(0, hoehe - 200) / 900 - Math.max(0, s.vx - 200) / 1100));
    zoom += (zZiel - zoom) * Math.min(1, dt * 2.5);
    var vorne = fertig ? .5 : .3;
    var xZiel = s.x, yZiel = Math.max(0, (fertig ? boden(s.seed, s.x) - 40 : s.y - BH * .42 / zoom));
    camX += (xZiel - camX) * Math.min(1, dt * (fertig ? 4 : 14)); camY += (yZiel - camY) * Math.min(1, dt * 5);
    var F = farben(s.x);
    g.setTransform(skala, 0, 0, skala, 0, 0);
    kulisse(g, s.seed, camX, camY * .6, BW, BH, T0, F);
    var grundSchirm = BH * (fertig ? .52 : .86);
    function SX(x) { return BW * vorne + (x - camX) * zoom; }
    function SY(y) { return grundSchirm - (y - camY) * zoom; }
    var links = camX - BW * vorne / zoom - 160, rechts = camX + BW * (1 - vorne) / zoom + 160;
    /* Aufwinde */
    for (var i = Math.floor(links / 560) - 1; i <= Math.floor(rechts / 560); i++) {
      var th = thermik(s.seed, i); if (!th) continue;
      var tx = SX(th.x), tb = th.b * zoom, oben = SY(th.h), unten = SY(boden(s.seed, th.x + th.b / 2));
      var gr = g.createLinearGradient(0, oben, 0, unten); gr.addColorStop(0, 'rgba(255,244,190,0)'); gr.addColorStop(1, 'rgba(255,244,190,.34)'); g.fillStyle = gr; g.fillRect(tx, oben, tb, unten - oben);
      g.strokeStyle = 'rgba(255,255,255,.7)'; g.lineWidth = 1.6; g.lineCap = 'round';
      for (var p = 0; p < 9; p++) { var py = unten - ((T0 * (70 + p * 9) + p * 97) % Math.max(1, unten - oben)), px = tx + tb * (.12 + mix(i, p, 7) * .76) + Math.sin(T0 * 2 + p) * 5; g.beginPath(); g.moveTo(px, py); g.lineTo(px + Math.sin(py * .05) * 3, py - 11); g.stroke(); }
    }
    /* Boden */
    g.beginPath(); g.moveTo(-10, BH + 10);
    for (var sx = -10; sx <= BW + 10; sx += 6) g.lineTo(sx, SY(boden(s.seed, camX + (sx - BW * vorne) / zoom)));
    g.lineTo(BW + 10, BH + 10); g.closePath();
    var bg = g.createLinearGradient(0, SY(120), 0, SY(0) + 130); bg.addColorStop(0, F[4]); bg.addColorStop(1, F[5]); g.fillStyle = bg; g.fill();
    g.strokeStyle = 'rgba(255,255,220,.45)'; g.lineWidth = 2; g.stroke();
    /* Wasser */
    for (var w = Math.floor(links / 620) - 1; w <= Math.floor(rechts / 620); w++) {
      var wa = wasserIm(s.seed, w); if (!wa) continue;
      var a = SX(wa[0]), b = SX(wa[1]), y0 = SY(0);
      var wg = g.createLinearGradient(0, y0, 0, y0 + 90); wg.addColorStop(0, 'rgba(150,220,255,.95)'); wg.addColorStop(1, 'rgba(20,70,130,.95)'); g.fillStyle = wg;
      g.beginPath(); g.moveTo(a - 14, y0 - 3); for (var wx = a; wx <= b; wx += 8) g.lineTo(wx, y0 - 2 + Math.sin(wx * .09 + T0 * 3) * 2); g.lineTo(b + 14, y0 - 3); g.lineTo(b - 8, y0 + 90); g.lineTo(a + 8, y0 + 90); g.fill();
      g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 1.4; for (var l = 0; l < 7; l++) { var lx = a + ((mix(w, l, 3) * (b - a) + T0 * 14) % Math.max(1, b - a)), ly = y0 + 8 + l * 7; g.beginPath(); g.moveTo(lx, ly); g.lineTo(lx + 12, ly); g.stroke(); }
    }
    /* Gras und Blumen */
    for (var gi = Math.floor(links / 17); gi * 17 < rechts; gi++) {
      var gx = gi * 17 + mix(s.seed, gi, 61) * 12; if (wasser(s.seed, gx)) continue;
      var x1 = SX(gx), y1 = SY(boden(s.seed, gx)), wind = Math.sin(T0 * 2 + gx * .03) * 3 + 2, hh = (6 + mix(s.seed, gi, 62) * 9) * zoom;
      g.strokeStyle = F[4]; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x1 - 3, y1 + 2); g.quadraticCurveTo(x1 - 3, y1 - hh * .6, x1 - 4 + wind, y1 - hh); g.moveTo(x1, y1 + 2); g.quadraticCurveTo(x1 + 1, y1 - hh * .5, x1 + 3 + wind, y1 - hh * .8); g.stroke();
      if (mix(s.seed, gi, 63) < .2 && zone(gx) < 4) { g.fillStyle = ['#fff', '#ffd94a', '#ff8fb1', '#b79cff'][Math.floor(mix(s.seed, gi, 64) * 4)]; g.beginPath(); g.arc(x1 + wind, y1 - hh - 2, 2.6 * zoom, 0, 7); g.fill(); }
    }
    /* Mutterbaum und eigener Wald */
    if (links < 200) setzeBaum(g, { a: 0, g: 5, v: 7 }, SX(0), SY(boden(s.seed, 0)) + 3, zoom * 1.25, Math.sin(T0) * .012);
    D.baeume.forEach(function (bb) {
      if (bb.x < links || bb.x > rechts) return;
      var m = baumMasse(s.seed, bb), bx = SX(bb.x), by = SY(m.grund) + 3, stoss = wackel[bb.x] || 0;
      var schw = Math.sin(T0 * 1.3 + bb.x) * .018 + Math.sin(T0 * 26) * stoss * .09;
      if (wuchs && wuchs.b === bb) { g.save(); g.translate(bx, by); g.scale(zoom, zoom); male(g, bb, wuchs.w, Math.sin(T0 * 2) * .5); g.restore(); }
      else setzeBaum(g, bb, bx, by, zoom, schw);
      if (stoss) wackel[bb.x] = Math.max(0, stoss - dt * 2);
      if (bb.g >= 4 && !s.weg['v' + bb.x]) malVogel(g, SX(bb.x) + Math.sin(T0 * 1.7 + bb.x) * 22 * zoom, SY(m.cy + m.r + 46) + Math.cos(T0 * 2.3) * 5, T0, zoom);
    });
    if (wuchs && wuchs.w < 1) { wuchs.w = Math.min(1, wuchs.w + dt / (ruhig ? .2 : 1.6)); if (Math.random() < .5) { var wm = baumMasse(s.seed, wuchs.b); funke(wuchs.b.x + (Math.random() - .5) * wm.r * 2, wm.grund + wm.hoehe * wuchs.w, '#fff3a8', 1, 30, -30); } }
    /* Bestweite */
    if (D.best) { var fx = D.best * M; if (fx > links && fx < rechts) { var f0 = SY(boden(s.seed, fx)), f1 = f0 - 120 * zoom; g.strokeStyle = '#ffe08a'; g.lineWidth = 2; g.beginPath(); g.moveTo(SX(fx), f0); g.lineTo(SX(fx), f1); g.stroke(); g.fillStyle = '#ffe08a'; g.beginPath(); g.moveTo(SX(fx), f1); g.lineTo(SX(fx) + 26, f1 + 8 + Math.sin(T0 * 6) * 2); g.lineTo(SX(fx), f1 + 17); g.fill(); } }
    /* Tropfen */
    for (var ti = Math.floor(links / 430) - 1; ti <= Math.floor(rechts / 430); ti++) tropfen(s.seed, ti).forEach(function (d) {
      if (s.weg['d' + d.k]) return;
      var dx = SX(d.x), dy = SY(d.y + Math.sin(T0 * 3 + d.k) * 3), r = 7 * zoom;
      var gl = g.createRadialGradient(dx, dy, 0, dx, dy, r * 2.6); gl.addColorStop(0, 'rgba(200,240,255,.7)'); gl.addColorStop(1, 'rgba(200,240,255,0)'); g.fillStyle = gl; g.fillRect(dx - r * 3, dy - r * 3, r * 6, r * 6);
      g.fillStyle = '#7fd2ff'; g.beginPath(); g.moveTo(dx, dy - r * 1.4); g.bezierCurveTo(dx + r * 1.2, dy, dx + r, dy + r, dx, dy + r); g.bezierCurveTo(dx - r, dy + r, dx - r * 1.2, dy, dx, dy - r * 1.4); g.fill();
      g.fillStyle = '#fff'; g.beginPath(); g.arc(dx - r * .3, dy + r * .1, r * .25, 0, 7); g.fill();
    });
    /* Spur und Same */
    if (!s.vorbei) {
      if (dt > 0 && !wartet) { spur.push({ x: s.x, y: s.y }); if (spur.length > 40) spur.shift(); }
      for (var q = 1; q < spur.length; q++) { g.strokeStyle = 'rgba(255,255,255,' + (q / spur.length * .6) + ')'; g.lineWidth = q / spur.length * (s.vx > 220 ? 6 : 3); g.lineCap = 'round'; g.beginPath(); g.moveTo(SX(spur[q - 1].x), SY(spur[q - 1].y)); g.lineTo(SX(spur[q].x), SY(spur[q].y)); g.stroke(); }
      if (s.vogel > 0) malVogel(g, SX(s.x), SY(s.y) - 20, T0, 1.4 * zoom);
      var px2 = SX(s.x), py2 = SY(s.y);
      var halo = g.createRadialGradient(px2, py2, 2, px2, py2, 34); halo.addColorStop(0, 'rgba(255,250,215,.5)'); halo.addColorStop(1, 'rgba(255,250,215,0)'); g.fillStyle = halo; g.fillRect(px2 - 34, py2 - 34, 68, 68);
      g.save(); g.translate(px2, py2); g.rotate(Math.max(-.7, Math.min(.9, wartet ? 0 : (s.offen ? (s.vx - WIND) / 500 : .5 - s.vy / 600)))); g.scale(Math.max(.85, zoom), Math.max(.85, zoom)); malSamen(g, s.art, wartet || s.offen, T0); g.restore();
    }
    for (var t = teile.length - 1; t >= 0; t--) {
      var tl = teile[t]; tl.l -= dt * 1.2; if (tl.l <= 0) { teile.splice(t, 1); continue; }
      tl.x += tl.vx * dt; tl.y += tl.vy * dt; tl.vy -= tl.s * dt;
      g.globalAlpha = tl.l; g.fillStyle = tl.f; g.beginPath(); g.arc(SX(tl.x), SY(tl.y), tl.g * zoom, 0, 7); g.fill(); g.globalAlpha = 1;
    }
    g.textAlign = 'center';
    for (var u = schrift.length - 1; u >= 0; u--) {
      var c = schrift[u]; c.l -= dt; if (c.l <= 0) { schrift.splice(u, 1); continue; }
      c.x += s.vx * dt * (fertig ? 0 : .8); c.y += 30 * dt;
      g.globalAlpha = Math.min(1, c.l * 2.5); g.font = '900 ' + c.gr + 'px "Playfair Display",serif'; g.lineWidth = 4; g.strokeStyle = 'rgba(8,30,40,.7)';
      var cx2 = Math.max(80, Math.min(BW - 80, SX(c.x))), cy2 = Math.max(110, SY(c.y)); g.strokeText(c.t, cx2, cy2); g.fillStyle = c.f; g.fillText(c.t, cx2, cy2); g.globalAlpha = 1;
    }
    /* Tempo-Streifen und Gluehwuermchen */
    if (!ruhig && s.vx > 230 && !fertig) { g.strokeStyle = 'rgba(255,255,255,' + Math.min(.45, (s.vx - 230) / 350) + ')'; g.lineWidth = 1.4; for (var v = 0; v < 9; v++) { var vy = mix(v, 1, 9) * BH, vx = BW - ((T0 * (600 + v * 40) + v * 137) % (BW + 120)); g.beginPath(); g.moveTo(vx, vy); g.lineTo(vx + 46, vy); g.stroke(); } }
    if (zone(s.x) >= 3) for (var gw = 0; gw < 18; gw++) { g.fillStyle = 'rgba(230,255,150,' + (.3 + .5 * Math.abs(Math.sin(T0 * 2 + gw))) + ')'; g.beginPath(); g.arc(((mix(gw, 2, 8) * BW - camX * .5) % BW + BW) % BW, BH * (.55 + mix(gw, 3, 8) * .4) + Math.sin(T0 + gw) * 14, 1.8, 0, 7); g.fill(); }
  }

  function los() { if (wartet && !pausiert && !fertig) { wartet = false; sagTipp(''); spur = []; } }
  function drueck(k) { if (pausiert || fertig) return; if (D.ton) klangAn(); zeiger[k] = 1; halten = true; los(); }
  function lass(k) { delete zeiger[k]; halten = Object.keys(zeiger).length > 0; }
  cv.addEventListener('pointerdown', function (ev) { ev.preventDefault(); try { cv.setPointerCapture(ev.pointerId); } catch (_) {} drueck('p' + ev.pointerId); });
  cv.addEventListener('pointerup', function (ev) { lass('p' + ev.pointerId); });
  cv.addEventListener('pointercancel', function (ev) { lass('p' + ev.pointerId); });
  cv.addEventListener('contextmenu', function (ev) { ev.preventDefault(); });
  cv.addEventListener('keydown', function (ev) { if (ev.key === ' ' || ev.key === 'Enter') { ev.preventDefault(); if (!ev.repeat) drueck('taste'); } else if (ev.key === 'p') pause(); });
  cv.addEventListener('keyup', function (ev) { if (ev.key === ' ' || ev.key === 'Enter') lass('taste'); });

  function frame(t) {
    if (!ov.isConnected) return aufraeumen();
    raf = requestAnimationFrame(frame);
    var dt = zuletzt ? Math.min(.05, (t - zuletzt) / 1000) : DT; zuletzt = t; takt(dt);
  }
  function versteckt() { if (document.hidden) pause(); }
  function aufraeumen() {
    if (!lauf || lauf.ov !== ov) return;
    cancelAnimationFrame(raf); lauf = null; windAus();
    document.removeEventListener('visibilitychange', versteckt); window.removeEventListener('resize', masse); window.removeEventListener('pagehide', sichern);
    if (lobbyOrt) zeigeLobby();
  }
  function beimSchliessen() { sichern(); aufraeumen(); }
  function schliessen() { if (window.gsDismissOverlay) window.gsDismissOverlay(ov); else { ov.remove(); beimSchliessen(); } }
  document.addEventListener('visibilitychange', versteckt); window.addEventListener('resize', masse); window.addEventListener('pagehide', sichern);
  lauf = { ov: ov, takt: takt, stand: function () { return s; }, pause: pause, weiter: weiter, schliessen: schliessen, halte: function (an) { if (an) drueck('probe'); else lass('probe'); } };
  if (window.gsRegisterOverlay) window.gsRegisterOverlay(ov, beimSchliessen);
  if (!D.gesehen) anleitung(); else sagTipp(T.halteZumStart);
  takt(0); raf = requestAnimationFrame(frame); cv.focus({ preventScroll: true });
}

window.GSSamen = {
  oeffne: function (ort, h) { if (h) host = h; zeigeLobby(ort); },
  fliege: fliege, selbsttest: selbsttest, lies: lies,
  /* fuer Pruefstaende: die Rechnung ohne Bild und der offene Flug */
  regeln: { neu: neu, schritt: schritt, boden: boden, wasser: wasser, baumMasse: baumMasse, pflanze: pflanze, abschliessen: abschliessen, leer: leer },
  offen: function () { return lauf; }
};
})();
