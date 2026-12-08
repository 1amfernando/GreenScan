#!/usr/bin/env node
/**
 * kamera_check.js — stimmt, was der Scanner über seine Kamera behauptet?
 *
 * Anlass ist Fernandos Satz: „immer wenn ich ein Scan machen möchte ist die
 * Kamera in einem Zoom." Sie war es nie. Zwei Ursachen, beide im Code:
 *
 *  1. Die App forderte **1920×1080** an — Querformat — und zeigte es mit
 *     `object-fit: cover` in einem hochkanten Streifen. Nachgerechnet für ein
 *     typisches Telefon: **69 % des Bildwinkels lagen ausserhalb.** Das sieht
 *     aus wie ein Zoom, ist aber ein Zuschnitt.
 *
 *     v32.29 hat daraufhin ein hochkantes Seitenverhältnis ANGEFORDERT — und
 *     damit dasselbe noch einmal getan, nur früher: eine Kamera kann ihren
 *     Bildwinkel nicht vergrössern, ein schmales Format schneidet den SENSOR
 *     zu. Es wurde schlimmer, weil nun auch das Foto beschnitten war.
 *     **Ein Zuschnitt in der Anzeige ist umkehrbar, einer in der Quelle nicht.**
 *     Seit v32.30: kein Seitenverhältnis anfordern, und `object-fit: contain`.
 *  2. `gsSetZoom` klemmte auf eine **geratene** Spanne 1,0–5,0. Auf Telefonen,
 *     deren Weitwinkel bei `zoom.min = 0.5` beginnt, war der weiteste
 *     Bildwinkel damit unerreichbar — die Klemme schob jeden Versuch zurück.
 *
 * v32.32 kamen drei Fragen dazu bzw. wurden geschärft — alle drei Fehler waren
 * auf EINER Aufnahme von Fernandos Telefon zu sehen: eine tote schwarze Fläche
 * unter den Bedienelementen, eine Objektiv-Leiste „Linse 1–4" neben einem
 * Zoom-Regler, der dasselbe schon konnte, und „1.0×" am weitesten Punkt einer
 * Kamera, die dort 0,5× steht.
 *
 * ECHTE HARDWARE lässt sich von hier aus nicht fahren. Die LEITER-LOGIK
 * dagegen vollständig: gestellte `getCapabilities`, gestellte Geräteliste,
 * gestelltes `applyConstraints`. Genau die Rechnung, die entscheidet, was der
 * Nutzer sieht — und die vorher niemand geprüft hat.
 *
 * GRENZE, ehrlich benannt: ob eine bestimmte Kamera das angeforderte
 * Seitenverhältnis wirklich liefert, sagt nur ein Gerät. Geprüft ist, dass
 * die App das RICHTIGE anfordert und die Antwort des Geräts respektiert.
 *
 *   node scripts/kamera_check.js
 */
const path = require('path');
const { chromium } = require(process.env.GS_PW || '/opt/node22/lib/node_modules/playwright');
const SEED = require('./_seed.js');

let kaputt = 0;
let gezaehlt = 0;
const melde = (frage, ok, wie) => {
  gezaehlt++;
  if (!ok) kaputt++;
  console.log('  ' + (ok ? 'ok  ' : '!!  ') + ' ' + frage + (ok ? '   [' + wie + ']' : ''));
  if (!ok) console.log('         → ' + wie);
};

(async () => {
  console.log('=== kamera_check — stimmt, was der Scanner über seine Kamera behauptet?');
  const b = await chromium.launch();
  const page = await (await b.newContext({ viewport: { width: 412, height: 915 } })).newPage();
  const fehler = [];
  page.on('pageerror', e => fehler.push(e.message.split('\n')[0]));
  await page.route('**', r => r.request().url().startsWith('file:') ? r.continue() : r.abort());
  await page.addInitScript(SEED);
  await page.goto('file://' + path.join(__dirname, '..', 'index.html'), { waitUntil: 'domcontentloaded', timeout: 90000 });
  await page.waitForTimeout(3500);

  const r = await page.evaluate(async () => {
    const aus = {};
    // Den Zustand WIRKLICH herstellen — sonst prüft der Lauf etwas anderes,
    // als er behauptet (die Lehre aus v32.13 und v32.22, hier zum dritten Mal):
    //  · Ohne offenen Scanner-Tab hat `.scan-wrap` keine Grösse; `_gsKamMasse`
    //    fällt dann korrekt auf das Fenster zurück — und beide Messungen
    //    liefern denselben Wert, der Fall wäre grün ohne etwas zu zeigen.
    //  · `video.srcObject = …` WIRFT bei einer Attrappe, weil sie kein echter
    //    MediaStream ist. Der Linsenwechsel schlug daran fehl, nicht am Code.
    document.documentElement.classList.remove('gs-preauth');
    try { if (typeof switchTab === 'function') switchTab('scanner'); } catch (_) {}
    const camSec = document.getElementById('cam-section');
    if (camSec) camSec.style.display = 'flex';
    await new Promise(r2 => setTimeout(r2, 300));
    const vEl = document.getElementById('video');
    if (vEl) {
      try {
        Object.defineProperty(vEl, 'srcObject', { configurable: true, get(){ return null; }, set(){} });
        vEl.play = () => Promise.resolve();
      } catch (_) {}
    }

    // ── Eine Kamera-Attrappe, die sich wie eine echte verhält ────────────
    function machTrack(caps, start) {
      let jetzt = start;
      let abgelehnt = false;
      return {
        readyState: 'live',
        _abweisen(v) { abgelehnt = v; },
        getCapabilities: () => JSON.parse(JSON.stringify(caps)),
        getSettings: () => ({ zoom: jetzt, deviceId: caps._id || 'd0' }),
        applyConstraints: async (c) => {
          if (abgelehnt) throw new Error('OverconstrainedError');
          const z = c && c.advanced && c.advanced[0] && c.advanced[0].zoom;
          if (typeof z === 'number') jetzt = z;
        },
        stop() {},
      };
    }
    function machStream(track) {
      return { getVideoTracks: () => [track], getTracks: () => [track] };
    }
    // `stream` ist ein `var` im Skript-Bereich — ohne `window.` zuweisen,
    // sonst legt man eine zweite, unbenutzte Eigenschaft an (Lehre aus v32.24).
    const setzeStream = (t) => { stream = machStream(t); };

    // ── 1 · Verlangt die App der Kamera etwas Schmales ab? ───────────────
    //
    // v32.29 tat genau das — und schnitt damit den SENSOR zu (31 % Restwinkel
    // bei 16:9). Eine Kamera kann ihren Bildwinkel nicht vergrössern; jedes
    // vorgegebene Seitenverhältnis ist ein Zuschnitt-Auftrag. Diese Frage
    // hält das fest, damit es niemand zurückbaut.
    const m = _gsKamMasse();
    aus.masse = {
      hatAspect: Object.prototype.hasOwnProperty.call(m, 'aspectRatio'),
      w: m.width && m.width.ideal, h: m.height && m.height.ideal,
      exact: JSON.stringify(m).indexOf('exact') >= 0,
    };

    // ── 1b · Beschneidet die Vorschau? ──────────────────────────────────
    const vid = document.getElementById('video');
    aus.anzeige = vid ? getComputedStyle(vid).objectFit : '(kein Video-Element)';

    // ── 1c · Ist das Bild so gross wie möglich UND nie beschnitten? ─────
    //
    // Die Frage hiess bis v32.33 „nimmt der Rahmen das Format des Bildes an?"
    // und mass eine CSS-Variable, die die App aus `videoWidth/videoHeight`
    // schrieb. Die Variable gibt es nicht mehr: `object-fit: contain` in einem
    // bildschirmfüllenden Kasten leistet dasselbe ohne bewegliche Teile.
    //
    // Gemessen wird deshalb, was WIRKLICH zählt — und zwar gerechnet, nicht
    // aus einer Eigenschaft abgelesen: für drei Seitenverhältnisse (quer,
    // hochkant, sehr breit) muss das dargestellte Bild
    //   a) VOLLSTÄNDIG in den Kasten passen  (sonst ist es beschnitten)
    //   b) mindestens eine Kante BERÜHREN    (sonst ist es kleiner als nötig)
    // Beides zusammen ist genau „ganz und so gross wie möglich".
    //
    // Warum drei und nicht eines: mit einem einzigen Verhältnis wäre ein fest
    // verdrahteter Wert nicht von einem rechnenden zu unterscheiden.
    const camSec2 = document.getElementById('cam-section');
    if (camSec2) camSec2.style.setProperty('display', 'flex', 'important');
    const wrap2 = document.querySelector('.scan-wrap');
    const vid2 = document.getElementById('video');
    const fit = getComputedStyle(vid2).objectFit;
    const rw2 = wrap2.getBoundingClientRect();
    const rv2 = vid2.getBoundingClientRect();
    const rechne = (w, h) => {
      // Was der Browser bei diesem `object-fit` mit einem w×h-Bild macht.
      const sx = rv2.width / w, sy = rv2.height / h;
      const sk = (fit === 'cover') ? Math.max(sx, sy)
               : (fit === 'contain') ? Math.min(sx, sy) : null;
      if (sk === null) return { fit, ganz: false, gross: false };
      const bw = w * sk, bh = h * sk;
      return {
        bild: [Math.round(bw), Math.round(bh)],
        ganz:  bw <= rv2.width + 1 && bh <= rv2.height + 1,
        gross: Math.abs(bw - rv2.width) < 1 || Math.abs(bh - rv2.height) < 1,
      };
    };
    aus.bild = {
      kasten: [Math.round(rv2.width), Math.round(rv2.height)],
      rahmen: [Math.round(rw2.width), Math.round(rw2.height)],
      fuellt: Math.abs(rv2.width - rw2.width) < 1 && Math.abs(rv2.height - rw2.height) < 1,
      quer:     rechne(4, 3),
      hochkant: rechne(3, 4),
      breit:    rechne(16, 9),
    };

    // ── 1d · Bleibt unten eine tote Fläche? ─────────────────────────────
    //
    // v32.31 hat den RAHMEN aufs Bildformat geschrumpft. Die Bedienelemente
    // hängen aber mit `position:absolute; bottom:0` an ihm — sie rutschten
    // also mit nach oben, und darunter blieb ein Viertel des Bildschirms
    // schwarz und leer. Auf einer Aufnahme von Fernandos Telefon sofort zu
    // sehen, in keinem Prüfstand.
    //
    // **Ein Rahmen, an dem etwas anderes hängt, darf sich nicht nach seinem
    // Inhalt richten.**
    //
    // Der BEZUG ist die Stelle, an der ich mich dreimal vertan habe:
    //  · Rahmen gegen Abschnitt — beide schrumpfen gemeinsam, immer erfüllt.
    //  · Knöpfe gegen die Tab-Leiste — die ist auf dem Scanner ausgeblendet
    //    (`body.gs-scanner-active .tabs{display:none}`), ihr Rechteck ist
    //    0×0, und die Frage rechnete mit lauter Nullen: grün ohne Aussage.
    //  · Knöpfe gegen den Bildschirm, SOLANGE der Ausweich-Block
    //    „Foto hochladen" sichtbar ist — der erscheint nur, wenn die Kamera
    //    NICHT läuft, und verschiebt alles darunter.
    //  · Knöpfe gegen `#screen-scanner` — der Kasten ist genau dann richtig,
    //    wenn der Fehler NICHT da ist: mit dem v32.31-Zustand schrumpft er
    //    selbst auf 389 px mit, und die gemeldete Lücke wäre 80 statt 470 px.
    //    Ein Bezug, der mit dem Fehler mitwandert, verharmlost ihn.
    // Richtig ist der einzige Kasten, der nie mitwandert: `#app` ist
    // `position:fixed` über den ganzen Bildschirm. Seine Unterkante IST die
    // Unterkante des Geräts.
    const upl = document.getElementById('upload-section');
    if (upl) upl.style.display = 'none';
    // Die Eintritts-Animation (`.screen.active > *`, .42s, `both`) startet in
    // dem Moment, in dem der Abschnitt sichtbar wird, und beginnt bei
    // `translateY(12px)`. Wer sofort misst, misst einen KEYFRAME und liest
    // 16 px Versatz, die es eine halbe Sekunde später nicht mehr gibt.
    await new Promise(r3 => setTimeout(r3, 700));
    const app = document.getElementById('app');
    const rcS = app ? app.getBoundingClientRect()
                    : { bottom: window.innerHeight, height: window.innerHeight, top: 0 };
    const rcC = document.getElementById('cam-section').getBoundingClientRect();
    const rcB = document.querySelector('.scan-ctrls').getBoundingClientRect();
    aus.flaeche = {
      luecke: Math.round(rcS.bottom - rcB.bottom),
      schirm: Math.round(rcS.height),
      belegt: Math.round(rcB.bottom - rcC.top),
    };

    // ── 2/3 · Spanne vom Gerät, weitester Punkt erreichbar ───────────────
    const t1 = machTrack({ zoom: { min: 0.5, max: 8, step: 0.1 }, _id: 'weit' }, 1);
    setzeStream(t1);
    aus.spanne = gsKam.spanne();
    await gsResetZoom();
    aus.nachReset = t1.getSettings().zoom;

    // ── 4/5 · Am Anschlag bleibt die Kamera (v33.102) ─────────────────────
    //
    // Bis v33.99 sprang die App am Ende der Zoom-Spanne auf das nächste
    // Objektiv. Auf Android sind die weiteren Kennungen oft Hilfskameras ohne
    // Zoom — danach stand „Linse 4" in der Pille und daneben die Leiste.
    // Jetzt: mit steuerbarem Zoom KEIN Sprung, dafür ein Satz.
    const linsen = [
      { deviceId: 'weit',  label: 'Ultraweitwinkel-Kamera', kurz: 'Weit' },
      { deviceId: 'haupt', label: 'Rückkamera',             kurz: 'Haupt' },
      { deviceId: 'tele',  label: 'Teleobjektiv-Kamera',    kurz: 'Tele' },
    ];
    const gewechselt = [];
    gsKam._setLinsen(linsen, 0);
    // Den Linsenwechsel abfangen: echtes getUserMedia gibt es hier nicht.
    navigator.mediaDevices.getUserMedia = async (c) => {
      const id = c && c.video && c.video.deviceId && c.video.deviceId.exact;
      gewechselt.push(id);
      const neu = machTrack({ zoom: { min: 1, max: 4, step: 0.1 }, _id: id }, 1);
      const st = machStream(neu);
      // Die App setzt `stream` selbst — hier nur zurückgeben.
      return st;
    };
    let gesagtA = [];
    const echtA = window.showProfileToast;
    window.showProfileToast = (mm) => { gesagtA.push(typeof mm === 'string' ? mm : ((mm && (mm.title || mm.body)) || 'Meldung')); };
    // Auf das obere Ende stellen, dann einen Schritt weiter.
    await gsKam.setzen(8);
    await gsKam.schritt(+1);
    aus.nachOben = { idx: gsKam._idx(), wechsel: gewechselt.length, zoom: gsKam.wert(), gesagt: gesagtA.slice() };
    // Und am unteren Ende.
    gsKam._setLinsen(linsen, 1);
    await gsKam.setzen(gsKam.spanne().min);
    gesagtA = [];
    await gsKam.schritt(-1);
    aus.nachUnten = { idx: gsKam._idx(), wechsel: gewechselt.length, gesagt: gesagtA.slice() };
    window.showProfileToast = echtA;

    // ── 6 · Ohne Zoom-Fähigkeit sind die Linsen die Stufen (iOS) ─────────
    const ohne = machTrack({ _id: 'haupt' }, 1);   // keine zoom-Fähigkeit
    setzeStream(ohne);
    gsKam._setLinsen(linsen, 1);
    aus.ohneZoomSpanne = gsKam.spanne();
    const vorher = gewechselt.length;
    await gsKam.schritt(+1);
    aus.ohneZoomWechsel = { neu: gewechselt.length > vorher, idx: gsKam._idx() };

    // ── 7 · Die Anzeige nennt nur Bestätigtes ────────────────────────────
    const t2 = machTrack({ zoom: { min: 1, max: 5, step: 0.1 }, _id: 'haupt' }, 2);
    setzeStream(t2);
    gsKam._setLinsen(linsen, 1);
    gsKam.anzeigen();
    const vorAnzeige = (document.getElementById('gs-zoom-label') || {}).textContent;
    t2._abweisen(true);
    const abgelehnt = await gsKam.setzen(4.5);
    aus.abgelehnt = {
      gemeldet: abgelehnt && abgelehnt.ok,
      anzeigeGleich: ((document.getElementById('gs-zoom-label') || {}).textContent === vorAnzeige),
      anzeige: vorAnzeige,
    };
    t2._abweisen(false);

    // ── 8 · Keine Linse mehr da → sagt es, statt still zu bleiben ────────
    let gesagt = null;
    const echt = window.showProfileToast;
    window.showProfileToast = (mm) => { gesagt = typeof mm === 'string' ? mm : ((mm && (mm.title || mm.body)) || 'Meldung'); };
    gsKam._setLinsen(linsen, 2);
    const t3 = machTrack({ zoom: { min: 1, max: 4, step: 0.1 }, _id: 'tele' }, 4);
    setzeStream(t3);
    await gsKam.schritt(+1);
    window.showProfileToast = echt;
    aus.amEnde = gesagt;

    // ── K1 · EIN Bedienelement (v33.102) ─────────────────────────────────
    // Fernandos Bildschirm: Leiste „Linse 1 · 2 · 3 · 4" UND Pille „Linse 4".
    // Gemessen wird, was SICHTBAR ist, in vier Lagen.
    const sichtbar = (el) => !!el && getComputedStyle(el).display !== 'none';
    const pilleEl = document.querySelector('#cam-section .scan-zoom');
    const leisteEl = document.getElementById('gs-linsen');
    const lage = () => ({ pille: sichtbar(pilleEl), leiste: sichtbar(leisteEl) && leisteEl.children.length > 0 });
    aus.eins = {};
    setzeStream(machTrack({ zoom: { min: 1, max: 5, step: 0.1 }, _id: 'haupt' }, 1));
    gsKam._setLinsen(linsen, 1); window._gsCamFacing = 'environment'; gsKam.anzeigen();
    aus.eins.zoom = lage();
    setzeStream(machTrack({ _id: 'haupt' }, 1));
    gsKam.anzeigen();
    aus.eins.ohneZoom = lage();
    window._gsCamFacing = 'user'; gsKam.anzeigen();
    aus.eins.front = lage();
    window._gsCamFacing = 'environment';
    // Fähigkeiten kommen SPÄT (Chrome fragt die Kamera erst nach): die ersten
    // fünf Abfragen ohne zoom, danach mit. Am Ende muss die Pille stehen —
    // und in der Wartezeit darf die Leiste nicht aufblitzen.
    let abfragen = 0;
    const spaet = machTrack({ zoom: { min: 1, max: 6, step: 0.1 }, _id: 'haupt' }, 1);
    const capsEcht = spaet.getCapabilities;
    spaet.getCapabilities = () => (++abfragen <= 5 ? {} : capsEcht());
    setzeStream(spaet);
    // Gegenprobe gegen v33.99: dort gab es kein bereit() — die Anzeige lief EINMAL.
    const pr = (typeof gsKam.bereit === 'function') ? gsKam.bereit() : (gsKam.anzeigen(), Promise.resolve());
    aus.eins.waehrend = lage();
    await pr;
    aus.eins.spaet = lage();
    aus.eins.spaetArt = (typeof gsKam.art === 'function') ? gsKam.art() : '(keine Regel)';

    // ── K2 · Linsenwechsel: erst die alte zu, dann die neue auf (v33.102) ──
    // Viele Android-Telefone öffnen nur EINE Rückkamera zur selben Zeit. Der
    // alte Ablauf öffnete die neue, während die alte lief.
    const altT = machTrack({ _id: 'haupt' }, 1);
    let altGestoppt = false;
    altT.stop = () => { altGestoppt = true; altT.readyState = 'ended'; };
    setzeStream(altT);
    gsKam._setLinsen(linsen, 1);
    let beimAufruf = null;
    navigator.mediaDevices.getUserMedia = async (c) => {
      beimAufruf = altGestoppt;
      const id = c && c.video && c.video.deviceId && c.video.deviceId.exact;
      return machStream(machTrack({ _id: id }, 1));
    };
    const okW = await gsKam.linse(2);
    aus.reihenfolge = { altZuVorNeu: beimAufruf, ok: okW, idx: gsKam._idx() };

    // ── K3 · Scheitert das Öffnen, kommt die vorige zurück und es wird gesagt
    const nochT = machTrack({ _id: 'tele' }, 1);
    setzeStream(nochT);
    gsKam._setLinsen(linsen, 2);
    const versucht = [];
    navigator.mediaDevices.getUserMedia = async (c) => {
      const id = c && c.video && c.video.deviceId && c.video.deviceId.exact;
      versucht.push(id);
      if (id === 'weit') { const e = new Error('Could not start video source'); e.name = 'NotReadableError'; throw e; }
      return machStream(machTrack({ _id: id }, 1));
    };
    let gesagtB = null;
    const echtB = window.showProfileToast;
    window.showProfileToast = (mm) => { gesagtB = typeof mm === 'string' ? mm : ((mm && (mm.title || mm.body)) || 'Meldung'); };
    const okF = await gsKam.linse(0);
    window.showProfileToast = echtB;
    let laeuft = null; try { laeuft = stream.getVideoTracks()[0].getSettings().deviceId; } catch (_) {}
    aus.scheitern = { ok: okF, versucht, laeuft, idx: gsKam._idx(), gesagt: gesagtB };

    // ── 9 · Die Namen kommen aus der Beschriftung, nicht aus Erfindung ───
    aus.namen = {
      weit:  gsKam.kurz('Ultraweitwinkel-Kamera', 0, 3),
      tele:  gsKam.kurz('Teleobjektiv-Kamera', 2, 3),
      leer:  gsKam.kurz('', 1, 3),
      einzeln: gsKam.kurz('', 0, 1),
    };
    return aus;
  });

  await b.close();

  const M = r.masse;
  const frei = M && !M.hatAspect && !M.exact;
  melde('Die App verlangt der Kamera KEIN Seitenverhältnis ab', frei,
    frei ? 'nur ein Auflösungswunsch ' + M.w + '×' + M.h + ' (4:3, nativ), kein aspectRatio, kein exact'
      : 'angefordert wird ' + JSON.stringify(M) + ' — ein vorgegebenes Seitenverhältnis ist ein '
        + 'Zuschnitt-Auftrag an den Sensor und nimmt Bildwinkel WEG (v32.29-Fehler)');

  const B = r.bild;
  const ganzUndGross = B && B.fuellt
    && B.quer.ganz && B.quer.gross
    && B.hochkant.ganz && B.hochkant.gross
    && B.breit.ganz && B.breit.gross;
  melde('Das Bild ist ganz zu sehen und so gross wie der Bildschirm es zulässt', ganzUndGross,
    ganzUndGross ? 'Rahmen ' + B.rahmen.join('×') + ' voll genutzt · quer ' + B.quer.bild.join('×')
      + ' · hochkant ' + B.hochkant.bild.join('×') + ' · breit ' + B.breit.bild.join('×')
      + ' — jedes passt ganz hinein und berührt eine Kante'
      : JSON.stringify(B) + ' — „ganz" heisst: nichts ragt über den Kasten hinaus (sonst beschnitten). '
        + '„So gross wie möglich" heisst: mindestens eine Kante wird berührt (sonst kleiner als nötig)');

  const F = r.flaeche;
  const kein_loch = F && Math.abs(F.luecke) <= 4;
  melde('Unter den Bedienelementen bleibt keine tote Fläche', kein_loch,
    kein_loch ? 'Kamerabereich ' + F.belegt + ' px hoch, Knöpfe an der Unterkante des '
      + F.schirm + '-px-Bildschirms'
      : F.luecke + ' px leer unter den Knöpfen (belegt ' + F.belegt + ' von '
        + F.schirm + ' px) — ein Rahmen, an dem etwas hängt, darf sich nicht '
        + 'nach seinem Inhalt richten (v32.31-Fehler)');

  const ganz = r.anzeige === 'contain';
  melde('Die Vorschau zeigt das ganze Bild, statt es zu beschneiden', ganz,
    ganz ? 'object-fit: contain — dunkle Ränder statt fehlendem Bildwinkel'
      : 'object-fit: ' + r.anzeige + ' — „cover" füllt den Rahmen, indem es beschneidet (auf einem '
        + 'hochkanten Telefon 69 % des Bildwinkels)');

  const sp = r.spanne;
  const spOk = sp && sp.min === 0.5 && sp.max === 8;
  melde('Die Zoom-Spanne kommt vom Gerät, nicht aus einer Annahme', spOk,
    spOk ? 'min 0.5 · max 8 · step ' + sp.step : 'gemeldet: ' + JSON.stringify(sp) + ' (erwartet min 0.5 / max 8)');

  const weit = r.nachReset === 0.5;
  melde('Der weiteste Punkt der Linse ist erreichbar', weit,
    weit ? 'gsResetZoom() stellt 0.5×, nicht 1.0×'
      : 'gsResetZoom() landet bei ' + r.nachReset + ' — genau die alte Klemme, die den Weitwinkel unerreichbar machte');

  const oben = r.nachOben.idx === 0 && r.nachOben.wechsel === 0 && r.nachOben.zoom === 8
    && r.nachOben.gesagt.some(x => /nicht/.test(x));
  melde('Am oberen Anschlag bleibt die Kamera und sagt es (kein Sprung auf ein Hilfsobjektiv)', oben,
    oben ? 'Zoom bleibt 8×, kein neuer Stream, „' + r.nachOben.gesagt[0] + '"'
      : 'nach dem Schritt: ' + JSON.stringify(r.nachOben) + ' — ein Sprung auf ein anderes Objektiv '
        + 'war auf Android der Weg zu „Linse 4" ohne Zoom (v33.102)');

  const unten = r.nachUnten.idx === 1 && r.nachUnten.wechsel === 0 && r.nachUnten.gesagt.some(x => /nicht/.test(x));
  melde('Am unteren Anschlag bleibt die Kamera und sagt es', unten,
    unten ? 'kein neuer Stream, „' + r.nachUnten.gesagt[0] + '"' : JSON.stringify(r.nachUnten));

  const E = r.eins;
  const einsOk = E.zoom.pille && !E.zoom.leiste
    && !E.ohneZoom.pille && E.ohneZoom.leiste
    && !E.front.pille && !E.front.leiste
    && !E.waehrend.pille && !E.waehrend.leiste
    && E.spaet.pille && !E.spaet.leiste && E.spaetArt === 'zoom';
  melde('Zoom hat EIN Bedienelement: Pille mit Zoom, Leiste nur ohne — nie beides, auch wenn die Fähigkeiten spät kommen', einsOk,
    einsOk ? 'mit Zoom Pille · ohne Zoom Leiste · Frontkamera keins · während des Wartens keins · spät gemeldeter Zoom → Pille'
      : JSON.stringify(E));

  const R = r.reihenfolge;
  const rfOk = R.altZuVorNeu === true && R.ok === true && R.idx === 2;
  melde('Linsenwechsel: die alte Kamera ist zu, BEVOR die neue geöffnet wird', rfOk,
    rfOk ? 'beim Aufruf von getUserMedia war der alte Track schon gestoppt'
      : JSON.stringify(R) + ' — Telefone, die nur eine Rückkamera zugleich öffnen, lehnen sonst ab, und es passiert nichts');

  const S = r.scheitern;
  const sOk = S.ok === false && S.versucht.join(',') === 'weit,tele' && S.laeuft === 'tele' && S.idx === 2
    && !!(S.gesagt && /nicht/.test(S.gesagt));
  melde('Lässt sich ein Objektiv nicht öffnen, läuft das vorige wieder und die App sagt es', sOk,
    sOk ? 'versucht weit → abgelehnt → tele wieder offen, „' + S.gesagt + '"' : JSON.stringify(S));

  const ios = r.ohneZoomSpanne === null && r.ohneZoomWechsel.neu && r.ohneZoomWechsel.idx === 2;
  melde('Ohne Zoom-Fähigkeit sind die Linsen die Stufen (iOS)', ios,
    ios ? 'keine Spanne gemeldet → + wechselt auf Linse 3'
      : 'Spanne: ' + JSON.stringify(r.ohneZoomSpanne) + ', Wechsel: ' + JSON.stringify(r.ohneZoomWechsel));

  const ehrlich = r.abgelehnt.gemeldet === false && r.abgelehnt.anzeigeGleich;
  melde('Lehnt die Kamera ab, ändert sich die Anzeige nicht', ehrlich,
    ehrlich ? 'Anzeige bleibt bei „' + r.abgelehnt.anzeige + '"'
      : 'gemeldet ok=' + r.abgelehnt.gemeldet + ', Anzeige unverändert=' + r.abgelehnt.anzeigeGleich);

  const sagt = !!(r.amEnde && /nicht|keine|weiter/i.test(r.amEnde));
  melde('Ist keine Linse mehr da, sagt die App das', sagt,
    sagt ? '„' + r.amEnde + '"' : 'es passiert nichts und niemand erfährt warum (' + r.amEnde + ')');

  const n = r.namen;
  const namenOk = n.weit === 'Weit' && n.tele === 'Tele' && n.leer === 'Linse 2' && n.einzeln === 'Kamera';
  melde('Die Objektiv-Namen kommen aus der Beschriftung, sonst eine Nummer', namenOk,
    namenOk ? 'Weit · Tele · ohne Beschriftung „Linse 2" · einzelne „Kamera"' : JSON.stringify(n));

  // ── WIRKUNG: echtes getUserMedia in Chromium (v33.102) ───────────────────
  // Alles oben stellt die Kamera. Hier läuft die ECHTE Kette — Chromium mit
  // drei gefälschten Kameras (`--use-fake-device-for-media-stream`), echte
  // Tracks, echtes <video>. Gemessen wird, was ankommt: welche Kamera läuft,
  // wie viele zugleich, ob Bilder kommen, wann die Kamera nach dem Tipp
  // angefragt wird.
  await wirkung();

  console.log('  ---');
  console.log('  Fragen geprueft: ' + gezaehlt + ' · davon rot: ' + kaputt);
  console.log('  JS-Fehler: ' + (fehler.length ? fehler.slice(0, 3).join(' | ') : 'keine'));
  console.log('  Nicht prüfbar von hier: wie breit der Bildwinkel einer ECHTEN');
  console.log('  Kamera ausfällt. Geprüft ist, dass die App ihn nirgends WEGNIMMT');
  console.log('  — weder durch eine Anforderung noch durch die Anzeige.');
  process.exitCode = (kaputt || fehler.length) ? 1 : 0;
})();

// ════════════════════════════════════════════════════════════════════════════
// WIRKUNG (v33.102) — die echte Kette, nicht die Rechnung
//
// Anlass: Fernandos Bildschirm vom 08.12.2026 — „Linse 4" wirkte nicht wie
// eine andere Brennweite, und die Oberfläche fühlte sich zäh an. Die Fälle
// oben stellen eine Kamera-Attrappe hin und prüfen, was die App RECHNET. Ob
// danach wirklich ein anderer Stream läuft, ob der alte zu ist und ob nach dem
// Verlassen des Scanners nichts mehr läuft, sagt nur ein echtes getUserMedia.
//
// Chromium liefert mit `--use-fake-device-for-media-stream=device-count=3`
// drei Kameras mit echten Tracks und echten Bildern. Was es NICHT liefert:
// eine Zoom-Fähigkeit (die gefälschte Kamera meldet ohne PTZ-Freigabe keine)
// und ein Telefon, das nur EINE Rückkamera zugleich öffnet. Die erste Lage
// ist deshalb hier „ohne Zoom" (Leiste), und die Reihenfolge „alt zu, dann
// neu" wird am echten Track gemessen (readyState beim Aufruf).
// ════════════════════════════════════════════════════════════════════════════
async function wirkung() {
  const fs = require('fs');
  const ROOT = path.join(__dirname, '..');
  const TYP = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css',
    '.woff2': 'font/woff2', '.png': 'image/png', '.svg': 'image/svg+xml', '.ico': 'image/x-icon' };
  const b = await chromium.launch({ args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream=device-count=3'] });
  const ctx = await b.newContext({ viewport: { width: 412, height: 915 }, permissions: ['camera'], serviceWorkers: 'block' });
  const page = await ctx.newPage();
  const fehler = [];
  page.on('pageerror', e => fehler.push(e.message.split('\n')[0]));
  // getUserMedia braucht einen sicheren Kontext — file:// ist keiner. Das Repo
  // wird unter http://localhost ausgeliefert, alles andere abgebrochen.
  await page.route('**', r => {
    const u = new URL(r.request().url());
    if (u.hostname !== 'localhost') return r.abort();
    let f = path.join(ROOT, decodeURIComponent(u.pathname));
    if (u.pathname === '/' ) f = path.join(ROOT, 'index.html');
    if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) return r.fulfill({ status: 404, body: '' });
    return r.fulfill({ status: 200, contentType: TYP[path.extname(f)] || 'application/octet-stream', body: fs.readFileSync(f) });
  });
  await page.addInitScript(SEED);
  await page.addInitScript(() => {
    try { localStorage.setItem('gs_cam_perm', 'granted'); } catch (_) {}
    // Jeder Stream, den die Seite bekommt, wird gemerkt — gezählt wird an den
    // ECHTEN Tracks. Dazu: wann wurde angefragt, und lief da noch ein Track?
    window.__gum = { streams: [], aufrufe: [], verzoegern: 0 };
    const md = navigator.mediaDevices;
    const echt = md.getUserMedia.bind(md);
    md.getUserMedia = async function (c) {
      const live = window.__gum.streams.reduce((n, s) => n + s.getTracks().filter(t => t.readyState === 'live').length, 0);
      window.__gum.aufrufe.push({ t: performance.now(), liveBeimAufruf: live, id: c && c.video && c.video.deviceId && c.video.deviceId.exact });
      if (window.__gum.verzoegern) await new Promise(r => setTimeout(r, window.__gum.verzoegern));
      const s = await echt(c);
      window.__gum.streams.push(s);
      return s;
    };
  });
  await page.goto('http://localhost:9/', { waitUntil: 'domcontentloaded', timeout: 90000 });
  await page.waitForTimeout(3500);

  const w = await page.evaluate(async () => {
    const aus = {};
    const live = () => window.__gum.streams.reduce((n, s) => n + s.getTracks().filter(t => t.readyState === 'live').length, 0);
    const warte = (ms) => new Promise(r => setTimeout(r, ms));
    const laeuftId = () => { try { return stream.getVideoTracks()[0].getSettings().deviceId; } catch (_) { return null; } };
    const sichtbar = (el) => !!el && getComputedStyle(el).display !== 'none';
    document.documentElement.classList.remove('gs-preauth');
    // Bilder kommen an, wenn die Wiedergabezeit des <video> wächst.
    const bilderKommen = async () => {
      const v = document.getElementById('video');
      if (!v || !v.srcObject) return false;
      const a = v.currentTime; await warte(500);
      return v.videoWidth > 0 && v.currentTime > a;
    };

    // ── W1 · Tipp → Kamera: sofort, genau eine, Bilder kommen ────────────
    const t0 = performance.now();
    switchTab('scanner');
    const nachTipp = window.__gum.aufrufe.length ? Math.round(window.__gum.aufrufe[0].t - t0) : null;
    for (let i = 0; i < 40 && !(stream && document.getElementById('video').srcObject); i++) await warte(100);
    await warte(300);
    aus.start = { ms: nachTipp, live: live(), bilder: await bilderKommen() };

    // ── W2 · Ein Bedienelement (gefälschte Kameras melden keinen Zoom) ───
    const art = () => (typeof gsKam.art === 'function') ? gsKam.art() : (gsKam.spanne() ? 'zoom' : 'linsen');
    for (let i = 0; i < 40 && art() === 'warten'; i++) await warte(100);
    await warte(700);
    aus.bedien = {
      art: art(),
      pille: sichtbar(document.querySelector('#cam-section .scan-zoom')),
      leiste: sichtbar(document.getElementById('gs-linsen')) ? document.getElementById('gs-linsen').children.length : 0,
      linsen: gsKam._linsen().length,
    };

    // ── W3 · Linsenwechsel: andere Kamera läuft, alte war vorher zu ──────
    const linsen = gsKam._linsen();
    const ziel = (gsKam._idx() + 1) % Math.max(1, linsen.length);
    const vorId = laeuftId();
    const nAuf = window.__gum.aufrufe.length;
    // Über den KNOPF, nicht über die Funktion — der Draht gehört dazu.
    const knopf = document.querySelectorAll('#gs-linsen .scan-linse')[ziel];
    if (knopf) knopf.click();
    for (let i = 0; i < 40 && laeuftId() === vorId; i++) await warte(100);
    await warte(300);
    const auf = window.__gum.aufrufe[nAuf] || {};
    aus.wechsel = {
      knopf: !!knopf,
      vorher: vorId, jetzt: laeuftId(), soll: linsen[ziel] && linsen[ziel].deviceId,
      liveBeimAufruf: auf.liveBeimAufruf, live: live(), bilder: await bilderKommen(),
      markiert: (document.querySelectorAll('#gs-linsen .scan-linse')[ziel] || {}).className || '',
    };

    // ── W4 · Zwei schnelle Tipps: weiter genau eine Kamera ───────────────
    const p1 = gsKam.linse(0); const p2 = gsKam.linse(1);
    await Promise.all([p1, p2]); await warte(300);
    aus.doppel = { live: live() };

    // ── W5 · Front/Rück wechseln: genau eine ─────────────────────────────
    await gsToggleCamera(); await warte(300);
    aus.front = { live: live(), leiste: sichtbar(document.getElementById('gs-linsen')) };
    await gsToggleCamera(); await warte(300);

    // ── W6 · Scanner verlassen: nichts läuft mehr ────────────────────────
    switchTab('home'); await warte(300);
    aus.verlassen = { live: live() };

    // ── W7 · Verlassen, WÄHREND die Kamera noch öffnet ───────────────────
    window.__gum.verzoegern = 600;
    switchTab('scanner'); await warte(80);
    switchTab('home');
    await warte(1400);
    window.__gum.verzoegern = 0;
    aus.waehrend = { live: live(), stream: !!stream };
    return aus;
  });
  await b.close();

  const S = w.start;
  const sOk = S.ms !== null && S.ms < 100 && S.live === 1 && S.bilder;
  melde('WIRKUNG · Tipp auf den Scanner: Kamera sofort angefragt, genau eine läuft, Bilder kommen', sOk,
    sOk ? 'angefragt nach ' + S.ms + ' ms · 1 laufender Track · Wiedergabe läuft'
      : JSON.stringify(S) + ' — bis v33.99 kam die Anfrage erst 200 ms nach dem Tipp');

  const B = w.bedien;
  const bOk = B.art === 'linsen' && !B.pille && B.leiste === B.linsen && B.linsen >= 2;
  melde('WIRKUNG · echte Kameras ohne Zoom: nur die Objektiv-Leiste, keine Pille daneben', bOk,
    bOk ? B.linsen + ' Objektive in der Leiste, Zoom-Pille verborgen' : JSON.stringify(B));

  const W = w.wechsel;
  const wOk = W.knopf && W.jetzt === W.soll && W.jetzt !== W.vorher && W.liveBeimAufruf === 0
    && W.live === 1 && W.bilder && /\ban\b/.test(W.markiert);
  melde('WIRKUNG · Tipp auf ein Objektiv: diese Kamera läuft danach, die alte war vorher zu, Bilder kommen', wOk,
    wOk ? 'deviceId des laufenden Tracks = gewähltes Objektiv · beim Öffnen lief 0 · danach 1 · Knopf markiert'
      : JSON.stringify(W));

  melde('WIRKUNG · zwei schnelle Tipps auf Objektive: weiter genau eine Kamera', w.doppel.live === 1,
    w.doppel.live === 1 ? '1 laufender Track' : w.doppel.live + ' laufende Tracks');

  const fOk = w.front.live === 1 && w.front.leiste === false;
  melde('WIRKUNG · Front/Rück wechseln: genau eine Kamera, keine Rückkamera-Leiste vor der Frontkamera', fOk,
    fOk ? '1 laufender Track, Leiste verborgen' : JSON.stringify(w.front));

  melde('WIRKUNG · Scanner verlassen: keine Kamera läuft mehr', w.verlassen.live === 0,
    w.verlassen.live === 0 ? '0 laufende Tracks' : w.verlassen.live + ' Tracks laufen weiter');

  const vOk = w.waehrend.live === 0 && !w.waehrend.stream;
  melde('WIRKUNG · Scanner verlassen, während die Kamera noch öffnet: sie geht danach nicht an', vOk,
    vOk ? 'die verspätete Kamera wurde sofort geschlossen'
      : JSON.stringify(w.waehrend) + ' — die Kamera lief ohne Scanner weiter (Aufnahme-Symbol, Akku)');

  if (fehler.length) melde('WIRKUNG · keine JS-Fehler', false, fehler.slice(0, 3).join(' | '));
}
