#!/usr/bin/env node
/**
 * planer_check.js — rechnet der Planer, was er behauptet?
 *
 * Das Pruefwerk (`_gsPlanPruefwerk`, index.html) hat dreizehn rechnende
 * Regeln und hatte bis v31.93 keinen Pruefstand. Das ist die schlechteste
 * Kombination, die es gibt: eine Pruefung, die selbst ungeprueft ist, sagt
 * „alles in Ordnung" auch dann noch, wenn sie gar nichts mehr rechnet.
 *
 * Zwei Lehren aus CLAUDE.md §4b stehen hier als Bauplan drin:
 *
 *   1. „Eine Pruefung, die die richtigen Faelle meldet, ist wertlos."
 *      Deshalb laeuft jede Regel hier gegen einen GUTEN Plan (darf nichts
 *      melden) UND gegen einen schlechten (muss melden). Nur beides
 *      zusammen ist eine Aussage.
 *
 *   2. Jede Regel hat drei Zustaende: erfuellt · verletzt · nicht pruefbar.
 *      „Nicht pruefbar" MUSS `null` sein und einen Grund nennen — `{}` oder
 *      `0` liesse sich als „alles in Ordnung" lesen. Der Pruefstand haelt
 *      genau das fest.
 *
 * Die Faelle laufen IM Browser, gegen die echte index.html, mit den
 * Beispieldaten aus _seed.js. Kein Netz, keine KI — geprueft wird nur, was
 * der Code selbst ausrechnet.
 *
 *   node scripts/planer_check.js
 */
const path = require('path');
const { chromium } = require(process.env.GS_PW || '/opt/node22/lib/node_modules/playwright');
const SEED = require('./_seed.js');

// Ein Fall: Ausgangslage herstellen, Plan durchrechnen, Ergebnis pruefen.
// `lauf` laeuft im Browser und gibt {ok, warum} zurueck.
const FAELLE = [

  // ── R11 · Fruchtfolge je Beet (v31.93) ──────────────────────────────────
  {
    name: 'R11 · Beet-Wechsel: Tomate meidet das Beet vom letzten Jahr',
    lauf: () => {
      _pfAufbau({
        beete: [
          { label: 'Beet A', x_m: 0,   y_m: 0, w_m: 1.2, h_m: 3 },
          { label: 'Beet B', x_m: 1.4, y_m: 0, w_m: 1.2, h_m: 3 },
          { label: 'Beet C', x_m: 2.8, y_m: 0, w_m: 1.2, h_m: 3 },
        ],
        // In Beet A stand dieses Jahr eine Tomate — Nachtschatten.
        zwillingPflanzen: [{ name: 'Tomate', x_m: 0.2, y_m: 0.2, w_m: 0.5, h_m: 0.5 }],
      });
      const plan = _pfPlan([{ name: 'Tomate', w_m: 0.6, h_m: 0.6, x_m: 0.1, y_m: 1.0 }]);
      const p = plan.plants[0];
      if (!plan._beetfolge) return { ok: false, warum: 'keine Beet-Fruchtfolge gerechnet: ' + (plan._beetfolge_grund || '?') };
      if (p._beet_txt === 'Beet A') return { ok: false, warum: 'Tomate blieb in Beet A, obwohl B und C frei sind' };
      if (plan._beetfolge.konflikt.length) return { ok: false, warum: 'Konflikt gemeldet, obwohl ausgewichen wurde' };
      if (!p._beet_txt) return { ok: false, warum: 'Pflanze liegt in keinem Beet' };
      return { ok: true, info: 'gesetzt in ' + p._beet_txt };
    },
  },
  {
    name: 'R11 · kein Ausweg → ehrlicher Konflikt MIT Vorschlag',
    lauf: () => {
      _pfAufbau({
        beete: [
          { label: 'Beet A', x_m: 0,   y_m: 0, w_m: 1.2, h_m: 3 },
          { label: 'Beet B', x_m: 1.4, y_m: 0, w_m: 1.2, h_m: 3 },
        ],
        zwillingPflanzen: [
          { name: 'Tomate',   x_m: 0.2, y_m: 0.2, w_m: 0.5, h_m: 0.5 },
          { name: 'Kohlrabi', x_m: 1.6, y_m: 0.2, w_m: 0.5, h_m: 0.5 },
        ],
      });
      // Beide Beete tragen dieses Jahr eine Familie. Die Tomate MUSS also in
      // eines der beiden — aber Beet B (Kreuzbluetler) ist fuer sie besser.
      const plan = _pfPlan([{ name: 'Tomate', w_m: 0.6, h_m: 0.6, x_m: 0.1, y_m: 1.0 }]);
      const p = plan.plants[0];
      if (!plan._beetfolge) return { ok: false, warum: 'nicht gerechnet' };
      if (p._beet_txt !== 'Beet B') return { ok: false, warum: 'landete in ' + (p._beet_txt || '(keinem Beet)') + ', erwartet Beet B' };
      if (plan._beetfolge.konflikt.length) return { ok: false, warum: 'Konflikt gemeldet, obwohl Beet B fuer Nachtschatten frei ist' };
      return { ok: true, info: 'Beet B gewaehlt (dort stand Kreuzbluetler, nicht Nachtschatten)' };
    },
  },
  {
    name: 'R11 · beide Beete belegt → Konflikt wird benannt, nicht verschwiegen',
    lauf: () => {
      _pfAufbau({
        beete: [
          { label: 'Beet A', x_m: 0,   y_m: 0, w_m: 1.2, h_m: 3 },
          { label: 'Beet B', x_m: 1.4, y_m: 0, w_m: 1.2, h_m: 3 },
        ],
        zwillingPflanzen: [
          { name: 'Tomate', x_m: 0.2, y_m: 0.2, w_m: 0.5, h_m: 0.5 },
          { name: 'Tomate', x_m: 1.6, y_m: 0.2, w_m: 0.5, h_m: 0.5 },
        ],
      });
      const plan = _pfPlan([{ name: 'Tomate', w_m: 0.6, h_m: 0.6, x_m: 0.1, y_m: 1.0 }]);
      if (!plan._beetfolge) return { ok: false, warum: 'nicht gerechnet' };
      const k = plan._beetfolge.konflikt;
      if (!k.length) return { ok: false, warum: 'kein Konflikt gemeldet, obwohl in BEIDEN Beeten dieses Jahr Nachtschatten stand' };
      if (k[0].besser) return { ok: false, warum: 'nennt „' + k[0].besser + '" als besser — es gibt aber kein besseres Beet' };
      if (plan._beetfolge.ok) return { ok: false, warum: 'meldet gleichzeitig ' + plan._beetfolge.ok + ' erfuellte Kulturen' };
      return { ok: true, info: k[0].name + ' in ' + k[0].beet + ', Pause ' + k[0].pause + ' Jahre' };
    },
  },
  {
    name: 'R11 · fruehere Pläne derselben Fläche zaehlen mit',
    lauf: () => {
      _pfAufbau({
        beete: [
          { label: 'Beet A', x_m: 0,   y_m: 0, w_m: 1.2, h_m: 3 },
          { label: 'Beet B', x_m: 1.4, y_m: 0, w_m: 1.2, h_m: 3 },
        ],
        zwillingPflanzen: [],
        // Kein Zwilling-Bestand, aber ein Plan von letztem Jahr: Tomate in A.
        altePlaene: [{
          id: 'plan-alt', created: new Date(new Date().getFullYear() - 1, 4, 1).toISOString(),
          plan: { bed: { width_m: 4, length_m: 3 },
                  plants: [{ name: 'Tomate', x_m: 0.2, y_m: 0.2, w_m: 0.5, h_m: 0.5 }] },
        }],
      });
      const plan = _pfPlan([{ name: 'Tomate', w_m: 0.6, h_m: 0.6, x_m: 0.1, y_m: 1.0 }]);
      if (!plan._beetfolge) return { ok: false, warum: 'nicht gerechnet: ' + (plan._beetfolge_grund || '?') };
      if (!plan._beetfolge.quellen.plaene) return { ok: false, warum: 'der alte Plan wurde nicht gelesen' };
      if (plan.plants[0]._beet_txt === 'Beet A') return { ok: false, warum: 'wieder in Beet A gesetzt' };
      return { ok: true, info: plan._beetfolge.quellen.plaene + ' Eintrag/Eintraege aus alten Plaenen' };
    },
  },
  {
    name: 'R11 · Plan anderer Fläche wird NICHT verwendet (Koordinaten lägen falsch)',
    lauf: () => {
      _pfAufbau({
        beete: [
          { label: 'Beet A', x_m: 0,   y_m: 0, w_m: 1.2, h_m: 3 },
          { label: 'Beet B', x_m: 1.4, y_m: 0, w_m: 1.2, h_m: 3 },
        ],
        zwillingPflanzen: [],
        altePlaene: [{
          id: 'plan-fremd', created: new Date(new Date().getFullYear() - 1, 4, 1).toISOString(),
          plan: { bed: { width_m: 12, length_m: 9 },     // ganz andere Flaeche
                  plants: [{ name: 'Tomate', x_m: 0.2, y_m: 0.2, w_m: 0.5, h_m: 0.5 }] },
        }],
      });
      const plan = _pfPlan([{ name: 'Tomate', w_m: 0.6, h_m: 0.6, x_m: 0.1, y_m: 1.0 }]);
      if (plan._beetfolge) return { ok: false, warum: 'hat gerechnet, obwohl die einzige Quelle eine andere Flaeche ist' };
      if (!plan._beetfolge_grund) return { ok: false, warum: 'kein Grund genannt — „nicht pruefbar" ohne Grund ist eine leere Anzeige' };
      return { ok: true, info: 'null + Grund: ' + plan._beetfolge_grund.slice(0, 48) + '…' };
    },
  },
  {
    name: 'R11 · nur ein Beet → nicht pruefbar, mit Grund',
    lauf: () => {
      _pfAufbau({
        beete: [{ label: 'Beet A', x_m: 0, y_m: 0, w_m: 3.8, h_m: 2.8 }],
        zwillingPflanzen: [{ name: 'Tomate', x_m: 0.2, y_m: 0.2, w_m: 0.5, h_m: 0.5 }],
      });
      const plan = _pfPlan([{ name: 'Tomate', w_m: 0.6, h_m: 0.6, x_m: 0.1, y_m: 1.0 }]);
      if (plan._beetfolge) return { ok: false, warum: 'rechnet einen Beet-Wechsel bei einem einzigen Beet' };
      if (!/ein Beet/.test(plan._beetfolge_grund || '')) return { ok: false, warum: 'Grund passt nicht: ' + plan._beetfolge_grund };
      return { ok: true, info: plan._beetfolge_grund };
    },
  },
  {
    name: 'R11 · gar keine Beete → nicht pruefbar, und der Platzierer laeuft trotzdem',
    lauf: () => {
      _pfAufbau({ beete: [], zwillingPflanzen: [{ name: 'Tomate', x_m: 0.2, y_m: 0.2, w_m: 0.5, h_m: 0.5 }] });
      const plan = _pfPlan([{ name: 'Kohlrabi', w_m: 0.6, h_m: 0.6, x_m: 0.1, y_m: 1.0 }]);
      if (plan._beetfolge) return { ok: false, warum: 'rechnet ohne Beete' };
      const p = plan.plants[0];
      if (!isFinite(p.x_m) || !isFinite(p.y_m)) return { ok: false, warum: 'Pflanze hat keine Koordinaten mehr' };
      if (p._kein_platz) return { ok: false, warum: 'meldet „kein Platz" auf leerer Flaeche' };
      return { ok: true, info: 'ohne Beete gesetzt auf ' + p.x_m + '/' + p.y_m };
    },
  },
  {
    name: 'R11 · unbekannte Familie verhindert nichts (wird als ungeprueft gezaehlt)',
    lauf: () => {
      _pfAufbau({
        beete: [
          { label: 'Beet A', x_m: 0,   y_m: 0, w_m: 1.2, h_m: 3 },
          { label: 'Beet B', x_m: 1.4, y_m: 0, w_m: 1.2, h_m: 3 },
        ],
        zwillingPflanzen: [{ name: 'Tomate', x_m: 0.2, y_m: 0.2, w_m: 0.5, h_m: 0.5 }],
      });
      const plan = _pfPlan([{ name: 'Zzzfantasiekraut', w_m: 0.6, h_m: 0.6, x_m: 0.1, y_m: 1.0 }]);
      const p = plan.plants[0];
      if (!p._beet_txt) return { ok: false, warum: 'ohne bekannte Familie gar nicht ins Beet gesetzt' };
      if (!plan._beetfolge) return { ok: false, warum: 'nicht gerechnet' };
      if (!plan._beetfolge.ungeprueft) return { ok: false, warum: 'nicht als „ungeprueft" gezaehlt — dann behauptet die Anzeige etwas' };
      return { ok: true, info: plan._beetfolge.ungeprueft + ' ohne Familie, trotzdem in ' + p._beet_txt };
    },
  },

  // ── R12 · Nachkultur je Beet (v31.94) ───────────────────────────────────
  {
    name: 'R12 · Nachkultur: Beet wird frei, Vorschlag kommt MIT Ort und Fläche',
    lauf: () => {
      _pfAufbau({
        beete: [{ label: 'Frühbeet', x_m: 0, y_m: 0, w_m: 1.2, h_m: 2 }],
        zwillingPflanzen: [],
      });
      // Kohlrabi ist im Juli abgeerntet — danach bleibt die halbe Saison.
      const plan = _pfPlan([{ name: 'Kohlrabi', w_m: 0.6, h_m: 0.6, x_m: 0.1, y_m: 0.1,
                              sow_date: '2026-04-01', harvest_from: '2026-06-15', harvest_to: '2026-07-10' }]);
      if (!plan._nachkultur) return { ok: false, warum: 'nicht gerechnet: ' + (plan._nachkultur_grund || '?') };
      const b = plan._nachkultur.beete[0];
      if (!b) return { ok: false, warum: 'kein Beet gemeldet, obwohl das Frühbeet im Juli frei wird' };
      if (b.label !== 'Frühbeet') return { ok: false, warum: 'falsches Beet: ' + b.label };
      if (!b.flaeche) return { ok: false, warum: 'keine Fläche genannt — dann ist es wieder nur eine Zeitangabe' };
      // Kreuzbluetler standen dieses Jahr hier — duerfen NICHT vorgeschlagen werden.
      const kreuz = b.vorschlaege.filter(v => /Kreuzbl/.test(v.family));
      if (kreuz.length) return { ok: false, warum: 'schlägt dieselbe Familie vor: ' + kreuz.map(v => v.crop).join(', ') };
      return { ok: true, info: b.label + ' frei, ' + b.flaeche + ' m², ' + b.tage + ' Tage → ' + b.vorschlaege.map(v => v.crop).join(', ') };
    },
  },
  {
    name: 'R12 · Beet-Vorgeschichte schliesst Vorschläge aus (nicht nur der Plan)',
    lauf: () => {
      _pfAufbau({
        beete: [{ label: 'Frühbeet', x_m: 0, y_m: 0, w_m: 1.2, h_m: 2 }],
        // Spinat (Fuchsschwanz) stand dieses Jahr schon hier.
        zwillingPflanzen: [{ name: 'Spinat', x_m: 0.9, y_m: 1.5, w_m: 0.2, h_m: 0.2 }],
      });
      const plan = _pfPlan([{ name: 'Kohlrabi', w_m: 0.6, h_m: 0.6, x_m: 0.1, y_m: 0.1,
                              sow_date: '2026-04-01', harvest_from: '2026-06-15', harvest_to: '2026-07-10' }]);
      if (!plan._nachkultur || !plan._nachkultur.beete.length) return { ok: false, warum: 'nicht gerechnet' };
      const v = plan._nachkultur.beete[0].vorschlaege;
      if (v.some(x => x.crop === 'Spinat')) return { ok: false, warum: 'schlägt Spinat vor, obwohl er dieses Jahr in diesem Beet stand' };
      if (!v.length) return { ok: false, warum: 'gar kein Vorschlag mehr — zu streng' };
      return { ok: true, info: 'ohne Spinat: ' + v.map(x => x.crop).join(', ') };
    },
  },
  {
    name: 'R12 · eine Pflanze ohne Erntedatum → gesagt, nicht geraten',
    lauf: () => {
      _pfAufbau({ beete: [{ label: 'Frühbeet', x_m: 0, y_m: 0, w_m: 1.2, h_m: 2 }], zwillingPflanzen: [] });
      const plan = _pfPlan([
        { name: 'Kohlrabi', w_m: 0.5, h_m: 0.5, x_m: 0.1, y_m: 0.1,
          sow_date: '2026-04-01', harvest_from: '2026-06-15', harvest_to: '2026-07-10' },
        { name: 'Radieschen', w_m: 0.3, h_m: 0.3, x_m: 0.1, y_m: 1.0, sow_date: '2026-04-01' },
      ]);
      if (!plan._nachkultur) return { ok: false, warum: 'nicht gerechnet: ' + (plan._nachkultur_grund || '?') };
      if (plan._nachkultur.beete.length) return { ok: false, warum: 'behauptet ein Freiwerdedatum, obwohl eine Pflanze keines hat' };
      if (!plan._nachkultur.offen.length) return { ok: false, warum: 'sagt gar nichts — dann fehlt die Angabe stillschweigend' };
      return { ok: true, info: plan._nachkultur.offen[0].label + ': ' + plan._nachkultur.offen[0].warum };
    },
  },
  {
    name: 'R12 · späte Ernte → keine Nachkultur behauptet',
    lauf: () => {
      _pfAufbau({ beete: [{ label: 'Frühbeet', x_m: 0, y_m: 0, w_m: 1.2, h_m: 2 }], zwillingPflanzen: [] });
      const plan = _pfPlan([{ name: 'Tomate', w_m: 0.6, h_m: 0.6, x_m: 0.1, y_m: 0.1,
                             sow_date: '2026-04-05', harvest_from: '2026-07-15', harvest_to: '2026-10-10' }]);
      if (plan._nachkultur && plan._nachkultur.beete.length)
        return { ok: false, warum: 'schlägt eine Nachkultur vor, obwohl erst im Oktober geerntet wird' };
      if (!plan._nachkultur_grund && !(plan._nachkultur && plan._nachkultur.offen.length))
        return { ok: false, warum: 'weder Vorschlag noch Grund' };
      return { ok: true, info: plan._nachkultur_grund || 'nichts behauptet' };
    },
  },
  {
    name: 'R12 · Anzeige: die Nachkultur-Zeile steht wirklich in der Plan-Prüfung',
    lauf: () => {
      _pfAufbau({ beete: [{ label: 'Frühbeet', x_m: 0, y_m: 0, w_m: 1.2, h_m: 2 }], zwillingPflanzen: [] });
      const plan = _pfPlan([{ name: 'Kohlrabi', w_m: 0.6, h_m: 0.6, x_m: 0.1, y_m: 0.1,
                             sow_date: '2026-04-01', harvest_from: '2026-06-15', harvest_to: '2026-07-10' }]);
      const html = gsPPrenderPlan(plan, { width: 4, length: 3 });
      if (html.indexOf('Nachkultur') < 0) return { ok: false, warum: 'die Zeile fehlt im gerenderten Plan' };
      const d = document.createElement('div'); d.innerHTML = html;
      const txt = d.textContent || '';
      if (/undefined|NaN|\[object Object\]|Invalid Date/.test(txt))
        return { ok: false, warum: 'Platzhalter im Text: ' + txt.slice(txt.search(/undefined|NaN|\[object|Invalid/), 90) };
      const m = txt.match(/Frühbeet wird am [^—]+/);
      if (!m) return { ok: false, warum: 'kein Freiwerdedatum im Text' };
      return { ok: true, info: m[0].trim() };
    },
  },

  // ── Der Auftragstext an die KI ──────────────────────────────────────────
  // Was im Prompt nicht steht, kann die KI nicht beachten. Und ein Prompt-
  // Baustein, der still '' zurueckgibt, sieht aus wie einer, der funktioniert.
  {
    name: 'Prompt · Beet-Vorgeschichte steht wirklich im Auftragstext',
    lauf: () => {
      _pfAufbau({
        beete: [
          { label: 'Beet A', x_m: 0,   y_m: 0, w_m: 1.2, h_m: 3 },
          { label: 'Beet B', x_m: 1.4, y_m: 0, w_m: 1.2, h_m: 3 },
        ],
        zwillingPflanzen: [{ name: 'Tomate', x_m: 0.2, y_m: 0.2, w_m: 0.5, h_m: 0.5 }],
      });
      const ctx = gsPPbuildUserContext();
      if (!ctx.twin) return { ok: false, warum: 'gsPPbuildUserContext liefert keinen Zwilling' };
      const txt = gsPPtwinBlock(ctx.twin);
      if (!txt) return { ok: false, warum: 'gsPPtwinBlock gibt einen leeren Text zurueck' };
      if (txt.indexOf('BEET-VORGESCHICHTE') < 0) return { ok: false, warum: 'keine Beet-Vorgeschichte im Text' };
      if (txt.indexOf('Nachtschatten') < 0) return { ok: false, warum: 'die Familie aus dem Zwilling fehlt' };
      if (txt.indexOf('Beet B: nichts bekannt') < 0) return { ok: false, warum: 'ein leeres Beet wird nicht als leer benannt' };
      return { ok: true, info: txt.split('\n').filter(l => /Beet [AB]:/.test(l)).join(' | ') };
    },
  },
  {
    name: 'Prompt · gescannter, aber LEERER Garten nennt trotzdem seine Beete',
    lauf: () => {
      _pfAufbau({
        beete: [{ label: 'Hochbeet', x_m: 0, y_m: 0, w_m: 1.2, h_m: 3 }],
        zwillingPflanzen: [],
      });
      const ctx = gsPPbuildUserContext();
      if (!ctx.twin) return { ok: false, warum: 'ohne Pflanzen kein Zwilling im Kontext — die Beete faellen unter den Tisch' };
      const txt = gsPPtwinBlock(ctx.twin);
      if (!txt || txt.indexOf('Hochbeet') < 0) return { ok: false, warum: 'das Beet steht nicht im Auftragstext' };
      return { ok: true, info: 'leerer Garten, Beet im Prompt' };
    },
  },

  // ── Der gute Plan: hier darf NICHTS gemeldet werden ──────────────────────
  {
    name: 'Guter Plan · drei Familien, drei Beete → kein einziger Vorwurf',
    lauf: () => {
      _pfAufbau({
        beete: [
          { label: 'Beet A', x_m: 0,   y_m: 0, w_m: 1.2, h_m: 3 },
          { label: 'Beet B', x_m: 1.4, y_m: 0, w_m: 1.2, h_m: 3 },
          { label: 'Beet C', x_m: 2.8, y_m: 0, w_m: 1.2, h_m: 3 },
        ],
        zwillingPflanzen: [{ name: 'Spinat', x_m: 0.2, y_m: 0.2, w_m: 0.4, h_m: 0.4 }],
      });
      const plan = _pfPlan([
        { name: 'Tomate',     w_m: 0.6, h_m: 0.6, x_m: 0.1, y_m: 1.0 },
        { name: 'Kohlrabi',   w_m: 0.5, h_m: 0.5, x_m: 1.5, y_m: 1.0 },
        { name: 'Buschbohne', w_m: 0.5, h_m: 0.5, x_m: 2.9, y_m: 1.0 },
      ]);
      if (!plan._beetfolge) return { ok: false, warum: 'nicht gerechnet' };
      if (plan._beetfolge.konflikt.length)
        return { ok: false, warum: 'meldet ' + plan._beetfolge.konflikt.length + ' Konflikt(e) in einem sauberen Plan: ' +
                                    plan._beetfolge.konflikt.map(k => k.name + '/' + k.beet).join(', ') };
      if (plan._beetfolge.ok !== 3) return { ok: false, warum: 'nur ' + plan._beetfolge.ok + ' von 3 als erfuellt gezaehlt' };
      if (plan._beete && plan._beete.daneben.length)
        return { ok: false, warum: plan._beete.daneben.join(', ') + ' liegen ausserhalb der Beete' };
      return { ok: true, info: '3 Kulturen, 3 Beete, keine Meldung' };
    },
  },
  {
    name: 'N10 · Jahresvorlage: alle Daten +1 Jahr, Wochen bleiben, gemiedene Familie MARKIERT (nicht entfernt), Original unveraendert, Kalender zeigt das neue Jahr',
    lauf: () => {
      // v33.12 · PLANER-V3 N10. Beide Richtungen: mit cropRotation wird die
      // Familie markiert, ohne cropRotation nichts — und die Vorlage rechnet
      // vom Jahr des PLANS, nicht von heute.
      const alt = localStorage.getItem('gs_garden_plans');
      const orig = JSON.parse(JSON.stringify(window._PF_MUSTER));
      const J = +String(orig.plants[0].sow_date).slice(0, 4);
      const _oeffner = window.gsPPopenSavedPlans;      // wird im finally zurueckgestellt (v33.15)
      try {
        window.sbIsLoggedIn = () => false;            // lokaler Weg, kein Netz
        window.showProfileToast = () => {}; window.gsToast = () => {}; window.gsPPopenSavedPlans = () => {};
        localStorage.setItem('gs_garden_plans', JSON.stringify([
          { id: 'orig-1', created: J + '-03-01T10:00:00.000Z', title: 'Plan vom 01.03. · Sonnenbeet', plan: orig },
          { id: 'orig-2', created: J + '-03-01T10:00:00.000Z', title: 'Ohne Rotation', plan: Object.assign(JSON.parse(JSON.stringify(orig)), { cropRotation: null }) },
        ]));
        const neu = gsPPvorlageNaechstesJahr('orig-1');
        const klagen = [];
        if (!neu || !neu.plan) return { ok: false, warum: 'keine Vorlage angelegt' };
        const tom = neu.plan.plants.find(x => x.name === 'Tomate'), kohl = neu.plan.plants.find(x => x.name === 'Kohlrabi');
        if (!tom || tom.sow_date !== (J + 1) + '-04-05') klagen.push('Tomate sow_date: ' + (tom && tom.sow_date) + ' statt ' + (J + 1) + '-04-05');
        if (!tom || tom.harvest_to !== (J + 1) + '-09-30') klagen.push('Tomate harvest_to nicht versetzt: ' + (tom && tom.harvest_to));
        if (neu.plan.harvest && neu.plan.harvest.first_date !== (J + 1) + '-06-15') klagen.push('harvest.first_date nicht versetzt: ' + neu.plan.harvest.first_date);
        if (JSON.stringify(neu.plan.timeline.map(t => t.week)) !== JSON.stringify(orig.timeline.map(t => t.week))) klagen.push('Zeitleisten-Wochen veraendert');
        if (neu.plan.plants.length !== orig.plants.length) klagen.push('Pflanzen entfernt: ' + neu.plan.plants.length + ' statt ' + orig.plants.length);
        if (!kohl || !kohl._rotation) klagen.push('Kohlrabi (Kreuzbluetler, avoid_next_year) NICHT markiert');
        if (tom && tom._rotation) klagen.push('Tomate faelschlich markiert: ' + tom._rotation);
        if (!neu.plan._vorlageVon || neu.plan._vorlageVon.jahr !== J || neu.plan._vorlageVon.id !== 'orig-1') klagen.push('Herkunft fehlt oder falsch: ' + JSON.stringify(neu.plan._vorlageVon));
        if (!/^Vorlage \d{4} · /.test(neu.title) || neu.title.indexOf(String(J + 1)) < 0) klagen.push('Titel nennt das neue Jahr nicht: ' + neu.title);
        // Original unveraendert
        const nachher = JSON.parse(localStorage.getItem('gs_garden_plans')).find(x => x.id === 'orig-1');
        if (nachher.plan.plants[0].sow_date !== orig.plants[0].sow_date) klagen.push('Original wurde veraendert');
        // Gegenrichtung: ohne cropRotation keine Markierung
        const neu2 = gsPPvorlageNaechstesJahr('orig-2');
        if (!neu2 || neu2.plan.plants.some(x => x._rotation)) klagen.push('ohne cropRotation wurde trotzdem markiert');
        // Kalender: die Vorlage liefert Termine im neuen Jahr (quelle plan)
        const ev = gsPlanEreignisse((J + 1) + '-01-01', (J + 1) + '-12-31').filter(e => /Tomate säen/.test(e.titel) && e.datum === (J + 1) + '-04-05');
        if (!ev.length) klagen.push('Kalender zeigt „Tomate säen" am ' + (J + 1) + '-04-05 nicht');
        // Anzeige: die Herkunftszeile steht im gerenderten Plan
        const html = gsPPrenderPlan(neu.plan, neu.data || {});
        if (!/Vorlage aus/.test(html) || !/Kohlrabi/.test(html.split('pp-vorlage')[1] || '')) klagen.push('gerenderter Plan nennt Herkunft oder markierte Pflanze nicht');
        // Schaltjahr: 29.02. wird 28.02., nicht 01.03.
        if (_gsDatumPlusJahre('2028-02-29', 1) !== '2029-02-28') klagen.push('29.02. → ' + _gsDatumPlusJahre('2028-02-29', 1));
        if (klagen.length) return { ok: false, warum: klagen.join(' · ') };
        return { ok: true, info: 'Vorlage ' + (J + 1) + ': 3 Pflanzen, Daten +1 Jahr, Wochen gleich, Kohlrabi markiert, Tomate nicht · ohne cropRotation 0 Markierungen · Original unveraendert · Kalender und Anzeige zeigen es · 29.02.→28.02.' };
      } finally {
        window.gsPPopenSavedPlans = _oeffner;
        if (alt == null) localStorage.removeItem('gs_garden_plans'); else localStorage.setItem('gs_garden_plans', alt);
      }
    },
  },
  {
    name: 'N4 · Der Plan altert: Vorjahr → Hinweis auf der Kachel, laufendes Jahr → keiner, ohne Datum → keiner (gelesen aus „Meine Plaene")',
    lauf: async () => {
      // v33.15 · PLANER-V3 N4, erster Teil. Drei Plaene nebeneinander in
      // EINEM Fenster — und gelesen wird das gerenderte HTML, nicht das
      // Objekt (v31.90: ein toter Anzeige-Block sieht im Objekt richtig aus).
      const alt = localStorage.getItem('gs_garden_plans');
      const orig = JSON.parse(JSON.stringify(window._PF_MUSTER));
      const jetzt = new Date().getFullYear();
      const mitJahr = (j) => { const c = JSON.parse(JSON.stringify(orig)); c.plants.forEach(x => { ['sow_date','harvest_from','harvest_to'].forEach(k => { if (x[k]) x[k] = j + String(x[k]).slice(4); }); }); if (c.harvest && c.harvest.first_date) c.harvest.first_date = j + String(c.harvest.first_date).slice(4); return c; };
      const ohne = JSON.parse(JSON.stringify(orig)); ohne.plants.forEach(x => { delete x.sow_date; delete x.harvest_from; delete x.harvest_to; }); delete ohne.harvest; delete ohne.timeline;
      try {
        window.sbIsLoggedIn = () => false;            // lokaler Weg, kein Netz
        localStorage.setItem('gs_garden_plans', JSON.stringify([
          { id: 'alt-1',  created: (jetzt - 1) + '-03-01T10:00:00.000Z', title: 'Plan vom Vorjahr',      plan: mitJahr(jetzt - 1) },
          { id: 'jetzt-1', created: jetzt + '-03-01T10:00:00.000Z',      title: 'Plan im laufenden Jahr', plan: mitJahr(jetzt) },
          { id: 'ohne-1', created: jetzt + '-03-01T10:00:00.000Z',       title: 'Plan ohne Datum',        plan: ohne },
        ]));
        await gsPPopenSavedPlans();
        const m = document.getElementById('modal-saved-plans');
        if (!m) return { ok: false, warum: '„Meine Plaene" ging nicht auf' };
        const karten = {};
        m.querySelectorAll('button[onclick^="gsPPloadSavedPlan("]').forEach(b => { const id = (b.getAttribute('onclick').match(/'([^']+)'/) || [])[1]; karten[id] = b.parentElement; });
        const klagen = [];
        ['alt-1', 'jetzt-1', 'ohne-1'].forEach(id => { if (!karten[id]) klagen.push('Kachel ' + id + ' fehlt'); });
        if (klagen.length) return { ok: false, warum: klagen.join(' · ') };
        const txt = (id) => (karten[id].textContent || '').replace(/\s+/g, ' ');
        const hatVorlageKnopf = (id) => !!karten[id].querySelector('button[onclick^="gsPPvorlageNaechstesJahr("]');
        // Vorjahr: Hinweis MIT dem Jahr, und der Weg (📅 Vorlage) steht daneben
        if (!/⏳/.test(txt('alt-1')) || txt('alt-1').indexOf('Plan-Jahr ' + (jetzt - 1) + ' vorbei') < 0) klagen.push('Vorjahres-Plan ohne Hinweis: „' + txt('alt-1').slice(0, 120) + '"');
        if (!hatVorlageKnopf('alt-1')) klagen.push('Vorjahres-Plan hat den 📅-Vorlage-Knopf nicht, auf den der Hinweis zeigt');
        // laufendes Jahr: kein Hinweis
        if (/⏳/.test(txt('jetzt-1'))) klagen.push('Plan im laufenden Jahr traegt den Hinweis: „' + txt('jetzt-1').slice(0, 120) + '"');
        // ohne Datum: kein Hinweis, kein Vorlage-Knopf (kein Jahr → nichts behaupten)
        if (/⏳/.test(txt('ohne-1'))) klagen.push('Plan ohne Datum traegt den Hinweis — ein erfundenes Jahr');
        if (hatVorlageKnopf('ohne-1')) klagen.push('Plan ohne Datum hat einen Vorlage-Knopf');
        // Sichtbar, nicht nur im DOM
        const chip = karten['alt-1'].querySelector('.pp-alt');
        if (chip && !chip.getClientRects().length) klagen.push('Hinweis steht im DOM, ist aber nicht sichtbar');
        if (klagen.length) return { ok: false, warum: klagen.join(' · ') };
        return { ok: true, info: 'Vorjahr ' + (jetzt - 1) + ': „⏳ Plan-Jahr vorbei" + 📅-Knopf · laufendes Jahr: kein Hinweis · ohne Datum: kein Hinweis, kein Knopf' };
      } finally {
        const m2 = document.getElementById('modal-saved-plans'); if (m2) m2.remove();
        if (alt == null) localStorage.removeItem('gs_garden_plans'); else localStorage.setItem('gs_garden_plans', alt);
      }
    },
  },
  // ── (kia) · R5 liest die Ernte in der Form, in der sie GESCHRIEBEN wird ────
  // Brett 2026-12-08-6818: _gsPlanFolge las x.name || x.crop || x.plant. gsErnteAdd, gsHarvestSubmit, die
  // Altbestand-Uebernahme und der Abgleich der Anmeldung schreiben `pflanze` — eine Ernte von Hand hat die
  // Fruchtfolge nie erreicht (gesehen wurde nur, was gsGardenSync.pullAll als `plant` abgelegt hatte).
  // Der eine Leser ist _gsErnteName(e); „?“ und leer sind KEIN Name (_gsErnteNameFehlt).
  {
    name: 'R5 · Fruchtfolge aus dem Ernte-Buch: eine Ernte in der Form von gsErnteAdd zählt — schlecht · gut · Pause · „?“ · Altform, gelesen über _gsErnteName',
    lauf: () => {
      const jahr = new Date().getFullYear();
      // Feld fuer Feld der Eintrag von gsErnteAdd (entry = { id, ts, pflanze, emoji, menge, unit, notes, … })
      const ernte = (pflanze, j) => ({ id: 'kia-' + j + '-' + pflanze, ts: j + '-08-14T10:00:00.000Z', pflanze: pflanze, emoji: '🧺', menge: 1.5, unit: 'kg', notes: null, destination: null, price_chf: null, buyer: null, quality_rating: null, weather: null });
      const rechne = (log, kultur) => {
        _pfAufbau({ beete: [], zwillingPflanzen: [] });               // raeumt gs_plantings, gs_ernte_log, myPlants
        localStorage.setItem('gs_ernte_log', JSON.stringify(log));
        return _pfPlan([{ name: kultur, w_m: 0.6, h_m: 0.6, x_m: 0.1, y_m: 1.0 }]);
      };
      const kurz = f => f === null ? 'null' : JSON.stringify({ ok: f.ok, konflikt: f.konflikt.map(c => c.name + '/' + c.quelle + '/' + c.pause), eintraege: f.eintraege });
      const k = [];
      const echt = window._gsErnteName;
      try {
        // 1 · SCHLECHT: Tomate im Vorjahr geerntet, Tomate geplant → Konflikt, Quelle Ernte — und er steht im HTML
        let plan = rechne([ernte('Tomate', jahr - 1)], 'Tomate'), f = plan._folge;
        if (!f || f.konflikt.length !== 1 || f.konflikt[0].quelle !== 'Ernte' || f.konflikt[0].pause !== 1 || plan.plants[0]._folge_ok !== false)
          k.push('schlecht: Tomate nach Tomaten-Ernte des Vorjahrs ergibt keinen Konflikt (Ernte, Pause 1): ' + kurz(f));
        else {
          const d = document.createElement('div'); d.innerHTML = gsPPrenderPlan(plan, { width: 4, length: 3 });
          const txt = d.textContent || '';
          // Lese-Pruefung Fund 3: das Ernte-Buch nennt kein Beet — der Satz sagt „geerntet“, nie „in deinem Beet“
          if (!/Fruchtfolge/.test(txt) || !/dieselbe Familie hast du vor 1 Jahr geerntet \(Ernte-Buch\)/.test(txt)) k.push('schlecht: die Zeile „Fruchtfolge … hast du vor 1 Jahr geerntet (Ernte-Buch)" fehlt im gerenderten Plan');
          if (/in deinem Beet/.test(txt)) k.push('schlecht: eine Ernte aus dem Ernte-Buch heisst „in deinem Beet" — das Ernte-Buch nennt kein Beet');
          if (plan.plants[0]._folge_txt !== 'Familie vor 1 Jahr geerntet') k.push('schlecht: Chip „' + plan.plants[0]._folge_txt + '" statt „Familie vor 1 Jahr geerntet"');
          if (/undefined|NaN|\[object Object\]/.test(txt)) k.push('Platzhalter im Text');
        }
        // 2 · GUT: dieselbe Ernte, andere Familie → kein Vorwurf, aber GEPRUEFT gegen genau diese eine Ernte
        plan = rechne([ernte('Tomate', jahr - 1)], 'Kohlrabi'); f = plan._folge;
        if (!f || f.konflikt.length || f.ok !== 1 || f.eintraege !== 1) k.push('gut: Kohlrabi nach Tomaten-Ernte: erwartet ok 1, kein Konflikt, 1 Eintrag — ist ' + kurz(f));
        // 3 · GUT: dieselbe Familie, aber vier Jahre her → Pause eingehalten
        plan = rechne([ernte('Tomate', jahr - 4)], 'Tomate'); f = plan._folge;
        if (!f || f.konflikt.length || f.ok !== 1 || plan.plants[0]._folge_txt !== 'Familie zuletzt ' + (jahr - 4)) k.push('gut: Tomate vier Jahre nach der Ernte: erwartet ok mit „Familie zuletzt ' + (jahr - 4) + '" — ist ' + kurz(f) + ' / ' + plan.plants[0]._folge_txt);
        // 4 · NICHT PRUEFBAR: „?“, leer, nur Leerraum sind kein Name — nie ein Konflikt, nie „geprueft gegen N“
        plan = rechne([ernte('?', jahr - 1), ernte('', jahr - 1), ernte('   ', jahr - 1), { id: 'kia-c', ts: (jahr - 1) + '-08-14T10:00:00.000Z', pflanze: '?', plant: '?', menge: 1, unit: 'kg' }], 'Tomate'); f = plan._folge;
        if (f !== null) k.push('nur namenlose Ernten („?", leer): erwartet null (nicht prüfbar), ist ' + kurz(f));
        // 5 · „?“ NEBEN einer echten Ernte: gezaehlt wird nur die mit Namen
        plan = rechne([ernte('?', jahr - 1), ernte('Tomate', jahr - 1)], 'Tomate'); f = plan._folge;
        if (!f || f.konflikt.length !== 1 || f.eintraege !== 1) k.push('„?" neben Tomate: erwartet 1 Konflikt aus 1 Eintrag, ist ' + kurz(f));
        // 6 · ALTFORM bleibt lesbar: so schrieb gsGardenSync.pullAll bis v33.103 (nur `plant`) — nie weniger als vorher
        plan = rechne([{ id: 'kia-alt', ts: (jahr - 1) + '-08-14T10:00:00.000Z', plant: 'Tomate', menge: 1, unit: 'kg' }], 'Tomate'); f = plan._folge;
        if (!f || f.konflikt.length !== 1) k.push('Altform { plant } wird nicht mehr gelesen: ' + kurz(f));
        // 7 · Der Leser IST der Weg (Stellwert, CLAUDE.md §7.1 „wer pruefen will, dass A die Funktion B LIEST …“)
        if (typeof echt !== 'function') k.push('den einen Leser _gsErnteName gibt es nicht');
        else {
          window._gsErnteName = function () { return 'Kohlrabi'; };
          plan = rechne([ernte('Tomate', jahr - 1)], 'Radieschen'); f = plan._folge;
          if (!f || f.konflikt.length !== 1 || f.konflikt[0].family !== 'Kreuzblütler') k.push('_gsPlanFolge liest den Namen nicht über _gsErnteName (Stellwert „Kohlrabi" kam nicht an): ' + kurz(f));
          window._gsErnteName = echt;
          // … und der Auftrag an die KI nennt dieselben Namen (gsPPbuildUserContext → „BISHERIGE ERNTEN“)
          _pfAufbau({ beete: [], zwillingPflanzen: [] });
          localStorage.setItem('gs_ernte_log', JSON.stringify([ernte('Tomate', jahr - 1), ernte('?', jahr - 1), { id: 'kia-alt', ts: (jahr - 1) + '-08-14T10:00:00.000Z', plant: 'Kohlrabi', menge: 1, unit: 'kg' }]));
          const h = gsPPbuildUserContext().harvests;
          if (JSON.stringify(h) !== JSON.stringify(['Tomate', 'Kohlrabi'])) k.push('Auftrag an die KI: erwartet ["Tomate","Kohlrabi"], ist ' + JSON.stringify(h));
        }
        // 8 · Eine Ernte NACH der fruehesten Aussaat des Plans ist kein Vorgaenger: wer erntet, was er geplant hat, bekommt keinen Vorwurf
        _pfAufbau({ beete: [], zwillingPflanzen: [] });
        localStorage.setItem('gs_ernte_log', JSON.stringify([ernte('Tomate', jahr)]));
        plan = _pfPlan([{ name: 'Tomate', w_m: 0.6, h_m: 0.6, x_m: 0.1, y_m: 1.0, sow_date: jahr + '-04-05', harvest_date: jahr + '-08-01' }]); f = plan._folge;
        if (f && f.konflikt.length) k.push('Ernte im Planjahr: ein Vorwurf gegen die eigene Kultur des Plans: ' + kurz(f));
        // 9 · Eine Ernte an einer Pflanze aus „Meine Pflanzen“ (plant_local_id, Form von gsHarvestSubmit) sagt WAS, nicht WO: Hinweis
        plan = rechne([Object.assign(ernte('Tomate', jahr - 1), { plant_local_id: 'p3', species_lat: 'Solanum lycopersicum' })], 'Tomate'); f = plan._folge;
        if (!f || f.konflikt.length !== 0 || f.hinweis.length !== 1) k.push('Ernte aus „Meine Pflanzen“ (plant_local_id): erwartet Hinweis statt Konflikt, ist ' + kurz(f) + (f ? ' / Hinweise ' + f.hinweis.length : ''));
        // 10 · Lese-Pruefung Fund 1: die Grenze ist die frueheste AUSSAAT des Plans, nicht sein Jahr. Tomate im August
        //      geerntet, der Plan beginnt im Oktober DESSELBEN Jahres → Vorgaenger (die erste Fassung verglich nur das Jahr).
        _pfAufbau({ beete: [], zwillingPflanzen: [] });
        localStorage.setItem('gs_ernte_log', JSON.stringify([ernte('Tomate', jahr)]));
        plan = _pfPlan([{ name: 'Tomate', w_m: 0.6, h_m: 0.6, x_m: 0.1, y_m: 1.0, sow_date: jahr + '-10-01' }]); f = plan._folge;
        if (!f || f.konflikt.length !== 1 || f.konflikt[0].pause !== 0) k.push('Ernte im August, Plan ab Oktober desselben Jahres: erwartet 1 Konflikt (Pause 0), ist ' + kurz(f));
        // 11 · … und ein Plan fuer das NAECHSTE Jahr sieht die Ernte von diesem
        _pfAufbau({ beete: [], zwillingPflanzen: [] });
        localStorage.setItem('gs_ernte_log', JSON.stringify([ernte('Tomate', jahr)]));
        plan = _pfPlan([{ name: 'Tomate', w_m: 0.6, h_m: 0.6, x_m: 0.1, y_m: 1.0, sow_date: (jahr + 1) + '-03-15' }]); f = plan._folge;
        if (!f || f.konflikt.length !== 1) k.push('Plan fuer das naechste Jahr: die Ernte von diesem Jahr ist kein Vorgaenger: ' + kurz(f));
        // 12 · Zwei Pflanzen: die FRUEHESTE Aussaat zaehlt (Knoblauch im Oktober vor der Tomate im Mai danach)
        _pfAufbau({ beete: [], zwillingPflanzen: [] });
        localStorage.setItem('gs_ernte_log', JSON.stringify([ernte('Tomate', jahr)]));
        plan = _pfPlan([{ name: 'Tomate', w_m: 0.6, h_m: 0.6, x_m: 0.1, y_m: 1.0, sow_date: (jahr + 1) + '-05-15' }, { name: 'Knoblauch', w_m: 0.3, h_m: 0.3, x_m: 1.5, y_m: 1.0, sow_date: jahr + '-10-01' }]); f = plan._folge;
        if (!f || !f.konflikt.some(c => c.name === 'Tomate')) k.push('Knoblauch im Oktober, Tomate im Mai danach: die Tomaten-Ernte vom August fehlt als Vorgaenger: ' + kurz(f));
        // 13 · Fund 3: eine Ernte an einer Pflanze aus „Meine Pflanzen“ von vor vier Jahren ist kein Hinweis mehr
        plan = rechne([Object.assign(ernte('Tomate', jahr - 4), { plant_local_id: 'p3' })], 'Tomate'); f = plan._folge;
        if (f && (f.hinweis.length || f.konflikt.length)) k.push('Ernte von vor vier Jahren an einer Pflanze (plant_local_id): erwartet weder Hinweis noch Konflikt, ist ' + kurz(f) + ' / Hinweise ' + f.hinweis.length);
      } finally {
        if (typeof echt === 'function') window._gsErnteName = echt;
        localStorage.removeItem('gs_ernte_log');
      }
      return k.length ? { ok: false, warum: k.join(' · ') } : { ok: true, info: 'Ernte von Hand → Konflikt (HTML) · andere Familie ok · 4 Jahre ok · „?"/leer nicht prüfbar · Altform lesbar · über _gsErnteName · KI-Auftrag ohne „?" · eigene Ernte des Plans kein Vorgänger · Grenze = früheste Aussaat (Oktober, nächstes Jahr, zwei Pflanzen) · plant_local_id nur Hinweis, nach der Pause keiner' };
    },
  },
  {
    name: 'Guter Plan · Musterplan aus _seed.js loest keinen Fehlalarm aus',
    lauf: () => {
      _pfAufbau({ beete: [], zwillingPflanzen: [] });
      localStorage.removeItem('gs_plantings');
      // (kia) Brett 6818: der gute Plan faehrt MIT der Ernte der Beispieldaten (Tomate vor drei Tagen) — eine Ernte aus dem
      // Planjahr darf keinen Vorwurf gegen die Tomate des Plans ausloesen. Bis hierher loeschte der Fall das Ernte-Buch.
      localStorage.setItem('gs_ernte_log', JSON.stringify([{ id: 'e1', pflanze: 'Tomate', emoji: '🍅', menge: 420, unit: 'g', ts: new Date(Date.now() - 3 * 864e5).toISOString() }]));
      window.myPlants = [];
      const plan = JSON.parse(JSON.stringify(window._PF_MUSTER));
      _gsSanitizePlannerPlan(plan, { width: 4, length: 3 });   // (kw) FR-6: die Flaeche aus dem Formular, wie _gsPlanAufbereiten sie reicht
      _gsPlanPruefwerk(plan, { width: 4, length: 3 });
      const klagen = [];
      if (plan._aussaat && plan._aussaat.falsch && plan._aussaat.falsch.length) klagen.push('Aussaat: ' + plan._aussaat.falsch.map(f => f.name).join(','));
      if (plan._dauer && plan._dauer.kurz.length) klagen.push('Standdauer: ' + plan._dauer.kurz.map(f => f.name).join(','));
      if (plan._folge && plan._folge.konflikt.length) klagen.push('Fruchtfolge: ' + plan._folge.konflikt.map(f => f.name).join(','));
      if (plan._ohnePlatz && plan._ohnePlatz.length) klagen.push('Platz: ' + plan._ohnePlatz.join(','));
      return klagen.length ? { ok: false, warum: 'Fehlalarm — ' + klagen.join(' · ') } : { ok: true, info: 'kein Fehlalarm' };
    },
  },

  // ── Die Anzeige ─────────────────────────────────────────────────────────
  // v31.90 hat es teuer gezeigt: ein Anzeige-Block kann tot sein, ohne dass
  // irgendetwas einen Fehler meldet — die Karte sah nur unveraendert aus.
  // Also wird hier das gerenderte HTML gelesen, nicht der Zustand im Objekt.
  {
    name: 'Anzeige · die Beet-Wechsel-Zeile steht wirklich in der Plan-Prüfung',
    lauf: () => {
      _pfAufbau({
        beete: [
          { label: 'Beet A', x_m: 0,   y_m: 0, w_m: 1.2, h_m: 3 },
          { label: 'Beet B', x_m: 1.4, y_m: 0, w_m: 1.2, h_m: 3 },
        ],
        zwillingPflanzen: [
          { name: 'Tomate', x_m: 0.2, y_m: 0.2, w_m: 0.4, h_m: 0.4 },
          { name: 'Tomate', x_m: 1.6, y_m: 0.2, w_m: 0.4, h_m: 0.4 },
        ],
      });
      const plan = _pfPlan([{ name: 'Tomate', w_m: 0.6, h_m: 0.6, x_m: 0.1, y_m: 1.0 }]);
      const html = gsPPrenderPlan(plan, { width: 4, length: 3 });
      if (html.indexOf('Beet-Wechsel') < 0) return { ok: false, warum: 'die Zeile fehlt im gerenderten Plan' };
      if (html.indexOf('Nachtschatten') < 0) return { ok: false, warum: 'die Familie wird nicht genannt' };
      const d = document.createElement('div'); d.innerHTML = html;
      const txt = d.textContent || '';
      if (/undefined|NaN|\[object Object\]/.test(txt)) return { ok: false, warum: 'Platzhalter im Text: ' + txt.slice(txt.search(/undefined|NaN|\[object/), 90) };
      // Und die Begruendung an der Pflanze selbst.
      if (!(plan.plants[0]._warum || []).some(w => /Beet [AB]/.test(w)))
        return { ok: false, warum: 'die Pflanze sagt nicht, in welchem Beet sie liegt' };
      return { ok: true, info: (plan.plants[0]._warum || []).filter(w => /Beet/.test(w)).join(' · ') };
    },
  },
  {
    name: 'Anzeige · guter Plan zeigt die Verteilung, nicht einen Vorwurf',
    lauf: () => {
      _pfAufbau({
        beete: [
          { label: 'Beet A', x_m: 0,   y_m: 0, w_m: 1.2, h_m: 3 },
          { label: 'Beet B', x_m: 1.4, y_m: 0, w_m: 1.2, h_m: 3 },
          { label: 'Beet C', x_m: 2.8, y_m: 0, w_m: 1.2, h_m: 3 },
        ],
        zwillingPflanzen: [{ name: 'Spinat', x_m: 0.2, y_m: 0.2, w_m: 0.4, h_m: 0.4 }],
      });
      const plan = _pfPlan([
        { name: 'Tomate',     w_m: 0.6, h_m: 0.6, x_m: 0.1, y_m: 1.0 },
        { name: 'Kohlrabi',   w_m: 0.5, h_m: 0.5, x_m: 1.5, y_m: 1.0 },
        { name: 'Buschbohne', w_m: 0.5, h_m: 0.5, x_m: 2.9, y_m: 1.0 },
      ]);
      const html = gsPPrenderPlan(plan, { width: 4, length: 3 });
      if (html.indexOf('Verteilung') < 0) return { ok: false, warum: 'die Verteilung auf die Beete wird nicht gezeigt' };
      const d = document.createElement('div'); d.innerHTML = html;
      const txt = d.textContent || '';
      const m = txt.match(/Verteilung[^.]*\./);
      if (/undefined|NaN/.test(txt)) return { ok: false, warum: 'Platzhalter im Text' };
      return { ok: true, info: m ? m[0].trim() : 'gefunden' };
    },
  },

  // ── v31.97 · Das Urteil über der Tafel ──────────────────────────────────
  {
    name: 'Urteil · die Zählung stimmt mit den Zeilen überein',
    lauf: () => {
      _pfAufbau({
        beete: [
          { label: 'Beet A', x_m: 0,   y_m: 0, w_m: 1.2, h_m: 3 },
          { label: 'Beet B', x_m: 1.4, y_m: 0, w_m: 1.2, h_m: 3 },
        ],
        zwillingPflanzen: [
          { name: 'Tomate', x_m: 0.2, y_m: 0.2, w_m: 0.4, h_m: 0.4 },
          { name: 'Tomate', x_m: 1.6, y_m: 0.2, w_m: 0.4, h_m: 0.4 },
        ],
      });
      const plan = _pfPlan([{ name: 'Tomate', w_m: 0.6, h_m: 0.6, x_m: 0.1, y_m: 1.0 }]);
      const d = document.createElement('div');
      d.innerHTML = gsPPrenderPlan(plan, { width: 4, length: 3 });
      const summe = d.querySelector('.gs-pk-summe');
      if (!summe) return { ok: false, warum: 'kein Urteil über der Tafel' };
      const zeilen = d.querySelectorAll('.gs-pk-zeile');
      if (!zeilen.length) return { ok: false, warum: 'keine Zeilen' };
      const txt = summe.textContent || '';
      const zahl = re => { const m = txt.match(re); return m ? Number(m[1]) : 0; };
      const summiert = zahl(/(\d+) Hinweis/) + zahl(/(\d+) bestanden/) + zahl(/(\d+) nicht prüfbar/);
      if (summiert !== zeilen.length)
        return { ok: false, warum: 'Urteil zählt ' + summiert + ', die Tafel hat ' + zeilen.length + ' Zeilen — „' + txt.trim() + '"' };
      if (zahl(/(\d+) Hinweis/) < 1) return { ok: false, warum: 'kein Hinweis gezählt, obwohl ein Fruchtfolge-Konflikt vorliegt' };
      return { ok: true, info: txt.trim() + ' · ' + zeilen.length + ' Zeilen' };
    },
  },
  {
    name: 'Urteil · Hinweise stehen ÜBER dem Bestandenen',
    lauf: () => {
      _pfAufbau({
        beete: [
          { label: 'Beet A', x_m: 0,   y_m: 0, w_m: 1.2, h_m: 3 },
          { label: 'Beet B', x_m: 1.4, y_m: 0, w_m: 1.2, h_m: 3 },
        ],
        zwillingPflanzen: [
          { name: 'Tomate', x_m: 0.2, y_m: 0.2, w_m: 0.4, h_m: 0.4 },
          { name: 'Tomate', x_m: 1.6, y_m: 0.2, w_m: 0.4, h_m: 0.4 },
        ],
      });
      const plan = _pfPlan([{ name: 'Tomate', w_m: 0.6, h_m: 0.6, x_m: 0.1, y_m: 1.0 }]);
      const d = document.createElement('div');
      d.innerHTML = gsPPrenderPlan(plan, { width: 4, length: 3 });
      const marken = [...d.querySelectorAll('.gs-pk-zeile .gs-pk-marke')].map(e => (e.textContent || '').trim());
      const rang = { '⚠': 0, '✓': 1, '–': 2 };
      for (let i = 1; i < marken.length; i++) {
        const a = rang[marken[i - 1]], b = rang[marken[i]];
        if (a !== undefined && b !== undefined && a > b)
          return { ok: false, warum: 'falsche Reihenfolge bei ' + (i + 1) + ': ' + marken.join(' ') };
      }
      if (!marken.length) return { ok: false, warum: 'keine Marken gefunden' };
      return { ok: true, info: marken.join(' ') };
    },
  },

  // ── Die Drei-Zustaende-Regel, ueber alle Regeln hinweg ───────────────────
  {
    name: 'Drei Zustände · ohne Daten ist jede Regel null, nie {} oder 0',
    lauf: () => {
      _pfAufbau({ beete: [], zwillingPflanzen: [] });
      window._gsPPagroCache = null;              // keine Agronomie-Referenz
      window._gsKonfliktMap = null;              // keine Mischkultur-Matrix
      localStorage.removeItem('gs_seed_inventory');
      localStorage.removeItem('gs_plantings');
      localStorage.removeItem('gs_ernte_log');
      window.myPlants = [];
      const plan = _pfPlan([{ name: 'Tomate', w_m: 0.6, h_m: 0.6, x_m: 0.1, y_m: 1.0 }], true);
      const muessenNull = ['_aussaat', '_dauer', '_folge', '_beetfolge', '_nachkultur'];
      const falsch = muessenNull.filter(k => plan[k] !== null && plan[k] !== undefined);
      return falsch.length
        ? { ok: false, warum: falsch.map(k => k + ' = ' + JSON.stringify(plan[k]).slice(0, 60)).join(' · ') + ' — ohne Daten muss das null sein' }
        : { ok: true, info: muessenNull.join(', ') + ' alle null' };
    },
  },

  // ── R10 · Wasser (v32.60, OEKOSYSTEM-V1.md §11 Idee 24) ─────────────────
  // `totalPrecip14` ist eine VORHERSAGE (forecast_days=14) — die Anzeige nannte
  // sie bis v32.59 „gemessener Regen". Jetzt: Prognose fuer die naechsten
  // 7 Tage UND Messung aus dem Wetterdienst-Geraet, beides benannt; ohne
  // Geraet „kein gemessener Wert"; ohne Vorhersage keine Bilanz, aber die
  // Messung. Guter Fall (reicht) und schlechter (bleibt an dir).
  {
    name: 'R10 · Wasser: Vorhersage (7 Tage) und Messung (Wetterdienst) getrennt benannt — ohne Gerät „kein gemessener Wert"',
    lauf: () => {
      window._gsPP = window._gsPP || {};
      const echtWeather = _gsPP.weather;
      const geraete = [];
      try {
        _gsPP.weather = { daily: { precip: [2, 0, 4, 0, 0, 6, 0, 10, 10, 10, 10, 10, 10, 10] }, totalPrecip14: 72 };
        const plan = _pfPlan([{ name: 'Tomate', w_m: 0.6, h_m: 0.6, x_m: 0.1, y_m: 1.0 }], true);
        plan.plants[0].water_l_per_week = 20;
        _gsPlanWasser(plan, { width: 4, length: 3 });   // Beet 4 × 3 = 12 m²
        const w = plan._wasser;
        if (!w || !w.prognose || w.prognose.mm !== 12 || w.prognose.l !== 144 || w.prognose.tage !== 7) return { ok: false, warum: 'Prognose: ' + JSON.stringify(w && w.prognose) + ' (erwartet 12 mm → 144 l, 7 Tage — NICHT 72/2 aus 14 Tagen)' };
        if (w.gemessen !== null) return { ok: false, warum: 'ohne Wetterdienst-Gerät steht ein gemessener Wert: ' + JSON.stringify(w.gemessen) };
        if (w.zusatz !== 0) return { ok: false, warum: '20 l Bedarf gegen 144 l Regen → zusatz ' + w.zusatz };
        const d = document.createElement('div'); d.innerHTML = gsPPrenderPlan(plan, { width: 4, length: 3 });
        let t = d.textContent;
        if (!/Vorhersage f\u00fcr die n\u00e4chsten 7 Tage \(12 mm auf 12 m/.test(t)) return { ok: false, warum: 'die Anzeige nennt die Vorhersage nicht: ' + (t.match(/Wasser.{0,200}/) || [''])[0] };
        if (!/Kein gemessener Wert/.test(t)) return { ok: false, warum: 'ohne Gerät fehlt „Kein gemessener Wert": ' + (t.match(/Wasser.{0,200}/) || [''])[0] };
        if (/gemessene Regen \(/.test(t)) return { ok: false, warum: 'die Vorhersage heisst noch „gemessener Regen"' };
        // Wetterdienst-Geraet mit 7 mm in den letzten 7 Tagen
        const g = gsGeraetAnlegen({ kind: 'weather', name: 'Wetterdienst · Prüfstand' }); geraete.push(g.id);
        [3, 4].forEach((mm, i) => gsMesswertEintragen(g.id, 'rain', mm, new Date(Date.now() - (2 + i) * 864e5).toISOString()));
        gsMesswertEintragen(g.id, 'rain', 50, new Date(Date.now() - 9 * 864e5).toISOString());   // aelter als 7 Tage: zaehlt nicht
        plan.plants[0].water_l_per_week = 200;   // schlechter Fall: 200 l Bedarf
        _gsPlanWasser(plan, { width: 4, length: 3 });
        const w2 = plan._wasser;
        if (!w2.gemessen || w2.gemessen.mm !== 7 || w2.gemessen.l !== 84 || !/Prüfstand/.test(w2.gemessen.geraet)) return { ok: false, warum: 'gemessen: ' + JSON.stringify(w2.gemessen) + ' (erwartet 7 mm → 84 l, ohne den 9 Tage alten Wert)' };
        if (w2.zusatz !== 56) return { ok: false, warum: '200 − 144 = 56 l bleiben an dir, gerechnet: ' + w2.zusatz };
        d.innerHTML = gsPPrenderPlan(plan, { width: 4, length: 3 }); t = d.textContent;
        if (!/56 l bleiben an dir/.test(t) || !/Gemessen in den letzten 7 Tagen: 7 mm \(Wetterdienst/.test(t)) return { ok: false, warum: 'Anzeige schlechter Fall: ' + (t.match(/Wasser.{0,260}/) || [''])[0] };
        // ohne Vorhersage, mit Messung: keine Bilanz, aber die Messung
        _gsPP.weather = null; _gsPlanWasser(plan, { width: 4, length: 3 });
        const w3 = plan._wasser;
        if (!w3 || w3.prognose !== null || w3.zusatz !== null || !w3.gemessen) return { ok: false, warum: 'ohne Vorhersage: ' + JSON.stringify(w3) };
        d.innerHTML = gsPPrenderPlan(plan, { width: 4, length: 3 }); t = d.textContent;
        if (!/Keine Vorhersage im Zwischenspeicher/.test(t)) return { ok: false, warum: 'ohne Vorhersage fehlt der Hinweis' };
        return { ok: true, info: 'Prognose 12 mm → 144 l (7 Tage, nicht 72/2) · ohne Gerät „kein gemessener Wert" · mit Gerät 7 mm → 84 l, 9 Tage alter Wert zählt nicht · 200 l Bedarf → 56 l bleiben · ohne Vorhersage keine Bilanz, Messung bleibt' };
      } finally {
        _gsPP.weather = echtWeather;
        geraete.forEach(id => gsGeraetLoeschen(id));
      }
    },
  },
  {
    // (kw) FR-6: der Garten-Zwilling gehoert zur Flaeche, fuer die der Plan bestellt wurde (Formular, data), nicht zum Beet, das
    // die KI zurueckgibt. Gemessen am Kopf 37d4bcf: Formular 3 × 2 m, Zwilling 4 × 3 m, KI-Beet 4 × 3 m — der Platzierer setzte
    // die Tomate nach den Beeten des Zwillings (Beet-Fruchtfolge gerechnet), obwohl der Auftrag den Zwilling (R4) ausliess.
    name: 'FR-6 · der Zwilling gehört zur Fläche aus dem Formular, nicht zum Beet der KI ((kw))',
    lauf: () => {
      _pfAufbau({
        beete: [
          { label: 'Beet A', x_m: 0,   y_m: 0, w_m: 1.2, h_m: 3 },
          { label: 'Beet B', x_m: 1.4, y_m: 0, w_m: 1.2, h_m: 3 },
          { label: 'Beet C', x_m: 2.8, y_m: 0, w_m: 1.2, h_m: 3 },
        ],
        zwillingPflanzen: [{ name: 'Tomate', x_m: 0.2, y_m: 0.2, w_m: 0.5, h_m: 0.5 }],
      });
      const mach = (data, bett) => {
        const plan = { summary: 'Prüfstand', bed: bett || { width_m: 4, length_m: 3 },
          plants: [{ name: 'Tomate', latin: '', count: 1, w_m: 0.6, h_m: 0.6, x_m: 0.1, y_m: 1.0, light: '' }] };
        _gsSanitizePlannerPlan(plan, data);
        return plan;
      };
      const klagen = [];
      if (mach({ width: 3, length: 2 })._beetgeo) klagen.push('Formular 3 × 2 m, KI-Beet 4 × 3 m: die Beete des Zwillings (4 × 3 m) wurden benutzt');
      if (mach({ width: 4, length: 3, _twinPasst: false })._beetgeo) klagen.push('data._twinPasst = false (gsPPrun): die Beete des Zwillings wurden benutzt');
      if (mach({ width: 4, length: 3, _usedDefaults: ['Breite 3 m (Standard)'] })._beetgeo) klagen.push('Vorgabe-Masse (#360 N7) zählen als Fläche des Zwillings');
      if (mach(undefined)._beetgeo) klagen.push('ohne Formular-Daten entscheidet das Beet der KI');
      if (mach({ width: 4, length: 3, _twinPasst: true }, { width_m: 3, length_m: 2 })._beetgeo) klagen.push('KI-Beet 3 × 2 m: die Koordinaten des Zwillings (4 × 3 m) wurden auf ein anderes Rechteck gelegt');
      // Gegenrichtung: Formular = Zwilling = KI-Beet — die Beete gelten (R11 rechnet)
      const eigen = mach({ width: 4, length: 3 }), flag = mach({ width: 4, length: 3, _twinPasst: true });
      if (!eigen._beetgeo) klagen.push('Gegenrichtung: Formular 4 × 3 m = Zwilling — die Beete wurden nicht benutzt (' + (eigen._beetfolge_grund || '?') + ')');
      if (!flag._beetgeo) klagen.push('Gegenrichtung: data._twinPasst = true — die Beete wurden nicht benutzt');
      if (klagen.length) return { ok: false, warum: klagen.join(' · ') };
      return { ok: true, info: 'Formular 3 × 2 · _twinPasst=false · Vorgabe-Masse · ohne Daten · anderes KI-Beet: keine Beete des Zwillings · Formular = Zwilling = KI-Beet: ' + eigen._beetgeo.beete.length + ' Beete des Zwillings gelten, Beet-Fruchtfolge gerechnet' };
    },
  },
  // ══ v33.136 · PLANER V4 — der Code plant, die KI verfeinert (docs/PLANER-V4.md) ════════════════════
  // Jeder Fall stellt den Tag selbst (_heute): was „jetzt waechst", haengt sonst am Kalender des Rechners.
  {
    name: 'V4 · Wunschleser: Mengen, Verbote mit Liste, Allergie, Ziele, Personen, Mundart und drei Sprachen — und was er nicht kennt, sagt er',
    lauf: () => {
      const f = [], p = (w, x, t) => { const W = gsP4Wunsch(w, x); const e = t(W); if (e) f.push('„' + w + ' | ' + x + '": ' + e); };
      p('10 Tomaten, drei Zucchini und viel Salat', '', W => W.muss.Tomate.n !== 10 || W.muss.Zucchini.n !== 3 || !(W.muss.Salat.w > 1) ? JSON.stringify(W.muss) : '');
      p('keine Tomaten, Gurken und Kürbis, dafür Karotten', '', W => !W.nicht.Tomate || !W.nicht.Gurke || !W.nicht['Kürbis'] || !W.muss.Karotte || W.muss.Gurke ? JSON.stringify([W.muss, W.nicht]) : '');
      p('ohne Kürbis, viel Salat', '', W => !W.nicht['Kürbis'] || !W.muss.Salat || W.nicht.Salat ? JSON.stringify([W.muss, W.nicht]) : '');
      p('Kräuter', 'Allergie gegen Sellerie, zwei Kinder und ein Hund', W => W.gruppen[0] !== 'kraeuter' || W.nicht.Sellerie !== 'Allergie' || !W.ziele.kinder || !W.ziele.tiere ? JSON.stringify(W) : '');
      p('Rüebli und Randen für 4 Personen', '', W => !W.muss.Karotte || !W.muss.Randen || W.personen !== 4 ? JSON.stringify(W) : '');
      p('des tomates et des carottes, sans courgettes', '', W => !W.muss.Tomate || !W.muss.Karotte || !W.nicht.Zucchini ? JSON.stringify([W.muss, W.nicht]) : '');
      p('pomodori, niente zucchine', '', W => !W.muss.Tomate || !W.nicht.Zucchini ? JSON.stringify([W.muss, W.nicht]) : '');
      p('Tomaten und ein Trampolin', '', W => W.offen.indexOf('Trampolin') < 0 ? 'Trampolin nicht als offen genannt' : '');
      p('constructor __proto__ toString', '', W => Object.keys(W.muss).length ? JSON.stringify(W.muss) : '');
      return { ok: !f.length, warum: f.join(' · '), info: '9 Sätze' };
    },
  },
  {
    name: 'V4 · 240 Pläne (Grösse × Form × Licht × Jahreszeit × Wunsch): alles im Beet, nichts übereinander, Abstände nie gestaucht, keine Gegenspieler unter 50 cm, jeder Termin im Fenster',
    lauf: () => {
      const f = [], mass = [[0.8, 1.2], [1.2, 3], [2, 2], [4, 3], [8, 6]], formen = ['Rechteck', 'L-Form', 'rund', 'Dreieck'], tage = [['winter', new Date(2026, 11, 22)], ['spring', new Date(2027, 3, 10)], ['summer', new Date(2027, 6, 20)], ['autumn', new Date(2027, 8, 20)]], w = ['', '6 Tomaten, viel Salat, Karotten, Bohnen, Zwiebeln, Erbsen, Kartoffeln, Kürbis', 'Kräuter und Beeren, bienenfreundlich'];
      let n = 0, leer = 0, pfl = 0;
      mass.forEach(m => formen.forEach(fo => tage.forEach(t => w.forEach((wu, wi) => {
        n++; const li = ['full_sun', 'part_sun', 'shade'][n % 3], d = { width: m[0], length: m[1], shape: fo, light: li, soil: {}, level: 'medium', season: t[0], wishes: wu, extra: '', _heute: t[1] }, wo = m.join('×') + ' ' + fo + ' ' + t[0] + ' ' + li + ' w' + wi + ': ';
        const plan = gsP4Plan(d), P = plan.plants, muss = plan._W.muss; if (!P.length) { leer++; return; }
        P.forEach((p, i) => { pfl++; const k = _gsP4K(p.name), a = p.count * k.a * k.r;
          if (p.x_m < -0.02 || p.y_m < -0.02 || p.x_m + p.w_m > m[0] + 0.03 || p.y_m + p.h_m > m[1] + 0.03) f.push(wo + p.name + ' ragt aus der Fläche');
          if (!plan.beds.some(b => p.x_m >= b.x - 0.02 && p.y_m >= b.y - 0.02 && p.x_m + p.w_m <= b.x + b.w + 0.03 && p.y_m + p.h_m <= b.y + b.h + 0.03)) f.push(wo + p.name + ' steht auf dem Weg');
          if (a > p.w_m * p.h_m * 1.12 + 0.02 && Math.min(p.w_m, p.h_m) >= Math.min(k.a, k.r)) f.push(wo + p.count + '× ' + p.name + ' brauchen ' + a.toFixed(2) + ' m², haben ' + (p.w_m * p.h_m).toFixed(2));
          const fe = _gsP4Fenster(k, _gsP4Zeitraum(t[0], t[1]), _gsP4Klima(d)); if (!fe.ok || p.plant_date < _gsDayKey(t[1])) f.push(wo + p.name + ' am ' + p.plant_date + ' ausserhalb des Fensters');
          (p.folge || []).forEach(x => { if (x.family === p.family) f.push(wo + x.name + ' folgt auf dieselbe Familie'); if (x.rolle === 'vor' ? x.harvest_to > p.plant_date : x.plant_date < p.harvest_to) f.push(wo + x.name + ' überschneidet sich mit ' + p.name); });
          for (let j = i + 1; j < P.length; j++) { const q = P[j]; if (Math.min(p.x_m + p.w_m, q.x_m + q.w_m) - Math.max(p.x_m, q.x_m) > 0.03 && Math.min(p.y_m + p.h_m, q.y_m + q.h_m) - Math.max(p.y_m, q.y_m) > 0.03) f.push(wo + p.name + ' liegt auf ' + q.name);
            if (gsP4Paar(k, _gsP4K(q.name)) < 0 && _gsAbstand(p, q) < 0.48 && !(muss[p.name] && muss[q.name]) && !(plan._C.gewollt(k) && plan._C.gewollt(_gsP4K(q.name)))) f.push(wo + p.name + ' neben Gegenspieler ' + q.name); } });
        if (plan.rechenkern !== 4 || !_gsP4Sauber(plan)) f.push(wo + 'der Platzierer nimmt den Plan nicht an');
      }))));
      if (n !== 240) f.push('nur ' + n + ' Pläne'); if (leer > 60) f.push(leer + ' leere Pläne');
      return { ok: !f.length, warum: f.length + ' Verstösse: ' + f.slice(0, 5).join(' · '), info: n + ' Pläne, ' + pfl + ' Felder, ' + leer + ' leer (nichts passt)' };
    },
  },
  {
    name: 'V4 · Jahreszeit: im Juli keine Tomate mehr (mit Grund), im Frühling keine vor den Eisheiligen, auf 1500 m später, im Gewächshaus früher',
    lauf: () => {
      const f = [], P = o => gsP4Plan(Object.assign({ width: 4, length: 3, shape: 'Rechteck', light: 'full_sun', soil: {}, level: 'medium', season: 'spring', wishes: 'Tomaten', extra: '', _heute: new Date(2027, 2, 10) }, o)), t = p => (p.plants.filter(x => x.name === 'Tomate')[0] || {}).plant_date;
      const j = P({ season: 'summer', _heute: new Date(2027, 6, 20) }), w = j.wish_check.filter(x => x.t === 'Tomate')[0];
      if (t(j)) f.push('Tomate im Juli gesetzt'); if (!w || w.z !== 'nein' || !/Zeitfenster/.test(w.g)) f.push('kein Grund genannt: ' + JSON.stringify(w));
      const n = t(P({})), h = t(P({ weather: { hoehe: 1500, lat: 46.5, lon: 8 } })), g = t(P({ greenhouse: true }));
      if (!(n >= '2027-05-10')) f.push('Tomate schon am ' + n); if (!(h > n)) f.push('1500 m: ' + h + ' nicht später als ' + n); if (!(g < n)) f.push('Glas: ' + g + ' nicht früher als ' + n);
      return { ok: !f.length, warum: f.join(' · '), info: 'Mittelland ' + n + ' · 1500 m ' + h + ' · Glas ' + g };
    },
  },
  {
    name: 'V4 · Einschränkungen gelten auch für Vor- und Nachkultur: Hund → kein Lauchgewächs, Allergie → nirgends, „nur Beeren" → nur Beeren; ausdrücklich Gewünschtes bleibt und wird gewarnt',
    lauf: () => {
      const f = [], P = (w, x) => gsP4Plan({ width: 5, length: 4, shape: 'Rechteck', light: 'full_sun', soil: {}, level: 'medium', season: 'winter', wishes: w, extra: x, _heute: new Date(2026, 11, 22) }), alle = p => p.plants.reduce((l, q) => l.concat([q.name], (q.folge || []).map(z => z.name)), []);
      const h = alle(P('viel Ertrag', 'Hund')).filter(n => _gsP4Hat(_gsP4K(n), 'T')); if (h.length) f.push('mit Hund: ' + h);
      const a = alle(P('Salat', 'Allergie gegen Sellerie und Karotten')).filter(n => /Sellerie|Karotte/.test(n)); if (a.length) f.push('trotz Allergie: ' + a);
      const b = P('nur Beeren', '').plants.map(q => q.name).filter(n => GS_P4_GRUPPEN.beeren.k.indexOf(n) < 0); if (b.length) f.push('nur Beeren: ' + b);
      const z = P('Zwiebeln', 'wir haben eine Katze'), wz = z.wish_check.filter(x => /Hund und Katze/.test(x.t))[0]; if (!z.plants.some(q => q.name === 'Zwiebel')) f.push('gewünschte Zwiebel fehlt'); if (!wz || wz.z !== 'teil' || !/giftig/.test(wz.g)) f.push('keine Warnung: ' + JSON.stringify(wz));
      return { ok: !f.length, warum: f.join(' · ') };
    },
  },
  {
    name: 'V4 · Masse: 0,8 m bleiben 0,8 m; „20 Zucchini" auf 6 m² werden gekürzt UND gesagt; derselbe Auftrag ergibt denselben Plan; Hohes steht nördlich vom Niedrigen',
    lauf: () => {
      const f = [], D = o => Object.assign({ width: 3, length: 2, shape: 'Rechteck', light: 'full_sun', soil: {}, level: 'medium', season: 'winter', wishes: '', extra: '', _heute: new Date(2026, 11, 22) }, o);
      const k = gsP4Plan(D({ width: 0.8, length: 1.2, wishes: 'Basilikum' })); _gsPlanAufbereiten(k, D({ width: 0.8, length: 1.2 })); if (k.bed.width_m !== 0.8 || k.plants.some(p => p.x_m + p.w_m > 0.83)) f.push('0,8 m wurden zu ' + k.bed.width_m);
      const z = gsP4Plan(D({ wishes: '20 Zucchini' })), w = z.wish_check.filter(x => /Zucchini/.test(x.t))[0], n = z.plants.reduce((s, p) => s + (p.name === 'Zucchini' ? p.count : 0), 0); if (n < 3 || n > 8) f.push(n + ' Zucchini auf 6 m²'); if (!w || w.z !== 'teil' || w.g.indexOf(n + ' statt 20') < 0) f.push('nicht gesagt: ' + JSON.stringify(w));
      const s = x => JSON.stringify(x.plants); if (s(gsP4Plan(D({ wishes: 'Tomaten, Salat' }))) !== s(gsP4Plan(D({ wishes: 'Tomaten, Salat' })))) f.push('zweimal gerechnet, zwei Pläne');
      ['oben', 'unten'].forEach(nord => { const p = gsP4Plan(D({ width: 1.2, length: 4, nord: nord, wishes: '3 Tomaten, Salat, Radieschen', extra: '' })), y = m => { const l = p.plants.filter(q => q.name === m); return l.length ? l.reduce((a, q) => a + q.y_m + q.h_m / 2, 0) / l.length : null; }, t = y('Tomate'), sa = y('Salat'); if (t == null || sa == null) f.push('Nord ' + nord + ': Kultur fehlt'); else if (nord === 'oben' ? t > sa : t < sa) f.push('Nord ' + nord + ': Tomate bei y ' + t.toFixed(1) + ', Salat bei ' + sa.toFixed(1)); });
      return { ok: !f.length, warum: f.join(' · '), info: n + ' statt 20 Zucchini' };
    },
  },
  {
    name: 'V4 · KI: ein guter Vorschlag kommt hinein; Unbekanntes, Verbotenes und Unzeitiges wird abgelehnt mit Grund; Masse und Termine der KI liest niemand; eine abgeschnittene Antwort zählt',
    lauf: () => {
      const f = [], d = { width: 4, length: 3, shape: 'Rechteck', light: 'full_sun', soil: {}, level: 'medium', season: 'summer', wishes: 'etwas Schönes, Dahabohne', extra: 'ohne Fenchel', _heute: new Date(2027, 6, 20) }, e = gsP4Plan(d);
      const ki = { plants: [{ name: 'Pak Choi', sorte: 'Joi Choi <img src=x onerror=1>', note: 'wächst schnell', x_m: 99, count: 5000, sow_date: '1999-01-01' }, { name: 'Tomate' }, { name: 'Fenchel' }, { name: 'Mondbeere' }], tips: ['Tipp'], wunsch_extra: { muss: ['Mangold', 'Tomate'], nicht: ['Spinat'] }, summary: 'gut' };
      const p = _gsP4KiEinarbeiten(e, ki, d), pc = p.plants.filter(q => q.name === 'Pak Choi')[0], rj = p.ki.rejected.map(x => x.name);
      if (!pc) f.push('Pak Choi fehlt'); else { if (pc.x_m > 4 || pc.count > 200 || pc.plant_date < '2027') f.push('Zahlen der KI übernommen'); if (/[<>]/.test(pc.variety)) f.push('Auszeichnung in der Sorte'); }
      if (p.plants.some(q => /Tomate|Fenchel|Mondbeere/.test(q.name))) f.push('Abgelehntes steht im Plan'); ['Tomate', 'Fenchel', 'Mondbeere'].forEach(n => { if (rj.indexOf(n) < 0) f.push(n + ' nicht als abgelehnt genannt'); });
      if (!p.ki.rejected.every(x => x.grund)) f.push('Ablehnung ohne Grund');
      const ab = _gsP4Lesen('```json\n{"plants":[{"name":"Salat","note":"gut"},{"name":"Kohlrabi","no'); if (!ab || !ab.plants || ab.plants[0].name !== 'Salat') f.push('abgeschnittene Antwort verworfen'); if (_gsP4Lesen('Tut mir leid.') !== null) f.push('Fliesstext gelesen');
      return { ok: !f.length, warum: f.join(' · '), info: 'abgelehnt: ' + rj.join(', ') };
    },
  },
  // ── Garten in 3D, Garten-Gedaechtnis, Sensoren (docs/GARTEN-3D.md) ──
  {
    name: 'G1 · das 3D-Modell enthält genau die Pflanzungen dieses Gartens: Platz aus dem Feld oder der Notiz, sonst „geschätzt"; nach jedem Speichern neu; Giftiges und Abgelaufenes heisst nie erntereif',
    lauf: async () => {
      const f = [], alt = { g: gardens, p: plantings }, tag = n => _gsDayKey(new Date(Date.now() + n * 864e5));
      try {
        gardens = [{ id: 'a', name: 'A', width: 6, length: 4 }, { id: 'b', name: 'B', width: 2, length: 1 }];
        const P = (id, g, name, x) => Object.assign({ id, gardenId: g, name, variety: '', count: 4, date: tag(-60), tasks: {} }, x || {});
        plantings = [P('1', 'a', 'Tomate', { x_m: 1, y_m: 2, w_m: 1, h_m: 0.8 }), P('2', 'a', 'Salat', { notes: 'Aus KI-Plan · Position 3.2/2.6 m · Abstand 30 cm' }), P('3', 'a', 'Karotte'), P('4', 'a', 'Petersilie', { variety: 'Conium maculatum' }), P('5', 'a', 'Radieschen', { date: tag(-200), harvest_from: tag(-160), harvest_to: tag(-140) }), P('6', 'b', 'Basilikum')];
        const m = gsGartenModell(gardens[0]), v = id => m.plants.find(p => p.id === id);
        if (m.plants.map(p => p.id).sort().join('') !== '12345') f.push('falsche Pflanzen: ' + m.plants.map(p => p.id)); if (v('1').x_m !== 1 || v('1').y_m !== 2 || v('1').geschaetzt) f.push('gespeicherter Platz: ' + JSON.stringify([v('1').x_m, v('1').y_m])); if (v('2').x_m !== 3.2 || v('2').y_m !== 2.6 || v('2').geschaetzt) f.push('Platz aus der Notiz'); if (!v('3').geschaetzt || m.geschaetzt !== 3) f.push('geschätzt: ' + m.geschaetzt);
        if (!v('4').keineErnte || v('1').keineErnte) f.push('Giftiges mit Ernte'); { const e = window._gsPflanzeGiftig; window._gsPflanzeGiftig = () => null; const n = gsGartenModell(gardens[0]).plants.find(p => p.id === '1').keineErnte; window._gsPflanzeGiftig = e; if (!n) f.push('nicht prüfbar, trotzdem Ernte'); } if (!v('5').vorbei) f.push('Abgelaufenes nicht vorbei'); m.plants.forEach(p => { if (!(p.x_m >= 0 && p.y_m >= 0 && p.x_m + p.w_m <= 6.01 && p.y_m + p.h_m <= 4.01 && p.w_m > 0.04)) f.push(p.name + ' liegt draussen'); });
        const B = _gsSimBesetzung(m); if (B.liste.length !== 5 || _gsTage(B.start, m.heute) < 10) f.push('Besetzung: ' + B.liste.length); const s1 = _gsG3Signatur(m); plantings.push(P('7', 'a', 'Zucchini')); if (_gsG3Signatur(gsGartenModell(gardens[0])) === s1) f.push('Bild gilt nach neuer Pflanze weiter'); if (gsGartenModell(gardens[0]).plants.length !== 6) f.push('neue Pflanze fehlt');
        if (gsGartenModell({ id: 'leer', name: 'L' }).masse !== false) f.push('ohne Masse als bekannt'); return { ok: !f.length, warum: f.join(' · '), info: '5 von 6 im Garten A, 3 geschätzt' };
      } finally { gardens = alt.g; plantings = alt.p; }
    },
  },
  {
    name: 'G2 · Einrichten: hingestellt wird gespeichert, bei vollem Speicher kommt der alte Stand zurück; Fremdes in Haus und Umriss wird gesiebt, eine feindliche Garten-Id läuft nicht',
    lauf: async () => {
      const f = [], alt = { g: gardens, p: plantings, si: localStorage.setItem };
      try {
        gardens = [{ id: "x');window.__pwned=1;('", name: '<img src=x onerror="window.__pwned=1">', width: 4, length: 3, dinge: [{ id: 'q"', art: 'haus', x_m: -5, y_m: 'NaN', w_m: 999, h_m: 2 }, { art: 'constructor', x_m: 1 }, null, { art: '__proto__' }], umriss: [[0, 0], ['x', 1], [2, 2]], nord: 'constructor' }]; plantings = [{ id: 'p1', gardenId: gardens[0].id, name: 'Salat', count: 3, date: _gsDayKey(), tasks: {} }];
        const d = gsGartenDinge(gardens[0]); if (d.length !== 1 || d[0].w !== 30 || d[0].y !== 0) f.push('Dinge: ' + JSON.stringify(d)); if (_gsUmrissSicher(gardens[0].umriss) !== null) f.push('Umriss mit Text angenommen'); if (gsGartenModell(gardens[0]).bed.nord !== 'oben') f.push('Norden aus der Prototypkette');
        const h = document.createElement('div'); h.innerHTML = _gsG3Karte(gardens[0]); document.body.appendChild(h); const echt = window.gsGarten3D; let id = null; window.gsGarten3D = x => { id = x; }; h.querySelector('.gs-g3').click(); window.gsGarten3D = echt; await new Promise(r => setTimeout(r, 250)); h.remove(); if (window.__pwned) f.push('Fremdtext lief'); if (id !== gardens[0].id) f.push('Karte öffnet den falschen Garten');
        gardens[0].id = 'g'; plantings[0].gardenId = 'g'; if (!_gsPflanzungSetzen('p1', { x_m: 1.5, y_m: 0.5, w_m: 1, h_m: 0.3 }) || JSON.parse(localStorage.getItem('gs_plantings'))[0].x_m !== 1.5) f.push('Platz nicht gespeichert'); if (!_gsGartenSetzen('g', g => { g.nord = 'links'; }) || JSON.parse(localStorage.getItem('gs_gardens'))[0].nord !== 'links') f.push('Norden nicht gespeichert');
        localStorage.setItem = function () { return false; }; const a = _gsPflanzungSetzen('p1', { x_m: 9 }), b = _gsGartenSetzen('g', g => { g.nord = 'rechts'; g.neu = 1; }); localStorage.setItem = alt.si; if (a !== false || b !== false || plantings[0].x_m !== 1.5 || gardens[0].nord !== 'links' || 'neu' in gardens[0]) f.push('voller Speicher: ' + JSON.stringify([a, b, plantings[0].x_m, gardens[0].nord]));
        return { ok: !f.length, warum: f.join(' · '), info: 'Dinge gesiebt, Platz und Norden gespeichert' };
      } finally { localStorage.setItem = alt.si; gardens = alt.g; plantings = alt.p; saveGardenData(); }
    },
  },
  {
    name: 'G3 · die Ansicht: steht auf heute, Haus und Baum werfen Schatten in die Sonnenstunden, Verschieben und Hinstellen landen am Garten, eine Aufgabe lässt sich im Modell erledigen',
    lauf: async () => {
      const f = [], alt = { g: gardens, p: plantings }, warte = ms => new Promise(r => setTimeout(r, ms));
      try {
        gardens = [{ id: 'g', name: 'Test', kind: 'gewaechshaus', width: 4, length: 3, nord: 'oben', dinge: [{ id: 'h', art: 'haus', x_m: 0, y_m: 3.2, w_m: 5, h_m: 3, hoch_m: 6 }] }]; plantings = [{ id: 'g3p', gardenId: 'g', name: 'Tomate', count: 4, date: _gsDayKey(new Date(Date.now() - 50 * 864e5)), x_m: 0.2, y_m: 0.2, w_m: 1.2, h_m: 1, tasks: { water: { active: true, intervalDays: 2, lastDone: new Date(Date.now() - 6 * 864e5).toISOString() } } }];
        const m = gsGartenModell(gardens[0]), soll = gsGetDueTasks().filter(t => t.days <= 0 && t.plant.gardenId === 'g').length; if (!soll || (m.faellig.g3p || []).length !== soll) f.push('fällig: ' + soll + ' / ' + (m.faellig.g3p || []).length);
        gsGarten3D('g'); for (let i = 0; i < 60 && !window._gsSim; i++) await warte(100); const s = window._gsSim; if (!s) return { ok: false, warum: 'Ansicht ging nicht auf' }; const t = document.getElementById('gs-sim-tag').textContent; if (!/^Heute · /.test(t) || Math.round(s.zustand.d) !== m.tag && Math.round(s.zustand.d) !== s.modell.tag) f.push('nicht heute: ' + t);
        if (!s.zustand.hoch.some(b => b.hoch === 6)) f.push('Haus fehlt in den Sonnenstunden'); s.bauTun('neu:baum'); if ((JSON.parse(localStorage.getItem('gs_gardens'))[0].dinge || []).length !== 2) f.push('Baum nicht gespeichert'); s.bauTun('weg'); if (JSON.parse(localStorage.getItem('gs_gardens'))[0].dinge.length !== 1) f.push('Baum nicht entfernt');
        s.waehleBau({ e: s.besetzung.liste[0] }); s.bauTun('dreh'); const p = JSON.parse(localStorage.getItem('gs_plantings'))[0]; if (p.w_m !== 1 || p.h_m !== 1.2) f.push('Drehen: ' + p.w_m + '×' + p.h_m);
        s.bauTun('fertig'); const n0 = (plantings[0].diary || []).length; gsGarten3DTun('g3p', 'water'); if ((plantings[0].diary || []).length !== n0 + 1) f.push('Giessen steht nicht im Verlauf'); if ((s.modell.faellig.g3p || []).some(x => x.key === 'water')) f.push('Aufgabe bleibt im Modell'); gsSimZu(); if (window._gsSim) f.push('nicht aufgeräumt');
        return { ok: !f.length, warum: f.join(' · '), info: t };
      } finally { gsSimZu(); gardens = alt.g; plantings = alt.p; saveGardenData(); }
    },
  },
  {
    name: 'G4 · Schatten vom Haus: im Süden wird es dahinter schattig, im Norden nicht, ohne bekannte Himmelsrichtung keine Aussage — und der Planer setzt Sonnenhungriges nicht hinein',
    lauf: async () => {
      const f = [], g = (y, nord) => ({ id: 'g', width: 6, length: 4, nord, dinge: [{ art: 'haus', x_m: -1, y_m: y, w_m: 8, h_m: 3, hoch_m: 16 }] }), n = z => z.filter(q => q.kind === 'Schatten').length;
      const sued = gsGartenSchatten(g(4.1, 'oben')), nord = gsGartenSchatten(g(-3.1, 'oben')); if (!n(sued) || n(nord) >= n(sued)) f.push('Süd ' + n(sued) + ' / Nord ' + n(nord)); if (gsGartenSchatten(g(4.1, '')).length) f.push('ohne Norden behauptet'); const u = sued.filter(q => q.kind === 'Schatten').reduce((a, q) => a + q.y_m, 0) / Math.max(1, n(sued)); if (!(u > 2)) f.push('Schatten auf der falschen Seite: y ' + u);
      const D = { width: 6, length: 4, light: 'full_sun', soil: { type: 'loam' }, wishes: '6 Tomaten, viel Salat', extra: '', season: 'summer', level: 'medium', nord: 'oben', _heute: new Date(2026, 4, 10) }, pl = gsP4Plan(Object.assign({ zonen: sued }, D)), im = pl.plants.filter(p => p.name === 'Tomate' && _gsP4Zone(sued, { x: p.x_m, y: p.y_m, w: p.w_m, h: p.h_m }) === 'Schatten'); if (!pl.plants.some(p => p.name === 'Tomate')) f.push('keine Tomate'); if (im.length) f.push('Tomate im Hausschatten');
      return { ok: !f.length, warum: f.join(' · '), info: 'Schattenfelder Süd ' + n(sued) + ', Nord ' + n(nord) };
    },
  },
  {
    name: 'G5 · Sensoren beantworten Feuchte, Licht und pH — nur mit genug plausiblen Werten, mit Quelle und Alter, nie über eine Angabe von Hand und nie aus einem anderen Garten',
    lauf: async () => {
      const f = [], alt = { d: localStorage.getItem('gs_geraete'), m: localStorage.getItem('gs_messwerte'), g: gardens, p: plantings, tw: localStorage.getItem('gs_garden_twin'), w: window.gsPPfetchWeather };
      try {
        localStorage.removeItem('gs_garden_twin'); window.gsPPfetchWeather = async () => {}; const jetzt = Date.now(), w = (gid, metric, h, wert, q) => ({ geraet_id: gid, metric, wert, ts: new Date(jetzt - h * 36e5).toISOString(), quality: q == null ? 2 : q }); gardens = [{ id: 'g', name: 'G', width: 4, length: 3, light: 'shade', soil: 'loam' }, { id: 'h', name: 'H', width: 4, length: 3 }]; plantings = [];
        const setz = l => { localStorage.setItem('gs_geraete', JSON.stringify([{ id: 's1', kind: 'gs_soil', name: 'Stab', garden_id: 'g', status: 'active' }, { id: 's2', kind: 'gs_soil', name: 'Fremd', garden_id: 'h', status: 'active' }, { id: 'w', kind: 'weather', name: 'W', garden_id: 'g', status: 'active' }])); localStorage.setItem('gs_messwerte', JSON.stringify(l.sort((a, b) => a.ts < b.ts ? -1 : 1))); };
        setz([1, 2, 3, 4].map(h => w('s1', 'soil_moisture', h, 10))); if (Object.keys(gsGartenSensorAngaben(gardens[0])).length) f.push('vier Werte reichen als Aussage'); setz([1, 30, 60, 90].map(h => w('s1', 'soil_moisture', h, 10))); if (Object.keys(gsGartenSensorAngaben(gardens[0])).length) f.push('vier Tage mit je einem Wert reichen'); setz(Array.from({ length: 20 }, (_, i) => w('s1', 'soil_moisture', i / 20, 10))); if (Object.keys(gsGartenSensorAngaben(gardens[0])).length) f.push('eine Stunde reicht als Aussage');
        const l = []; for (let h = 1; h < 120; h++) { l.push(w('s1', 'soil_moisture', h, 12), w('s2', 'soil_moisture', h, 90), w('w', 'soil_moisture', h, 90)); l.push(w('s1', 'soil_moisture', h + 0.3, 99, 1), w('s1', 'soil_moisture', h + 0.6, 99, 0)); const st = new Date(jetzt - h * 36e5).getHours(); l.push(w('s1', 'light', h, st >= 9 && st < 17 ? 60000 : 500)); } l.push(w('s1', 'ph', 30, 5.4)); setz(l);
        const a = gsGartenSensorAngaben(gardens[0]); if ((a['pp-soil-moisture'] || {}).wert !== 'dry' || (a['pp-light'] || {}).wert !== 'full_sun' || (a['pp-soil-ph'] || {}).wert !== 'acid') f.push('Aussagen: ' + JSON.stringify(a)); if (!/^Sensor · Stab · /.test((a['pp-soil-moisture'] || {}).quelle || '')) f.push('Quelle fehlt');
        openGardenAI(); const v = i => document.getElementById(i).value; if (v('pp-light') !== 'full_sun' || v('pp-soil-moisture') !== 'dry' || v('pp-soil-ph') !== 'acid') f.push('nicht eingesetzt: ' + [v('pp-light'), v('pp-soil-moisture'), v('pp-soil-ph')]); if (!/Sensor · Stab/.test(document.getElementById('pp-weiss').textContent)) f.push('Quelle steht nicht da');
        const e = document.getElementById('pp-light'); e.value = 'part_sun'; e.dispatchEvent(new Event('change', { bubbles: true })); _gsPPliveRechnen(); gsPPgoStep(3); const L = _gsPPweissListe().find(x => x.name === 'Licht'); if (v('pp-light') !== 'part_sun' || L.quelle !== 'von dir' || /Sonne/.test(L.wert) && /h/.test(L.wert)) f.push('Hand gilt nicht: ' + JSON.stringify(L)); gsPPvorlageNehmen(1, { leise: true, fuerGarten: true }); if (v('pp-soil-moisture') !== 'wet' || v('pp-soil-ph') !== 'unknown') f.push('Garten H: ' + v('pp-soil-moisture') + ', ' + v('pp-soil-ph'));
        return { ok: !f.length, warum: f.join(' · '), info: a['pp-soil-moisture'].text + ', ' + a['pp-light'].text + ', ' + a['pp-soil-ph'].text };
      } finally { closeModal('modal-planner-pro'); window.gsPPfetchWeather = alt.w; gardens = alt.g; plantings = alt.p; [['gs_geraete', alt.d], ['gs_messwerte', alt.m], ['gs_garden_twin', alt.tw]].forEach(x => x[1] == null ? localStorage.removeItem(x[0]) : localStorage.setItem(x[0], x[1])); }
    },
  },
  {
    name: 'G6 · Garten-Gedächtnis: einmal eingegeben, beim nächsten Öffnen da — am richtigen Garten, nichts Angenommenes; der Entwurf rechnet beim Tippen mit; der Plan kommt mit Platz und Terminen in den Garten',
    lauf: async () => {
      const f = [], alt = { g: gardens, p: plantings, tw: localStorage.getItem('gs_garden_twin'), w: window.gsPPfetchWeather, a: window.gsPPloadAgronomy, c: window.gsConfirmModal, si: localStorage.setItem, o: window.gsGarten3D }, warte = ms => new Promise(r => setTimeout(r, ms));
      try {
        localStorage.removeItem('gs_garden_twin'); window.gsPPfetchWeather = async () => {}; window.gsPPloadAgronomy = async () => {}; window.gsConfirmModal = async () => true; let offen = 0; window.gsGarten3D = () => { offen++; }; gardens = [{ id: 'g', name: 'G', width: 5, length: 3, light: 'full_sun', soil: 'loam' }, { id: 'h', name: 'H', width: 2, length: 2, light: 'shade', soil: 'clay' }]; plantings = [];
        const v = i => document.getElementById(i).value, s = (i, w) => { const e = document.getElementById(i); e.value = w; e.dispatchEvent(new Event('input', { bubbles: true })); e.dispatchEvent(new Event('change', { bubbles: true })); };
        openGardenAI(); s('pp-nord', 'links'); s('pp-soil-ph', 'neutral'); s('pp-personen', '4'); s('pp-extra', 'ohne Kürbis'); s('pp-wishes', 'Salat'); await warte(700); const e1 = document.getElementById('pp-vorschau').textContent; s('pp-wishes', '12 Fenchel, Salat'); await warte(700); const e2 = document.getElementById('pp-vorschau').textContent; if (!/Sorten · \d+ Pflanzen/.test(e1) || !/Fenchel/.test(e2) || e1 === e2) f.push('Entwurf folgt nicht: ' + e2.slice(-80));
        await gsPPrun({ ohneKi: true }); const g = JSON.parse(localStorage.getItem('gs_gardens'))[0]; if (g.nord !== 'links' || g.ph !== 'neutral' || !g.planer || g.planer.personen !== 4 || g.planer.wunsch !== '12 Fenchel, Salat') f.push('nicht gemerkt: ' + JSON.stringify(g)); if ('feucht' in g) f.push('Angenommenes gemerkt');
        ['pp-nord', 'pp-soil-ph', 'pp-personen', 'pp-extra', 'pp-wishes'].forEach(i => { document.getElementById(i).value = i === 'pp-personen' ? '0' : i === 'pp-nord' ? 'oben' : i === 'pp-soil-ph' ? 'unknown' : ''; }); openGardenAI(); if ([v('pp-nord'), v('pp-soil-ph'), v('pp-personen'), v('pp-extra'), v('pp-wishes')].join('|') !== 'links|neutral|4|ohne Kürbis|12 Fenchel, Salat') f.push('nicht wieder da: ' + [v('pp-nord'), v('pp-soil-ph'), v('pp-personen'), v('pp-wishes')].join('|'));
        gsPPvorlageNehmen(1, { leise: true, fuerGarten: true }); if (v('pp-nord') !== 'oben' || v('pp-soil-ph') !== 'unknown') f.push('Angaben von G bei H'); gsPPvorlageNehmen(0, { leise: true, fuerGarten: true }); await gsPPrun({ ohneKi: true }); const pl = _gsPP.plan.plants.reduce((s, x) => s + 1 + (x.folge || []).length, 0);
        localStorage.setItem = function () { return false; }; await gsPPalles(); localStorage.setItem = alt.si; if (plantings.length || offen) f.push('voller Speicher legt an: ' + plantings.length); await gsPPalles(); if (plantings.length !== pl || offen !== 1) f.push('angelegt ' + plantings.length + ' von ' + pl); const q = plantings[0], w = _gsPP.plan.plants[0]; if (q.x_m !== w.x_m || q.y_m !== w.y_m || q.plant_date !== w.plant_date || q.gardenId !== 'g') f.push('Platz: ' + JSON.stringify(q)); if (!_gsPflanzungLage(q) || _gsPflanzungLage(Object.assign({}, q, { gardenId: 'h' }))) f.push('Platz nach Umzug'); await gsPPalles(); if (plantings.length !== pl) f.push('zweimal angelegt');
        plantings = plantings.filter((x, i) => i % 3 === 0); openGardenAI(); await gsPPrun({ ohneKi: true }); const da = _gsPP.plan.plants.filter(p => p.existing), neu = _gsPP.plan.plants.filter(p => !p.existing); if (!da.length || !neu.length) f.push('Bestand ' + da.length + ', neu ' + neu.length); neu.forEach(n => da.forEach(d => { if (n.x_m < d.x_m + d.w_m - 0.02 && n.x_m + n.w_m > d.x_m + 0.02 && n.y_m < d.y_m + d.h_m - 0.02 && n.y_m + n.h_m > d.y_m + 0.02) f.push(n.name + ' liegt auf ' + d.name); })); gsPPgoStep(4); gsPPbestand(false); await gsPPrun({ ohneKi: true }); if (_gsPP.plan.plants.some(p => p.existing)) f.push('Haken aus wirkt nicht');
        return { ok: !f.length, warum: Array.from(new Set(f)).slice(0, 6).join(' · '), info: pl + ' Einträge gepflanzt, danach ' + neu.length + ' neue um ' + da.length + ' herum' };
      } finally { localStorage.setItem = alt.si; window.gsConfirmModal = alt.c; window.gsGarten3D = alt.o; window.gsPPfetchWeather = alt.w; window.gsPPloadAgronomy = alt.a; closeModal('modal-planner-pro'); gardens = alt.g; plantings = alt.p; saveGardenData(); if (alt.tw) localStorage.setItem('gs_garden_twin', alt.tw); }
    },
  },
  {
    name: 'G7 · Datenlinie: Lage, Haus, Norden und Planer-Angaben überleben den Weg durch die Cloud; ein Kontowechsel während der Rückfrage legt nichts an; Abmelden räumt Modell, Bilder und Entwurf; an den Messwerten ändert sich nichts',
    lauf: async () => {
      const f = [], K = ['gs_gardens', 'gs_plantings', 'gs_messwerte', 'gs_geraete', 'gs_sb_uid', 'gs_garden_twin'], alt = {}, a = { l: window.sbIsLoggedIn, c: window.gsConfirmModal, o: window.gsGarten3D, w: window.gsPPfetchWeather, s: window.gsPPloadAgronomy }; K.forEach(k => { alt[k] = localStorage.getItem(k); });
      try {
        localStorage.removeItem('gs_garden_twin'); window.gsPPfetchWeather = async () => {}; window.gsPPloadAgronomy = async () => {}; window.gsGarten3D = () => {}; localStorage.setItem('gs_sb_uid', 'uid-A'); window.sbIsLoggedIn = () => !!localStorage.getItem('gs_sb_uid');   // frühere Fälle lassen die Anmeldung abgelaufen zurück
        const G = { id: 'g', name: 'G', width: 4, length: 3, light: 'full_sun', soil: 'loam', nord: 'links', form: 'L-Form', ph: 'acid', feucht: 'moist', umriss: [[0, 0], [4, 0], [4, 3], [0, 3]], dinge: [{ id: 'd1', art: 'haus', x_m: -5, y_m: 0, w_m: 4, h_m: 3, hoch_m: 5 }], planer: { personen: 3, level: 'medium', extra: 'ohne Kürbis', wunsch: 'Salat', ts: 5 } }, P = { id: 'x1', gardenId: 'g', name: 'Salat', count: 3, date: '2026-05-01', platz_in: 'g', x_m: 1.25, y_m: 0.5, w_m: 1, h_m: 0.3, plant_date: '2026-05-10', harvest_from: '2026-07-01', harvest_to: '2026-07-20', tasks: {} };
        const reise = x => JSON.parse(JSON.stringify(x)); _gsListeEinspielen('gs_gardens', [reise(G)]); _gsListeEinspielen('gs_plantings', [reise(P)]); const lg = JSON.parse(localStorage.getItem('gs_gardens')).find(x => x.id === 'g'), lp = JSON.parse(localStorage.getItem('gs_plantings')).find(x => x.id === 'x1');
        Object.keys(G).forEach(k => { if (JSON.stringify(lg[k]) !== JSON.stringify(G[k])) f.push('Garten verliert ' + k); }); Object.keys(P).forEach(k => { if (JSON.stringify(lp[k]) !== JSON.stringify(P[k])) f.push('Pflanzung verliert ' + k); });
        gardens = [reise(G)]; plantings = []; saveGardenData(); const mess = localStorage.getItem('gs_messwerte'), ger = localStorage.getItem('gs_geraete'); openGardenAI(); await gsPPrun({ ohneKi: true }); let ja; const frage = () => { ja = null; window.gsConfirmModal = () => new Promise(r => { ja = r; }); const w = gsPPalles(); if (!ja) throw new Error('keine Rückfrage: ' + JSON.stringify([!!_gsPP.plan, _gsPP.plan && _gsPP.plan.plants.length, _gsPP.gartenId, gardens.length, document.getElementById('pp-plan-result').innerText.slice(0, 120)])); return w; };
        let w = frage(); localStorage.setItem('gs_sb_uid', 'uid-B'); ja(true); await w; if (plantings.length) f.push('Plan von A bei B: ' + plantings.length); localStorage.setItem('gs_sb_uid', 'uid-A'); w = frage(); localStorage.removeItem('gs_sb_uid'); ja(true); await w; if (plantings.length) f.push('Plan von A nach dem Abmelden'); localStorage.setItem('gs_sb_uid', 'uid-A'); w = frage(); ja(true); await w; if (!plantings.length) f.push('ohne Wechsel nichts angelegt');
        gsGartenModell(gardens[0]); gsGartenSensorAngaben(gardens[0]); if (localStorage.getItem('gs_messwerte') !== mess || localStorage.getItem('gs_geraete') !== ger) f.push('Messwerte oder Geräte verändert');
        _gsG3Bilder.g = { sig: 'x', url: 'data:,A' }; _gsPP.live = {}; const i = document.getElementById('pp-plan-result'); i.innerHTML = 'Plan von A'; const src = String(gsOnLogout), teil = src.slice(src.indexOf('try { gsSimZu(); _gsG3Bilder'), src.indexOf('// Dasselbe für den Scanner')); if (!/_gsG3Bilder = \{\}/.test(teil)) f.push('Abmelden räumt nicht'); else { (0, eval)(teil.slice(0, teil.indexOf('catch(_){}') + 10)); if (Object.keys(_gsG3Bilder).length || _gsPP.live || _gsPP.plan || _gsPP.gartenId || i.innerHTML) f.push('Rest nach dem Abmelden'); }
        return { ok: !f.length, warum: f.join(' · '), info: Object.keys(G).length + '+' + Object.keys(P).length + ' Felder reisen' };
      } finally { window.sbIsLoggedIn = a.l; window.gsConfirmModal = a.c; window.gsGarten3D = a.o; window.gsPPfetchWeather = a.w; window.gsPPloadAgronomy = a.s; closeModal('modal-planner-pro'); K.forEach(k => alt[k] == null ? localStorage.removeItem(k) : localStorage.setItem(k, alt[k])); gardens = JSON.parse(alt.gs_gardens || '[]'); plantings = JSON.parse(alt.gs_plantings || '[]'); }
    },
  },
  // ── Teil 4 (23.12.2026): Termine, Wuensche, Mengen, Fruchtfolge, Form — jede Regel mit gutem und schlechtem Fall ──
  {
    name: 'T1 · Zeit: die vorgewählte Jahreszeit passt an jedem Tag des Jahres; nie „säen" für Vorgezogenes; Ernte nie vor dem Pflanzen; Sommer- und Winterzeit stimmen',
    lauf: () => {
      const f = [], soll = m => m < 2 || m > 10 ? 'winter' : m < 5 ? 'spring' : m < 8 ? 'summer' : 'autumn'; let n = 0;
      for (let i = 0; i < 365; i++) { const d = new Date(2027, 0, 1 + i), s = _gsP4SaisonJetzt(d), z = _gsP4Zeitraum(s, d); n++; if (z.bis < d) f.push(_gsDayKey(d) + ' ' + s + ': Zeitraum vorbei'); }
      [['spring', new Date(2027, 1, 20)], ['summer', new Date(2027, 5, 10)], ['autumn', new Date(2027, 7, 20)]].forEach(x => { const p = gsP4Plan({ width: 5, length: 4, light: 'full_sun', soil: {}, level: 'medium', season: x[0], wishes: 'viel Gemüse', _heute: x[1] });
        p.plants.forEach(q => [q].concat(q.folge || []).forEach(k => { if (!k.harvest_from) return; if (k.harvest_from <= k.plant_date) f.push(k.name + ' reif vor dem Setzen'); if (k.sow_date && k.sow_date > k.plant_date) f.push(k.name + ' gesät nach dem Setzen'); }));
        gsPlanSchritte(p, gsPlanWelt(p)).forEach(s => { const t = JSON.stringify(s); p.plants.forEach(q => { if (q.kaufen && t.indexOf('"' + q.name + ' säen') >= 0) f.push(q.name + ' „säen“ statt setzen'); }); }); });
      return { ok: !f.length, warum: f.slice(0, 6).join(' · '), info: n + ' Tage' };
    },
  },
  {
    name: 'T2 · Wünsche und Mengen: Kilo, Reihen, höchstens, statt, Vorjahr, Ferien, „bis Ende Juni leer"; Tippfehler ja, „bitte" ist kein Mangold; Bärlauch ist kein Lauch; mehr Personen heisst nie weniger',
    lauf: () => {
      const f = [], P = (w, o) => gsP4Plan(Object.assign({ width: 6, length: 5, light: 'full_sun', soil: {}, level: 'medium', season: 'spring', wishes: w, extra: '', _heute: new Date(2027, 2, 20) }, o || {})), n = (p, k) => p.plants.reduce((s, q) => s + (q.name === k ? q.count : 0), 0), kg = (p, k) => p.plants.reduce((s, q) => s + (q.name === k ? q.yield_kg : 0), 0);
      const k = P('20 kg Kartoffeln'); if (kg(k, 'Kartoffel') < 17 || kg(k, 'Kartoffel') > 25) f.push('20 kg → ' + kg(k, 'Kartoffel'));
      const h = P('höchstens 1 Zucchini'); if (n(h, 'Zucchini') > 1) f.push('höchstens 1 → ' + n(h, 'Zucchini'));
      const l = P('bis Ende Juni muss das Beet leer sein, Salat'); l.plants.forEach(q => { if (!(q.harvest_to <= '2027-07-01')) f.push('Juni leer: ' + q.name + ' bis ' + q.harvest_to); }); if (!l.plants.length) f.push('Juni leer: gar nichts');
      const v = P('letztes Jahr hatte ich Kartoffeln, Salat'); if (v.plants.some(q => q.family === 'Nachtschatten' || q.name === 'Tomate')) f.push('Vorjahr Kartoffeln: wieder Nachtschatten');
      const w = gsP4Wunsch('bitte Tomatn und Zuchini', ''); if (!w.muss.Tomate || !w.muss.Zucchini) f.push('Tippfehler nicht erkannt: ' + Object.keys(w.muss)); if (w.muss.Mangold) f.push('„bitte“ wurde Mangold');
      const b = gsP4Wunsch('Bärlauch', ''); if (b.muss.Lauch) f.push('Bärlauch wurde Lauch');
      let vor = 0; [1, 2, 3, 4, 5, 6].forEach(x => { const z = n(P('Tomaten', { personen: x, width: 8, length: 6 }), 'Tomate'); if (z < vor) f.push(x + ' Personen: ' + z + ' statt mindestens ' + vor); vor = z; });
      return { ok: !f.length, warum: f.join(' · ') };
    },
  },
  {
    name: 'T3 · nie ein leerer Plan: kleine Beete von 0,5 m² an, jede Form; Haushaltsmengen auch in den Folgekulturen; keine zwei Kulturen derselben Familie nacheinander',
    lauf: () => {
      const f = []; let n = 0;
      [[1, 0.5], [0.6, 1.2], [1, 1], [1.2, 2], [2.5, 1.2], [4, 3]].forEach(m => ['full_sun', 'shade'].forEach(li => ['spring', 'autumn'].forEach(se => { const p = gsP4Plan({ width: m[0], length: m[1], light: li, soil: {}, level: 'medium', season: se, wishes: '', _heute: new Date(2027, se === 'spring' ? 3 : 7, 5) }); n++; if (!p.plants.length) f.push(m.join('×') + ' ' + li + ' ' + se + ' leer');
        p.plants.forEach(q => { let v = null; [q].concat((q.folge || []).filter(x => x.rolle !== 'vor')).forEach(k => { if (v && k !== q && k.family === q.family) f.push(k.name + ' nach ' + q.name + ': dieselbe Familie'); v = k; }); }); })));
      return { ok: !f.length, warum: f.slice(0, 6).join(' · '), info: n + ' Pläne' };
    },
  },
  {
    name: 'T17 · Alltagswuensche ohne KI: Gerichte, „Gurkensalat“ ist Gurke, Menge hinter dem Namen, „fuer Tee“, „im Juli weg“, „fuer den Winter“',
    lauf: () => {
      const f = [], W = w => gsP4Wunsch(w, ''), P = w => gsP4Plan({ width: 5, length: 4, light: 'full_sun', soil: {}, level: 'medium', season: 'spring', wishes: w, extra: '', _heute: new Date(2027, 2, 20) }), m = (w, soll) => { const ist = Object.keys(W(w).muss).sort().join(','); if (ist !== soll) f.push('„' + w + '“ → „' + ist + '“ statt „' + soll + '“'); };
      m('Gurkensalat', 'Gurke'); m('Kürbissuppe', 'Kürbis'); m('Tomatensauce und Pfefferminztee', 'Pfefferminze,Tomate'); m('Erdbeerkonfi', 'Erdbeere'); m('Krautsalat', 'Weisskohl'); m('weisse Rüben', 'Mairübe');
      m('Kopfsalat', 'Salat'); m('Nüsslisalat', 'Nüsslisalat'); m('Eichblattsalat', 'Eichblattsalat'); m('Schnittsalat', 'Salat'); m('griechischer Salat', ''); m('Tomaten im Topf', 'Tomate');
      if (W('Gemüsesuppe').gruppen.join() !== 'suppe') f.push('Gemüsesuppe → ' + W('Gemüsesuppe').gruppen); if (W('Kein Tee').nicht.Thymian) f.push('Kein Tee verbietet Thymian'); if (W('Zwiebeln 50 Stück').offen.length) f.push('Stück offen'); if (W('Bohnensuppe').gruppen.join() !== 'bohnen') f.push('Bohnensuppe → ' + W('Bohnensuppe').gruppen); if (!W('ohne Kürbissuppe').nicht['Kürbis']) f.push('ohne Kürbissuppe: Kürbis bleibt erlaubt'); if (!W('Allergie auf Selleriesalat').nicht.Sellerie) f.push('Allergie auf Selleriesalat übersehen');
      const g = (w, k, n, feld) => { const x = W(w).muss[k] || {}; if (x[feld] !== n) f.push('„' + w + '“ → ' + k + ' ' + JSON.stringify(x)); };
      g('Kartoffeln einlagern, 20 kg', 'Kartoffel', 20, 'kg'); g('Kartoffeln 20 kg', 'Kartoffel', 20, 'kg'); g('Tomaten 5, Salat 10', 'Tomate', 5, 'n'); g('Tomaten 5, Salat 10', 'Salat', 10, 'n'); g('Tomaten: 5', 'Tomate', 5, 'n'); g('5 Tomaten, 3 kg Karotten', 'Tomate', 5, 'n'); g('5 Tomaten, 3 kg Karotten', 'Karotte', 3, 'kg'); g('Tomaten für 4 Personen', 'Tomate', 0, 'n'); g('Tomaten, Beet 4 m', 'Tomate', 0, 'n'); g('keine Gurken, 5 Tomaten', 'Tomate', 5, 'n');
      const r = P('Gemüse für Ratatouille'), rz = r.wish_check.filter(x => x.t === 'Ratatouille')[0]; ['Tomate', 'Zucchini', 'Aubergine', 'Paprika', 'Zwiebel'].forEach(k => { if (!r.plants.some(p => p.name === k)) f.push('Ratatouille ohne ' + k); }); if (!rz || rz.z !== 'ja') f.push('Ratatouille im Prüfblatt: ' + JSON.stringify(rz)); if (r.wish_open.length) f.push('offen: ' + r.wish_open);
      const h = gsP4Plan({ width: 5, length: 4, light: 'full_sun', soil: {}, level: 'medium', season: 'autumn', wishes: 'Ratatouille', extra: '', _heute: new Date(2027, 8, 10) }).wish_check.filter(x => x.t === 'Ratatouille')[0]; if (!h || h.z === 'ja') f.push('im Herbst: ' + JSON.stringify(h));
      const oa = P('Ratatouille ohne Aubergine').wish_check.filter(x => x.t === 'Ratatouille')[0]; if (!oa || oa.z !== 'teil' || !/Nicht dabei: Aubergine \(ausgeschlossen\)/.test(oa.g)) f.push('ohne Aubergine: ' + JSON.stringify(oa));
      const nk = W('wir mögen kein Ratatouille'); if (nk.nicht.Tomate || nk.gruppen.length) f.push('kein Ratatouille verbietet Tomaten'); const t = W('Kräuter für Tee'); if (t.gruppen.join() !== 'tee') f.push('Kräuter für Tee → ' + t.gruppen);
      const wg = x => JSON.stringify(W(x).zeit.weg || null), jl = '[{"m":6,"d":1},{"m":6,"d":31}]'; ['wenig Zeit, bin im Juli 3 Wochen weg', 'im Juli sind wir in den Ferien', 'Wir fahren im Juli weg'].forEach(x => { if (wg(x) !== jl) f.push('„' + x + '“ → ' + wg(x)); }); ['im Juli muss alles weg', 'im Juli viel ernten'].forEach(x => { if (wg(x) !== 'null') f.push('„' + x + '“ gilt als Abwesenheit'); });
      const zi = x => Object.keys(W(x).ziele).join(); if (zi('Federkohl für den Winter') !== 'winter') f.push('Federkohl Winter: ' + zi('Federkohl für den Winter')); if (zi('Kartoffeln für den Winter') !== 'lager') f.push('Kartoffeln Winter: ' + zi('Kartoffeln für den Winter')); if (!W('Salat den ganzen Sommer').ziele.staffel) f.push('ganzer Sommer ohne Sätze'); if (W('den ganzen Sommer Sonne').ziele.staffel) f.push('Sommersonne macht Sätze');
      return { ok: !f.length, warum: f.join(' · ') };
    },
  },
  {
    name: 'T18 · Namensvettern: eine giftige oder andere Art mit essbarem Wortende wird nie zur Kultur — im Wunsch nicht und nicht aus dem eigenen Garten',
    lauf: () => {
      const f = [], gift = ['Eselsgurke', 'Spritzgurken', 'Zwergholunder', 'Paternostererbse', 'Poleiminze', 'Zierkürbis', 'Zierkürbisse', 'Taumelkerbel', 'Judenkirsche', 'Blasenkirsche'], andere = ['Heckenkerbel', 'Meerrettich', 'Meerrettichsauce', 'Baumtomate', 'Litschitomate', 'Knoblauchrauke', 'Weinberglauch', 'Zierlauch', 'Zierpaprika', 'Wassersalat', 'Malabarspinat', 'Bittergurke', 'Balsambirne', 'Vogelkirsche', 'Ziersalbei'];
      gift.concat(andere).forEach(n => { const W = gsP4Wunsch(n + ' und Karotten', ''), k = Object.keys(W.muss).join(); if (k !== 'Karotte') f.push(n + ' → ' + k); const g = _gsP4Finde(n); if (g) f.push('im Garten: ' + n + ' → ' + g.name); if (!W.giftig.concat(W.offen).length) f.push(n + ': still weggelassen'); });
      gift.forEach(n => { if (!gsP4Wunsch(n, '').giftig.length) f.push(n + ' nicht als giftig genannt'); });
      if (gsP4Wunsch('Tomatillo', '').giftig.length) f.push('Tomatillo als giftig genannt'); ['Avocado', 'Vogelbeere', 'Perlpilz'].forEach(n => { if (!_gsP4GiftIn(n) && !(DB.every(x => x.name !== n))) f.push(n + ': Gifthinweis verloren'); });
      ['Johanniskrautsalat', 'Seifenkrautsalat', 'Greiskrautsalat'].forEach(n => { const W = gsP4Wunsch(n, ''); if (Object.keys(W.muss).length || !W.giftig.concat(W.offen).length) f.push(n + ' → ' + (Object.keys(W.muss).join() || 'still weggelassen')); });
      [['Krautsalat', 'Weisskohl'], ['Weisskrautsalat', 'Weisskohl'], ['Rotkrautsalat', 'Rotkohl'], ['Gurke', 'Gurke'], ['Holunderstrauch', 'Holunder'], ['Himbeersträucher', 'Himbeere'], ['Tomatenpflanzen', 'Tomate'], ['Nutzpflanzen', ''], ['Holunder im Obstgarten', 'Holunder'], ['Erbsen', 'Erbse'], ['Minze', 'Pfefferminze'], ['Kerbel', 'Kerbel'], ['Kürbisse', 'Kürbis'], ['Salatgurke', 'Gurke'], ['Schlangengurken', 'Gurke'], ['Hokkaidokürbis', 'Kürbis'], ['Balkontomaten', 'Tomate'], ['Zuckererbsen', 'Kefe,Erbse'], ['Glattpetersilie', 'Petersilie'], ['Zuckermais', 'Mais'], ['Sauerkirschen', 'Kirsche'], ['Zitronenthymian', 'Thymian'], ['Kapstachelbeere', 'Andenbeere'], ['schwarzer Holunder', 'Holunder']].forEach(x => { const k = Object.keys(gsP4Wunsch(x[0], '').muss).join(); if (x[1].split(',').indexOf(k) < 0) f.push(x[0] + ' → „' + k + '“ statt ' + x[1]); });
      return { ok: !f.length, warum: f.join(' · ') };
    },
  },
  {
    name: 'T4 · Haustier: nur wenn du eins angibst — ohne Angabe kein Wort davon, mit Katze keine stark giftige Kultur und die schwachen genannt',
    lauf: () => {
      const f = [], P = (w, x) => gsP4Plan({ width: 6, length: 5, light: 'full_sun', soil: {}, level: 'medium', season: 'spring', wishes: w, extra: x, _heute: new Date(2027, 2, 20) }), txt = p => { const q = Object.assign({}, p); delete q._C; delete q._W; return JSON.stringify(q); };
      if (/Haustier|Hund|Katze/.test(txt(P('Tomaten, Zwiebeln', '')))) f.push('ohne Haustier davon geredet'); const k = P('viel Ertrag', 'wir haben eine Katze'); k.plants.forEach(q => { if (_gsP4Tier(_gsP4K(q.name))) f.push('mit Katze: ' + q.name); }); if (!k.wish_check.some(c => /Hund und Katze/.test(c.t))) f.push('Katze nicht geprüft'); if (!/Katze/.test(txt(k))) f.push('mit Katze nichts gesagt'); [k, P('viel Ertrag', 'wir haben kleine Kinder')].forEach(q => q.wish_check.concat(q.wuensche_verstanden || []).forEach(c => { if (/sicher/i.test(c.t || c.text || '')) f.push('Überschrift verspricht Sicherheit: ' + (c.t || c.text)); }));
      return { ok: !f.length, warum: f.join(' · ') };
    },
  },
  {
    name: 'T5 · Selber anpassen: nur das Genannte ändert sich, alles andere bleibt an seinem Platz; „früher" mit ehrlicher Grenze; Rückgängig stellt genau den alten Plan her',
    lauf: async () => {
      const f = [], T = window.gsToast; let toast = ''; window.gsToast = t => { toast = String(t); }; const g = q => [q.name, q.count, q.x_m, q.y_m, q.w_m, q.h_m, q.plant_date].join('/');
      try {
        openGardenAI(true); const start = () => { const d = { width: 5, length: 4, light: 'full_sun', soil: {}, wishes: 'Tomaten, Salat, Karotten', extra: '', level: 'medium', season: 'spring', _heute: new Date(2027, 2, 20) }; _gsPP.data = d; _gsPP.plan = gsP4Plan(d); return _gsPP.plan; }, uebrig = (a, ohne) => { const l = _gsPP.plan.plants.map(g); return a.plants.filter(q => ohne.indexOf(q.name) < 0 && l.indexOf(g(q)) < 0).map(q => q.name); };
        let a = start(), vor = a.plants.filter(q => q.name === 'Tomate').reduce((s, q) => s + q.count, 0); gsP4Aendern('Tomate', 'weniger'); let u = uebrig(a, ['Tomate']); if (u.length) f.push('weniger Tomate änderte ' + u); if (_gsPP.plan.plants.filter(q => q.name === 'Tomate').reduce((s, q) => s + q.count, 0) >= vor) f.push('Tomate nicht weniger');
        gsP4Zurueck(); if (a.plants.map(g).join() !== _gsPP.plan.plants.map(g).join()) f.push('Rückgängig stellt nicht her');
        a = start(); gsP4Aendern('Mangold', 'weg'); u = uebrig(a, ['Mangold']); if (u.length) f.push('ohne Mangold änderte ' + u); if (_gsPP.plan.plants.some(q => q.name === 'Mangold' || (q.folge || []).some(x => x.name === 'Mangold' && x.plant_date))) f.push('Mangold noch da');
        a = start(); toast = ''; gsP4Aendern('Tomate', 'frueher'); if (a.plants.map(g).join() !== _gsPP.plan.plants.map(g).join()) f.push('„früher“ vor den Eisheiligen änderte etwas'); if (!/zu kalt/.test(toast)) f.push('kein Grund: ' + toast);
        a = start(); gsP4Aendern('Tomate', 'spaeter'); if (!_gsPP.plan.plants.some(q => q.name === 'Tomate' && q.plant_date > a.plants.filter(x => x.name === 'Tomate')[0].plant_date)) f.push('„später“ wirkt nicht');
        a = start(); toast = ''; await gsPPRefine('Salat neben die Tomaten'); if (a.plants.map(g).join() !== _gsPP.plan.plants.map(g).join() || !/Platz/.test(toast)) f.push('„neben“ still übergangen: ' + toast);
      } finally { window.gsToast = T; closeModal('modal-planner-pro'); }
      return { ok: !f.length, warum: f.join(' · ') };
    },
  },
  {
    name: 'T6 · Form: jede Quelle an jedem Ziel — L mit fehlender Ecke unten links (1 × 2 m) steht in Vorschau, Plan, Gartenmodell, Kartenbild, Druck und Quadratmetern; Massänderung zieht eine Zeichnung mit',
    lauf: async () => {
      const f = [], alt = { g: gardens, p: plantings, o: window.open, w: window.gsPPfetchWeather, a: window.gsPPloadAgronomy }, L = 'L-Form, Ecke unten links fehlt, 1 × 2 m', soll = '0,0|5,0|5,4|1,4|1,2|0,2', K = u => (u || []).map(p => p.join(',')).join('|');
      ['Rechteck', 'L-Form', L, 'U-Form, offen nach links', 'T-Form', 'Trapez', 'Dreieck, Spitze unten', 'Rund', 'Halbkreis', '4 Beete je 1,2 m breit'].forEach(t => { const a = _gsP4Form(t), b = _gsP4Form(_gsP4FormText(a)), x = gsP4Flaeche(5, 4, t, null, null); if ([a.art, a.lage, a.ecke, a.n].join() !== [b.art, b.lage, b.ecke, b.n].join()) f.push(t + ' liest sich anders zurück'); if (!x.beete.length || x.netto > x.brutto + 0.01) f.push(t + ': ' + x.beete.length + ' Beete, ' + x.netto + ' von ' + x.brutto); x.beete.forEach(b => [[0.05, 0.05], [b.w - 0.05, 0.05], [0.05, b.h - 0.05], [b.w - 0.05, b.h - 0.05]].forEach(e => { if (!x.drin(b.x + e[0], b.y + e[1])) f.push(t + ': ' + b.label + ' ragt hinaus'); })); });
      if (_gsP4Form('Banane').ok || !_gsP4Form('').ok) f.push('Unbekanntes wird nicht erkannt');
      try {
        window.gsPPfetchWeather = async () => {}; window.gsPPloadAgronomy = async () => {}; const g = { id: 'fo', name: 'F', width: 5, length: 4, form: L, kind: 'freiland', light: 'full_sun', soil: 'loam' }; gardens = [g]; plantings = [];
        const fl = gsGartenFlaeche(g); if (fl.brutto !== 18 || K(fl.kontur) !== soll) f.push('Fläche ' + fl.brutto + ' ' + K(fl.kontur)); const m = gsGartenModell(g); if (K(m.bed.umriss) !== soll) f.push('Modell: ' + K(m.bed.umriss)); if (gsGartenFlaeche({ size: 'medium' }) !== null) f.push('ohne Masse eine Zahl');
        const s1 = _gsG3Signatur(m), s2 = _gsG3Signatur(gsGartenModell(Object.assign({}, g, { form: 'L-Form' }))); if (s1 === s2) f.push('Kartenbild merkt die neue Form nicht'); if (!/0,0 500,0 500,400 100,400 100,200 0,200/.test(_gsG3Karte(g))) f.push('Kartenbild ohne Umriss');
        openGardenAI(true); document.getElementById('pp-width').value = '5'; document.getElementById('pp-length').value = '4'; gsFormArt('pp', 'L'); gsFormWert('pp', 'lage', 'sw'); gsFormWert('pp', 'ax', '1'); gsFormWert('pp', 'ay', '2'); if (document.getElementById('pp-shape').value !== L) f.push('Wähler schreibt ' + document.getElementById('pp-shape').value); if (document.getElementById('pp-area').value !== '18 m²') f.push('Feld Fläche: ' + document.getElementById('pp-area').value); if (!/0,0 500,0 500,400/.test(document.getElementById('pp-vorschau').innerHTML)) f.push('Vorschau ohne Umriss');
        await gsPPrun({ ohneKi: true }); if (K(_gsPP.plan.bed.umriss) !== soll) f.push('Plan: ' + K(_gsPP.plan.bed.umriss)); const drin = _gsP4Drin({ art: 'x' }, 5, 4, fl.kontur); _gsPP.plan.plants.forEach(q => { if (!drin(q.x_m + 0.03, q.y_m + q.h_m - 0.03)) f.push(q.name + ' ausserhalb'); });
        gsFormZiehen('pp'); const u = _gsPP.umriss; if (K(u) !== soll) f.push('Punkte: ' + K(u)); document.getElementById('pp-width').value = '10'; gsPPcalcArea(); if (K(_gsPP.umriss) !== '0,0|10,0|10,4|2,4|2,2|0,2') f.push('doppelte Breite: ' + K(_gsPP.umriss)); if (document.querySelectorAll('#pp-formwahl .gs-form-pkt').length !== 6) f.push('keine sechs Punkte zum Ziehen');
        if (_gsUmrissSicher([[0, 0], [2, 2], [2, 0], [0, 2]], 2, 2) !== null) f.push('gekreuzte Linien gelten');
        editGarden('fo'); if (_gsGardForm.form !== L || !/18 m²/.test(document.getElementById('gard-area-preview').textContent) || !/bearbeiten/.test(document.querySelector('#modal-add-garden .modal-title').textContent)) f.push('Garten-Formular: ' + _gsGardForm.form + ' ' + document.getElementById('gard-area-preview').textContent); document.getElementById('gard-nord').value = 'links'; gsFormArt('gard', 'dreieck'); const R = window.gsRequire; window.gsRequire = () => true; try { saveGarden(); } finally { window.gsRequire = R; } if (gardens[0].form !== 'Dreieck, Spitze oben' || gardens[0].nord !== 'links') f.push('gespeichert: ' + gardens[0].form + ' ' + gardens[0].nord);
      } finally { gardens = alt.g; plantings = alt.p; window.gsPPfetchWeather = alt.w; window.gsPPloadAgronomy = alt.a; closeModal('modal-planner-pro'); closeModal('modal-add-garden'); }
      return { ok: !f.length, warum: f.slice(0, 7).join(' · ') };
    },
  },
  {
    name: 'T7 · Jede Einstellung wirkt: Boden, Feuchte, pH, Klima, Höhe, Mulch, Giessweise, Beet- und Wegbreite ändern Plan oder Wasser — in der richtigen Richtung',
    lauf: () => {
      const f = [], P = o => { const p = gsP4Plan(Object.assign({ width: 5, length: 4, shape: 'Rechteck', light: 'full_sun', soil: { type: 'loam', moisture: 'normal', ph: 'unknown' }, level: 'medium', season: 'spring', wishes: 'Tomaten, Salat, Karotten', extra: '', nord: 'oben', personen: 2, weather: { lat: 47.4, lon: 8.5, hoehe: 450 }, _heute: new Date(2027, 2, 1) }, o || {})); _gsP4Wasser(p); return p; };
      const bild = p => JSON.stringify([p.plants.map(q => [q.name, q.count, q.plant_date, q.x_m, q.y_m]), p.waterPlan, p.tips, p.adjusted, p.beds]), A = P(), l = p => p.waterPlan.ganz_l, B = (t, m, ph) => ({ soil: { type: t || 'loam', moisture: m || 'normal', ph: ph || 'unknown' } });
      const V = { sauer: B(0, 0, 'acid'), kalk: B(0, 0, 'alk'), trocken: B(0, 'dry'), feucht: B(0, 'moist'), nass: B(0, 'wet'), sand: B('sand'), ton: B('clay'), humus: B('humus'), stein: B('stony'), torf: B('peat'), mulch: { mulch: true }, oben: { giessart: 'oben' }, regen: { giessart: 'regen' }, beet80: { beetBreite: 0.8 }, weg60: { wegBreite: 0.6 }, hoehe: { hoehe: 1200 }, warm: { _szenario: 'warm' }, nasser: { _szenario: 'wet' }, kalt: { _szenario: 'cold' }, halb: { light: 'part_sun' }, schatten: { light: 'shade' } }, E = {};
      Object.keys(V).forEach(k => { E[k] = P(V[k]); if (bild(E[k]) === bild(A)) f.push(k + ' bewirkt nichts'); });
      [['mulch', -1], ['nass', -1], ['nasser', -1], ['oben', 1], ['trocken', 1], ['sand', 1], ['warm', 1]].forEach(x => { if ((l(E[x[0]]) - l(A)) * x[1] <= 0) f.push(x[0] + ': ' + l(E[x[0]]) + ' l statt ' + l(A)); });
      const nur = p => p.plants.map(q => q.name + q.count).sort().join(); ['sauer', 'kalk'].forEach(k => { if (nur(E[k]) === nur(A)) f.push(k + ' ändert die Auswahl nicht'); }); if (l(E.feucht) > l(A) * 0.6) f.push('feuchter Boden spart kein Wasser: ' + l(E.feucht));
      if (E.regen.waterPlan.total_l_per_week !== 0 || !/Durst|reicht/.test(E.regen.waterPlan.kc_note)) f.push('nur Regen: ' + E.regen.waterPlan.kc_note); const t = p => p.plants.filter(q => q.name === 'Tomate')[0]; if (t(A) && t(E.hoehe) && !(t(E.hoehe).plant_date > t(A).plant_date)) f.push('1200 m: Tomate nicht später');
      if (Math.max.apply(null, E.beet80.beds.map(b => Math.min(b.w_m, b.h_m))) > 0.81) f.push('Beet breiter als 80 cm'); if (!P({ weather: null, location: 'Davos' }).adjusted.some(x => /Höhe von Davos/.test(x))) f.push('unbekannte Höhe still');
      return { ok: !f.length, warum: f.join(' · '), info: Object.keys(V).length + ' Einstellungen, Wasser ' + l(A) + ' l' };
    },
  },
  {
    name: 'T8 · Felder: eine Lichtmessung beim Schrittwechsel überschreibt keine eigene Wahl; ein neuer Ort verwirft Wetter und Höhe des alten; Giessweise, Mulch, Höhe und Beetbreite bleiben am Garten',
    lauf: async () => {
      const f = [], alt = { g: gardens, p: plantings, w: window.fetchWeather, l: localStorage.getItem('gs_pp_garden_location') }, el = i => document.getElementById(i);
      try {
        gardens = [{ id: 'fe', name: 'F', width: 5, length: 4, kind: 'freiland', light: 'full_sun', soil: 'loam' }]; plantings = []; openGardenAI(true); if (_gsLuxLicht(3000) !== 'shade' || _gsLuxLicht(9000) !== 'part_sun' || _gsLuxLicht(40000) !== 'full_sun') f.push('Lux-Stufen');
        const w = (h) => ({ hoehe: h, current: {}, daily: {}, hourly: {}, city: 'x' }); window.fetchWeather = async o => w(o === 'Davos' ? 1560 : 410);
        const ort = async (n) => { el('pp-location').value = n; _gsPPortNeu(n); await gsPPfetchWeather(); }; await ort('Zürich'); const h1 = el('pp-hoehe').value; await ort('Davos'); const h2 = el('pp-hoehe').value; if (h1 !== '410' || h2 !== '1560') f.push('Höhe ' + h1 + ' → ' + h2);
        el('pp-location').value = 'Bern'; _gsPPortNeu('Bern'); if (_gsPP.weather || el('pp-hoehe').value) f.push('Wetter von Davos gilt in Bern');
        const setz = (i, x) => { el(i).value = x; el(i).dispatchEvent(new Event('change', { bubbles: true })); }; _gsPP.gartenId = 'fe'; setz('pp-hoehe', '900'); setz('pp-giessart', 'oben'); setz('pp-beet', '80'); el('pp-mulch').checked = true; el('pp-mulch').dispatchEvent(new Event('change', { bubbles: true }));
        const F = _gsP4Formular(); if (F.hoehe !== 900 || F.giessart !== 'oben' || F.beetBreite !== 0.8 || F.mulch !== true) f.push('Formular ' + JSON.stringify([F.hoehe, F.giessart, F.beetBreite, F.mulch]));
        await gsPPrun({ ohneKi: true }); const p = _gsPP.plan; if (p.giessart !== 'oben' || p.mulch !== true || p.klima.hoehe_m !== 900) f.push('Plan ' + JSON.stringify([p.giessart, p.mulch, p.klima]));
        const g = gardens[0]; if (g.giessart !== 'oben' || g.mulch !== true || +g.hoehe !== 900 || g.beet_m !== 0.8) f.push('Garten ' + JSON.stringify([g.giessart, g.mulch, g.hoehe, g.beet_m])); const m = gsGartenModell(g); if (m.giessart !== 'oben' || !m.mulch) f.push('Gartenmodell ohne Giessweise');
      } finally { gardens = alt.g; plantings = alt.p; window.fetchWeather = alt.w; if (alt.l == null) localStorage.removeItem('gs_pp_garden_location'); else localStorage.setItem('gs_pp_garden_location', alt.l); _gsPP.weather = null; _gsPP.weatherOrt = null; closeModal('modal-planner-pro'); }
      return { ok: !f.length, warum: f.join(' · ') };
    },
  },
  {
    name: 'T9 · Im Plan verschieben: nur in ein freies Beet, Folgekultur zieht mit, der Plan rechnet weiter, Rückgängig stellt genau den alten her',
    lauf: async () => {
      const f = [], T = window.gsToast; window.gsToast = () => {};
      try {
        openGardenAI(true); const d = { width: 5, length: 4, shape: 'Rechteck', light: 'full_sun', soil: {}, wishes: 'Tomaten, Salat, Karotten', extra: '', level: 'medium', season: 'spring', _heute: new Date(2027, 2, 20) }; _gsPP.data = d; const a = _gsPP.plan = gsP4Plan(d), vor = _gsP4Bild(a), nr = a.plants.findIndex(q => (q.folge || []).some(x => +x.w_m > 0)); if (nr < 0) return { ok: false, warum: 'kein Plan mit Folgekultur' };
        const p = a.plants[nr], fo = p.folge.find(x => +x.w_m > 0), los = {}; los[nr] = { x_m: +(p.x_m + 0.1).toFixed(2), y_m: p.y_m, w_m: p.w_m, h_m: p.h_m }; gsP4Versetzt(los); const q = _gsPP.plan.plants.find(x => x.name === p.name && Math.abs(x.x_m - los[nr].x_m) < 0.02 && Math.abs(x.y_m - p.y_m) < 0.02); if (!q) f.push(p.name + ' steht nicht am neuen Platz'); else { const g = (q.folge || []).find(x => x.name === fo.name); if (g && Math.abs(g.x_m - fo.x_m - 0.1) > 0.02) f.push('Folgekultur blieb stehen'); }
        if (!document.getElementById('gs-p4-geaendert')) f.push('kein Rückgängig'); gsP4Zurueck(); if (_gsP4Bild(_gsPP.plan) !== vor) f.push('Rückgängig stellt nicht her');
      } finally { window.gsToast = T; closeModal('modal-planner-pro'); }
      return { ok: !f.length, warum: f.join(' · ') };
    },
  },
  {
    name: 'T10 · Sensordaten bleiben: 400 Tage überleben den Deckel, Teiltag ersetzt keinen vollen, Fehlerwerte rechnen nie, zwei Regenmesser zählen einmal, Backup und Löschen; die Rechnung lernt aus dem eigenen Boden',
    lauf: async () => {
      const f = [], K = ['gs_geraete', 'gs_messwerte', 'gs_sensor_tage', 'gs_welt_wetter', 'gs_geraete_regeln'], alt = {}, ag = gardens, ap = plantings; K.forEach(k => { alt[k] = localStorage.getItem(k); });
      try {
        K.forEach(k => localStorage.removeItem(k)); gardens = [{ id: 'gT', name: 'G', width: 4, length: 3, light: 'full_sun', soil: 'loam' }]; plantings = []; const D = (id, o) => Object.assign({ id, cloud_id: id, kind: 'gs_soil', name: id, garden_id: 'gT', status: 'active', capabilities: { metrics: [] } }, o || {}), ger = [D('a'), D('b')]; localStorage.setItem('gs_geraete', JSON.stringify(ger));
        const heute = new Date(); heute.setHours(0, 0, 0, 0); const T = (n, h, m) => { const d = new Date(heute); d.setDate(d.getDate() - n); d.setHours(h, m || 0); return d.toISOString(); }, an = (g, l) => _gsMesswerteAnhaengen(g, l, { quelle: 'cloud', pending: false });
        for (let n = 400; n > 0; n -= 20) { const l = []; for (let q = n; q > Math.max(0, n - 20); q--) for (let h = 0; h < 24; h += 2) l.push({ metric: 'soil_temp', ts: T(q, h), wert: 10 + q % 7 }, { metric: 'air_temp', ts: T(q, h), wert: 5 + h / 2 }, { metric: 'soil_moisture', ts: T(q, h), wert: 25 }); const r = an(ger[0], l); if (!r.ok) f.push('Anhängen: ' + r.grund); }
        const t = gsSensorTage('a', 'soil_temp'), k1 = _gsWeltKey(new Date(T(390, 12))), gr = localStorage.getItem('gs_sensor_tage').length; if (Object.keys(t).length !== 400 || !t[k1] || t[k1][0] !== 10 + 390 % 7) f.push('Tage: ' + Object.keys(t).length + ' ' + JSON.stringify(t[k1])); if (_gsMesswerteAlle().length > GS_MESSWERTE_MAX) f.push('Deckel hält nicht'); if (gr > 60000) f.push('Speicher ' + gr);
        an(ger[0], [{ metric: 'soil_temp', ts: T(390, 12, 30), wert: 40 }]); if (gsSensorTage('a', 'soil_temp')[k1][0] !== 10 + 390 % 7) f.push('Teiltag ersetzt vollen');
        an(ger[1], [{ metric: 'soil_temp', ts: T(3, 5), wert: -20, quality: 0 }, { metric: 'soil_temp', ts: T(3, 6), wert: 99, quality: 1 }]); if (Object.keys(gsSensorTage('b', 'soil_temp')).length) f.push('Fehlerwert zählt');
        const re = []; for (let h = 0; h < 24; h++) re.push({ metric: 'rain', ts: T(2, h), wert: h === 7 ? 8 : 0 }); an(ger[0], re); an(ger[1], re); an(ger[1], [0, 15, 30, 45].map(m => ({ metric: 'air_temp', ts: T(1, 1, m), wert: 1 }))); const w = gsWeltSensorTage(gardens[0]), k2 = _gsWeltKey(new Date(T(2, 12))), k3 = _gsWeltKey(new Date(T(1, 12))); if (w.alle[k2].r !== 8) f.push('zwei Regenmesser: ' + w.alle[k2].r); if (w.alle[k3].tn !== 5 || w.alle[k3].tx !== 16) f.push('halber Tag zählt als ganzer: ' + JSON.stringify(w.alle[k3]));
        const vor = localStorage.getItem('gs_sensor_tage'); if (!_gsSensorVerdichten(_gsMesswerteAlle()) || localStorage.getItem('gs_sensor_tage') !== vor) f.push('zweimal verdichten ändert etwas');
        const setz = localStorage.setItem; try { localStorage.setItem = (k, v) => k === 'gs_sensor_tage' ? false : setz.call(localStorage, k, v); const l = []; for (let h = 0; h < 22; h++) l.push({ metric: 'soil_temp', ts: T(0, 0, h), wert: 7 }); const r = an(ger[1], l); if (_gsMesswerteAlle().length >= GS_MESSWERTE_MAX && r.ok) f.push('voller Speicher meldet Erfolg'); } finally { localStorage.setItem = setz; }
        const S = gsGartenSensorAngaben(gardens[0])['pp-soil-moisture'], S2 = gsGartenSensorAngaben(Object.assign({}, gardens[0], { soil: 'sand' }))['pp-soil-moisture'], S3 = gsGartenSensorAngaben(Object.assign({}, gardens[0], { soil: 'clay' }))['pp-soil-moisture']; if (!S || S.wert !== 'normal' || S2.wert !== 'wet' || S3.wert !== 'dry') f.push('25 % je Boden: ' + [S && S.wert, S2 && S2.wert, S3 && S3.wert]);
        const plan = { plants: [], beds: [{ x: 0, y: 0, w: 4, h: 3 }], bed: { width_m: 4, length_m: 3 }, start: _gsDayKey(), klima: { lat: 47.4, lon: 8.5, hoehe_m: 450 }, gartenId: 'gT' }, U = _gsWeltUmwelt(plan); if (!U.gelernt || U.gelernt.tage < 300) f.push('lernt nicht: ' + JSON.stringify(U.gelernt)); else { const x = o => _gsWeltRechnen({ liste: [] }, Object.assign({}, U, { sensor: null, dienst: null }, o), { start: _gsP4Plus(heute, 1), tage: 60, kurz: true }).bt[50], a = x({}), b = x({ gelernt: null }), mo = _gsP4Plus(heute, 51).getMonth(), v = U.gelernt.monat[mo]; if (Math.abs(v) > 0.5 && (a - b) * v <= 0) f.push('Gelerntes wirkt nicht: ' + a + ' ' + b + ' ' + v); }
        const bk = JSON.parse(JSON.stringify(_gsBackupDaten())); localStorage.removeItem('gs_sensor_tage'); localStorage.removeItem('gs_messwerte'); _gsBackupEinspielen({ sensorTage: bk.sensorTage }); if (Object.keys(gsSensorTage('a', 'soil_temp')).length !== 400) f.push('Backup bringt die Tage nicht zurück'); if (GS_USER_KEYS.indexOf('gs_sensor_tage') < 0) f.push('bleibt beim Abmelden'); gsGeraetLoeschen('a'); if (Object.keys(gsSensorTage('a', 'soil_temp')).length) f.push('Löschen lässt die Tage stehen');
        return { ok: !f.length, warum: f.join(' · '), info: '400 Tage × 3 Grössen in ' + Math.round(gr / 1000) + ' KB' };
      } finally { K.forEach(k => { if (alt[k] == null) localStorage.removeItem(k); else localStorage.setItem(k, alt[k]); }); gardens = ag; plantings = ap; }
    },
  },
  {
    name: 'T11 · Kein Gegenspieler nebenan, auch nicht unter Vor- und Nachkulturen; der Winter ruht nicht, solange geerntet wird; eine Pflanze ohne Tabelleneintrag wirft nichts um',
    lauf: () => {
      const f = [], P = (w, a, b, m) => gsP4Plan({ width: a, length: b, light: 'full_sun', soil: {}, level: 'medium', season: 'spring', wishes: w, extra: '', _heute: new Date(2027, m, 1) }), R = q => ({ x: +q.x_m, y: +q.y_m, w: +q.w_m, h: +q.h_m }); let n = 0, folgen = 0;
      ['Lauch, Federkohl, Rosenkohl, Tomaten', 'Tomaten, Gurken, Bohnen', 'viel Salat', 'Kohlrabi, Radieschen, Karotten'].forEach(w => [[5, 4], [8, 5]].forEach(([a, b]) => [2, 4].forEach(m => { const L = []; P(w, a, b, m).plants.forEach(q => { L.push(q); (q.folge || []).forEach(x => { L.push(x); folgen++; }); }); n++;
        L.forEach((x, i) => L.slice(i + 1).forEach(y => { if (x.plant_date <= y.harvest_to && y.plant_date <= x.harvest_to && _gsP4Rect(R(x), R(y)) < 0.45 && gsP4Paar(_gsP4K(x.name), _gsP4K(y.name)) < 0) f.push(w + ' ' + a + '×' + b + ': ' + x.name + ' neben ' + y.name); })); })));
      const plan = P('Lauch, Federkohl, Rosenkohl, Tomaten', 5, 4, 2), W = gsPlanWelt(plan), wi = _gsPlanZeiten(plan, W).filter(z => /Winter 2027/.test(z.t))[0]; if (!wi || !/weiter: .*(Lauch|Grünkohl)/.test(_gsZeitKarte(wi, W).replace(/<[^>]+>/g, ' '))) f.push('Winter: ' + (wi && _gsZeitKarte(wi, W).replace(/<[^>]+>/g, ' ')));
      const fremd = JSON.parse(JSON.stringify(plan)); fremd.plants.slice(0, 4).forEach(q => { q.name = 'Wunderknolle'; q.latin = ''; q.folge = []; }); if (!/Gartenjahr/.test(gsPlanUeberblickBlock(fremd))) f.push('unbekannte Pflanze');
      return { ok: !f.length, warum: f.slice(0, 5).join(' · '), info: n + ' Pläne, ' + folgen + ' Vor- und Nachkulturen' };
    },
  },
  {
    name: 'T12 · Abgleich ohne Verlust: voller Speicher hält den Zeiger an, zwei Geräte im Fünf-Minuten-Takt behalten jede Regensumme, die Cloud-Sicherung behauptet keine Messwerte, Gelöschtes bleibt gelöscht, ein Abend ist kein ganzer Tag',
    lauf: async () => {
      const f = [], K = ['gs_geraete', 'gs_messwerte', 'gs_sensor_tage', 'gs_geraete_regeln', 'gs_sb_token', 'gs_sb_user_id'], alt = {}, sb = window.sbFetch, bereit = window._gsCloudBereit, setz = localStorage.setItem; K.forEach(k => { alt[k] = localStorage.getItem(k); });
      const A = '11111111-1111-4111-8111-111111111111', B = '22222222-2222-4222-8222-222222222222', heute = new Date(); heute.setHours(0, 0, 0, 0); const T = (n, min) => { const d = new Date(heute); d.setDate(d.getDate() - n); d.setMinutes(min); return d.toISOString(); };
      let ger = [A, B], werte = [], tage = [], loeschGeht = true;
      try {
        window._gsCloudBereit = () => 'u1';
        window.sbFetch = async (p, o) => { const q = decodeURIComponent(p), v = k => (q.match(new RegExp('[?&]' + k + '=(?:eq\\.|gte\\.)?([^&]*)')) || [])[1]; if ((o || {}).method === 'DELETE') { if (!loeschGeht) return { data: null, error: { message: 'offline', status: 0 } }; ger = ger.filter(x => x !== v('id')); return { data: [{ id: v('id') }], error: null }; }
          if (/device_readings\?/.test(q)) return { data: werte.filter(z => z.device_id === v('device_id') && z.received_at >= v('received_at')).sort((x, y) => x.received_at < y.received_at ? -1 : x.received_at > y.received_at ? 1 : x.ts < y.ts ? -1 : 1).slice(+v('offset'), +v('offset') + +v('limit')), error: null };
          if (/device_daily\?/.test(q)) return { data: tage.filter(z => z.device_id === v('device_id')), error: null }; if (/devices\?/.test(q)) return { data: ger.map(id => ({ id, kind: 'gs_soil', name: id === A ? 'Eins' : 'Zwei', status: 'active', paired_at: T(9, 0), capabilities: { metrics: [] } })), error: null }; return { data: [], error: null }; };
        const leer = () => ['gs_geraete', 'gs_messwerte', 'gs_sensor_tage', 'gs_geraete_regeln'].forEach(k => localStorage.removeItem(k)), ab = () => gsGeraeteCloudAbgleich({ erzwingen: true });
        leer(); [A, B].forEach(id => { for (let n = 5; n > 0; n--) for (let m = 0; m < 1440; m += 5) ['rain', 'soil_temp'].forEach(k => werte.push({ device_id: id, metric: k, ts: T(n, m), received_at: T(n, m), value: k === 'rain' ? 0.1 : 12, quality: 2 })); }); await ab();
        [A, B].forEach(id => { const t = gsSensorTage(id, 'rain'), l = Object.keys(t).map(k => Math.round(t[k][0] * 10) / 10); if (l.length !== 5 || l.some(x => x !== 28.8)) f.push('Regen ' + (id === A ? 1 : 2) + ': ' + l); });
        const st = gsSnapshotBuildState(); leer(); await gsSnapshotRestore({ still: true, st: JSON.parse(JSON.stringify(st)) }); if ((gsGeraete()[0] || {}).cloud_seit) f.push('Sicherung bringt den Zeiger mit'); if (!gsGeraete().length) f.push('Sicherung ohne Geräte');
        await ab(); if (Object.keys(gsSensorTage(A, 'rain')).length !== 5) f.push('nach der Sicherung ' + Object.keys(gsSensorTage(A, 'rain')).length + ' Tage');
        leer(); ger = [A]; werte = [1, 2, 3].map(m => ({ device_id: A, metric: 'soil_temp', ts: T(1, m), received_at: T(1, m), value: 9, quality: 2 })); await ab(); const z0 = gsGeraete()[0].cloud_seit; for (let m = 10; m < 20; m++) werte.push({ device_id: A, metric: 'soil_temp', ts: T(1, m), received_at: T(1, m), value: 9, quality: 2 });
        for (const voll of ['gs_sensor_tage', 'gs_messwerte']) { localStorage.setItem = (k, v) => k === voll ? false : setz.call(localStorage, k, v); const r = await ab(); localStorage.setItem = setz; if (r.ok || gsGeraete()[0].cloud_seit !== z0) f.push('voll (' + voll + '): ' + r.ok + ', Zeiger ' + (gsGeraete()[0].cloud_seit !== z0 ? 'rückt vor' : 'bleibt')); } await ab(); if (gsMesswerte(A).length !== 13) f.push('nach dem Platzschaffen ' + gsMesswerte(A).length + ' von 13');
        tage = [{ device_id: A, metric: 'air_temp', tag: T(3, 720).slice(0, 10), value: 5, min_value: 4, max_value: 6, n: 24, stunden: 2 }]; await ab(); const t = gsSensorTage(A, 'air_temp'), k = Object.keys(t)[0]; if (!k || t[k][3] !== 2) f.push('24 Werte an einem Abend: ' + JSON.stringify(t));
        loeschGeht = false; gsGeraetLoeschen(A); await new Promise(r => setTimeout(r, 20)); await ab(); if (gsGeraete().length) f.push('Gelöschtes kommt zurück'); loeschGeht = true; await ab(); await new Promise(r => setTimeout(r, 20)); if (ger.length) f.push('Löschen wird nicht nachgeholt'); await ab(); if (_gsStSpeicher().weg) f.push('Löschmarke bleibt ewig');
        return { ok: !f.length, warum: f.join(' · '), info: '5 × 28,8 mm je Gerät' };
      } finally { window.sbFetch = sb; window._gsCloudBereit = bereit; localStorage.setItem = setz; K.forEach(k => { if (alt[k] == null) localStorage.removeItem(k); else localStorage.setItem(k, alt[k]); }); }
    },
  },
  {
    name: 'T13 · „Sensor“ steht nur an Gemessenem: ein Regenmesser misst keine Temperatur und lehrt keinen Boden, ein alter oder gestörter Wert ist nicht „heute“, ohne Vorhersage keine Vorhersage; eine Animation rechnet mit der Giessweise des Plans',
    lauf: async () => {
      const f = [], K = ['gs_geraete', 'gs_messwerte', 'gs_sensor_tage', 'gs_welt_wetter'], alt = {}, ag = gardens, ap = plantings, warte = ms => new Promise(r => setTimeout(r, ms)); K.forEach(k => { alt[k] = localStorage.getItem(k); localStorage.removeItem(k); });
      try {
        gardens = [{ id: 'gR', name: 'R', width: 4, length: 3, light: 'full_sun', soil: 'loam' }]; plantings = []; localStorage.setItem('gs_geraete', JSON.stringify([{ id: 'r', kind: 'gs_soil', name: 'Regen', garden_id: 'gR', status: 'active', capabilities: { metrics: [] } }]));
        const heute = new Date(); heute.setHours(0, 0, 0, 0); const T = (n, h) => { const d = new Date(heute); d.setDate(d.getDate() - n); d.setHours(h); return d.toISOString(); }, g = gsGeraete()[0], l = []; for (let n = 40; n > 0; n--) for (let h = 0; h < 24; h += 2) l.push({ metric: 'rain', ts: T(n, h), wert: 0.1 }); _gsMesswerteAnhaengen(g, l, {});
        const plan = gsP4Plan({ width: 4, length: 3, light: 'full_sun', soil: {}, level: 'medium', season: 'spring', wishes: '3 Tomaten, Basilikum, Salat', extra: '', _heute: new Date(2027, 2, 1) }), erst = plan.plants.map(x => x.plant_date).sort()[0], dt = _gsTage(_gsPD(erst), heute) - 60, sch = x => ['sow_date', 'plant_date', 'harvest_from', 'harvest_to'].forEach(k => { if (x[k]) x[k] = _gsDayKey(_gsP4Plus(_gsPD(x[k]), dt)); }); plan.plants.forEach(x => { sch(x); (x.folge || []).forEach(sch); }); delete plan._C; delete plan._W; if (plan.start) delete plan.start; plan.gartenId = 'gR'; plan.giessart = 'regen'; const W = gsWelt(plan); if (_gsTage(W.start, heute) < 40) f.push('Aufbau: Plan beginnt ' + _gsDayKey(W.start)); const i = W.ix(_gsP4Plus(heute, -5)), q = w => _gsWeltQuelle(W, i, w).t; if (q('') === 'Sensor' || q('bt') === 'Sensor' || q('bf') === 'Sensor' || W.umwelt.gelernt) f.push('nur Regen: ' + [q(''), q('bt'), q('bf'), JSON.stringify(W.umwelt.gelernt)]);
        const V = gsFilmVorschlaege(W); if (V.some(x => x.id === 'sensor')) f.push('Film „gemessen“ ohne Messung'); localStorage.setItem('gs_welt_wetter', JSON.stringify({ ts: Date.now(), lat: 47, lng: 8, t0: _gsDayKey(_gsP4Plus(heute, -9)), tx: Array(8).fill(9), tn: Array(8).fill(2), r: Array(8).fill(0), so: Array(8).fill(3), bt: [], bf: [] })); const W2 = gsWelt(Object.assign({}, plan, { klima: { lat: 47, lon: 8 } })); if (gsFilmVorschlaege(W2).some(x => x.id === 'voraus')) f.push('Vorhersage ohne Vorhersage');
        localStorage.removeItem('gs_messwerte'); _gsMesswerteAnhaengen(g, [{ metric: 'soil_moisture', ts: T(3, 5), wert: 41 }, { metric: 'soil_moisture', ts: new Date(Date.now() - 36e5).toISOString(), wert: 0, quality: 0 }], {}); if (gsGartenSensoren(gardens[0]).length) f.push('alt oder gestört als heute: ' + JSON.stringify(gsGartenSensoren(gardens[0])));
        const p = _gsFilmPruefen({ titel: 'x', szenen: [{ werk: 'wasser', von: 10, bis: 20 }] }, W); if (p.szenen[0].giessen !== null || p.szenen[0].szenario !== null) f.push('fehlende Angabe wird erfunden'); gsSimOeffnen(plan); for (let n = 0; n < 100 && !window._gsSim; n++) await warte(100); const S = window._gsSim; if (!S) return { ok: false, warum: 'Simulation geht nicht auf' }; S.film({ titel: 'x', szenen: [{ werk: 'wasser', von: 10, bis: 20 }] }); if (S.welt().opt.giessen !== 'regen') f.push('Animation giesst, obwohl der Plan nur Regen kennt'); S.filmZu();
        return { ok: !f.length, warum: f.join(' · ') };
      } finally { try { gsSimZu(); } catch (_) {} K.forEach(k => { if (alt[k] == null) localStorage.removeItem(k); else localStorage.setItem(k, alt[k]); }); gardens = ag; plantings = ap; }
    },
  },
  {
    name: 'T14 · Ein Nein bleibt ein Nein: ganze Listen, Mundart, „weder … noch“, Familien, „Tomatenallergie“; eine unbekannte Allergie steht als Warnung im Plan; Alltagswörter und Kommazahlen erfinden nichts',
    lauf: () => {
      const f = [], P = (w, x) => { const r = gsP4Wunsch(w, x || ''); return Object.keys(r.muss).map(k => (r.muss[k].kg || r.muss[k].n || '') + k).concat(Object.keys(r.nicht).map(k => '-' + k)).join(); }, ist = (w, s) => { const h = P(w); if (h !== s) f.push('„' + w + '“ → ' + h); };
      [['Allergie gegen Tomaten, Sellerie, Erdbeeren', '-Tomate,-Schnittsellerie,-Sellerie,-Erdbeere'], ['ohne Zwiebeln, Knoblauch, Lauch', '-Zwiebel,-Knoblauch,-Lauch'], ['no tomatoes, peppers or onions', '-Tomate,-Zwiebel'], ['ohne Tomaten, 3 Gurken', '3Gurke,-Tomate'], ['Tomaten, Salat, keine Gurken, Karotten', 'Tomate,Salat,Karotte,-Gurke'], ['Tomatenallergie, Erdbeerallergie', '-Tomate,-Erdbeere'], ['allergisch auf Nachtschattengewächse', '-Andenbeere,-Aubergine,-Chili,-Kartoffel,-Paprika,-Tomate'], ['celery allergy', '-Schnittsellerie,-Sellerie'], ['Bohnenallergie', '-Buschbohne,-Stangenbohne,-Feuerbohne,-Dicke Bohne'], ['keine Allergien, Tomaten', 'Tomate'], ['weder Tomaten noch Gurken', '-Tomate,-Gurke'], ['kei Tomate, keni Gurke', '-Tomate,-Gurke'], ['nüt mit Tomate', '-Tomate'], ['wir verzichten auf Tomaten', '-Tomate'], ['Tomaten: nein', '-Tomate'], ['Zucchetti bitte weglassen', '-Zucchini'], ['ni tomates ni concombres', '-Tomate,-Gurke'],
        ['nicht nur Tomaten', 'Tomate'], ['statt Tomaten lieber Gurken', 'Gurke,-Tomate'], ['noch mehr Tomaten', 'Tomate'], ['Tomaten vertragen sich mit Basilikum', 'Tomate,Basilikum'], ['Allergien:\nTomaten\nGurken', '-Tomate,-Gurke'], ['2.5 kg Tomaten', '2.5Tomate'], ['5kg Tomaten', '5Tomate'], ['500 g Radieschen', '0.5Radieschen'], ['Ich mache gerne Salat', 'Salat'], ['ich sage mal: bunt', ''], ['sage, thyme', 'Salbei,Thymian'], ['der Schlauch ist lang', ''], ["J'aime les tomates, mais peu de place", 'Tomate'], ['Mais, Tomaten', 'Mais,Tomate']].forEach(x => ist(x[0], x[1]));
      const D = o => Object.assign({ width: 4, length: 3, light: 'full_sun', soil: {}, level: 'medium', season: 'spring', wishes: '', extra: '', _heute: new Date(2027, 2, 10) }, o), pl = gsP4Plan(D({ wishes: 'Tomaten', extra: 'Haselnussallergie' })), a = pl.wish_check.find(x => /Haselnuss/.test(x.t)); if (!a || a.z !== 'nein') f.push('unbekannte Allergie verschwiegen'); if (!gsP4Plan(D({ wishes: 'Tomaten, Quaxelkraut' })).adjusted.some(x => /Quaxelkraut/.test(x))) f.push('Unverstandenes verschwiegen');
      let n = 0; [['Knoblauch. Wir haben einen Hund', 'spring', [2027, 2, 7]], ['Zwiebeln. Wir haben einen Hund', 'summer', [2027, 2, 7]], ['Dicke Bohnen. Kinder und ein Kater', 'spring', [2027, 2, 7]]].forEach(x => { const p = gsP4Plan(D({ width: 2, length: 2, light: 'part_sun', wishes: x[0], season: x[1], _heute: new Date(...x[2]) })); const nur = p.plants.reduce((l, q) => l.concat((q.folge || []).map(y => y.name)), []).filter(y => !p.plants.some(q => q.name === y)); p.wish_check.filter(c => /^(Hund und Katze|Kinder)$/.test(c.t)).forEach(c => { const gift = nur.concat(p.plants.map(q => q.name)).filter(y => /Hund/.test(c.t) ? _gsP4Tier(_gsP4K(y)) : _gsP4Hat(_gsP4K(y), 'K')); if (gift.length) n++; if (gift.length && c.z === 'ja') f.push(c.t + ' trotz ' + gift[0]); }); }); if (!n) f.push('misst nichts: keine giftige Folgekultur');
      if (!gsP4Plan(D({ wishes: 'Salat. Wir haben Kaninchen' })).wish_check.some(c => /Kaninchen/.test(c.t) && /keine Giftangaben/.test(c.g))) f.push('Kaninchen'); if (!gsP4Wunsch('ein Kater', '').ziele.tiere) f.push('Kater');
      return { ok: !f.length, warum: f.slice(0, 8).join(' · ') };
    },
  },
  {
    name: 'T15 · Zeit und Eingaben: „erst ab April“ im Herbst plant das nächste Jahr; ein Ernteschritt widerspricht dem Plan nicht; ▶ hebt „bis Ende Juni leer“ nicht auf; Wiederöffnen behält, was von Hand eingegeben ist; eine schmale Kerbe bleibt frei',
    lauf: async () => {
      const f = [], D = o => Object.assign({ width: 4, length: 3, light: 'full_sun', soil: {}, level: 'medium', season: 'spring', wishes: '', extra: '' }, o), ag = gardens, tw = localStorage.getItem('gs_garden_twin'), alt = _gsPP, ld = [window.gsPPfetchWeather, window.gsPPloadAgronomy];
      try {
        [['autumn', 'erst ab April, Tomaten', [2027, 9, 5]], ['autumn', 'erst ab März, Tomaten', [2027, 8, 25]], ['summer', 'erst ab Mitte Mai, Tomaten', [2027, 7, 5]]].forEach(x => { const p = gsP4Plan(D({ season: x[0], wishes: x[1], _heute: new Date(...x[2]) })); if (!p.plants.some(q => q.name === 'Tomate' && q.plant_date.slice(0, 4) === '2028') || p.zeitraum.jahr !== 2028) f.push(x[1] + ': ' + p.plants.length + ' Pflanzen, Jahr ' + p.zeitraum.jahr); });
        let n = 0; [[1500, 'Wintergemüse', 'summer', [2027, 7, 5], true], [900, 'Grünkohl, Nüsslisalat', 'summer', [2027, 7, 5], true]].forEach(x => { const p = gsP4Plan(D({ hoehe: x[0], wishes: x[1], season: x[2], greenhouse: x[4], _heute: new Date(...x[3]) })), W = gsPlanWelt(p); W.band().kul.forEach((b, j) => { if (b.ernte && Math.abs(b.ernte[1] - W.kul[j].er) > 31) f.push(W.kul[j].e.name + ': Spanne ' + Math.round(b.ernte[1] - W.kul[j].er) + ' Tage neben dem Plan'); }); gsPlanSchritte(p, W).filter(s => s.art === 'ernte').forEach(s => { const l = p.plants.filter(q => q.name === s.wer).concat(p.plants.reduce((a, q) => a.concat((q.folge || []).filter(y => y.name === s.wer)), [])); n++; if (!l.some(q => Math.abs(_gsTage(_gsPD(q.harvest_from), s.d)) <= 31)) f.push(s.titel + ' am ' + _gsDayKey(s.d) + ', Plan ' + l.map(q => q.harvest_from)); }); }); if (!n) f.push('keine Ernteschritte');
        const d = D({ width: 3, length: 1, season: 'winter', wishes: 'Basilikum, Radieschen, bis Ende Juni leer', _heute: new Date(2027, 1, 10) }), p0 = gsP4Plan(d), wer = p0.plants[0].name, r = _gsP4Stabil(p0, d, {}, { [wer]: 7 }), p1 = r && (r.plan || r); if (!p0.plants.length || !p1 || !p1.plants) f.push('▶ misst nichts: ' + Object.keys(r || {})); else if (p1.plants.some(q => q.harvest_to > '2027-06-30')) f.push('▶ über den 30. Juni: ' + p1.plants.map(q => q.name + ' ' + q.harvest_to));
        const fl = gsP4Flaeche(12, 6, '', [[0, 0], [5.9, 0], [6.15, 3], [6.4, 0], [12, 0], [12, 6], [0, 6]], null, {}); if (fl.beete.some(b => b.x < 6.14 && b.x + b.w > 6.16 && b.y < 2.7)) f.push('Kerbe überbaut');
        localStorage.removeItem('gs_garden_twin'); window.gsPPfetchWeather = async () => {}; window.gsPPloadAgronomy = async () => {}; gardens = [{ id: 'g', name: 'G', width: 5, length: 2, light: 'part_sun', soil: 'loam' }]; _gsPP = { step: 1, hand: {}, quelle: {} }; openGardenAI(); const E = { 'pp-width': '7', 'pp-length': '4', 'pp-shape': 'L-Form', 'pp-light': 'shade', 'pp-soil-ph': 'acidic' }; Object.keys(E).forEach(i => { const e = document.getElementById(i); if (e.tagName === 'SELECT' && !Array.from(e.options).some(o => o.value === E[i])) E[i] = e.options[e.options.length - 1].value; e.value = E[i]; e.dispatchEvent(new Event('input', { bubbles: true })); e.dispatchEvent(new Event('change', { bubbles: true })); }); closeModal('modal-planner-pro'); openGardenAI(); Object.keys(E).forEach(i => { if (document.getElementById(i).value !== E[i]) f.push(i + ': ' + document.getElementById(i).value + ' statt ' + E[i]); });
        return { ok: !f.length, warum: f.slice(0, 8).join(' · ') };
      } finally { closeModal('modal-planner-pro'); window.gsPPfetchWeather = ld[0]; window.gsPPloadAgronomy = ld[1]; gardens = ag; _gsPP = alt; if (tw) localStorage.setItem('gs_garden_twin', tw); }
    },
  },
  {
    name: 'T16 · Start: im Hintergrund rechnet niemand das 3D-Modell; sobald der Garten offen ist, steht die Karte da',
    lauf: async () => {
      const f = [], ag = gardens, echt = window.gsGartenModell, wo = (document.querySelector('.screen.active') || {}).id || 'screen-home'; let n = 0;
      try { gardens = [{ id: 'g', name: 'G', width: 5, length: 2, light: 'part_sun', soil: 'loam' }]; window.gsGartenModell = g => { n++; return echt(g); }; switchTab('home'); await renderGarden(); if (n) f.push('im Hintergrund ' + n + '-mal gerechnet'); switchTab('garden'); await new Promise(r => setTimeout(r, 300)); if (!n || !document.querySelector('#garden-list .gs-g3[data-g3="g"]')) f.push('Garten offen, aber keine Karte'); return { ok: !f.length, warum: f.join(' · ') }; }
      finally { window.gsGartenModell = echt; gardens = ag; switchTab(wo.replace('screen-', '')); }
    },
  },
  {
    name: 'V4 · selbst gezeichnet: der Umriss aus der Zeichenfläche ergibt Beete, die ganz darin liegen, und einen Plan mit Pflanzen',
    lauf: async () => {
      const f = [], alt = { tw: localStorage.getItem('gs_garden_twin'), w: window.gsPPfetchWeather, a: window.gsPPloadAgronomy, p: window.gsPromptModal, n: window.prompt };
      try {
        localStorage.removeItem('gs_garden_twin'); window.gsPPfetchWeather = async () => {}; window.gsPPloadAgronomy = async () => {}; window.prompt = () => '6'; window.gsPromptModal = async () => '6'; openGardenAI(true);
        _gsPP.canvasPoints = [{ x: 40, y: 40 }, { x: 280, y: 40 }, { x: 280, y: 100 }, { x: 160, y: 100 }, { x: 160, y: 180 }, { x: 40, y: 180 }]; await gsPPcanvasDone(); const u = _gsPP.umriss; if (!u || u.length !== 6) return { ok: false, warum: 'kein Umriss: ' + JSON.stringify(u) };
        await gsPPrun({ ohneKi: true }); const pl = _gsPP.plan, drin = _gsP4Drin({ art: 'recht' }, 0, 0, u); if (!pl.beds.length || !pl.plants.length) f.push(pl.beds.length + ' Beete, ' + pl.plants.length + ' Felder'); pl.beds.forEach(b => { [[0.05, 0.05], [b.w - 0.05, 0.05], [0.05, b.h - 0.05], [b.w - 0.05, b.h - 0.05]].forEach(e => { if (!drin(b.x + e[0], b.y + e[1])) f.push(b.label + ' ragt hinaus'); }); });
        return { ok: !f.length, warum: f.join(' · '), info: pl.beds.length + ' Beete, ' + pl.plants.length + ' Felder' };
      } finally { closeModal('modal-planner-pro'); window.gsPPfetchWeather = alt.w; window.gsPPloadAgronomy = alt.a; window.gsPromptModal = alt.p; window.prompt = alt.n; if (alt.tw) localStorage.setItem('gs_garden_twin', alt.tw); }
    },
  },
  {
    name: 'V4 · der ganze Weg (gsPPrun): ohne KI steht ein Plan mit Band da, mit KI ohne Band; Wünsche, Beetplan, Simulation und Anpassen sind da; „ohne Tomaten" und − / ✕ rechnen ohne Anfrage neu',
    lauf: async () => {
      const f = [], alt = { ai: window.callAI, w: window.gsPPfetchWeather, a: window.gsPPloadAgronomy, tw: localStorage.getItem('gs_garden_twin') }; let rufe = 0, auftrag = '';
      try {
        localStorage.removeItem('gs_garden_twin'); window.gsPPfetchWeather = async () => {}; window.gsPPloadAgronomy = async () => {}; openGardenAI(); const s = (i, v) => { const e = document.getElementById(i); e.value = v; e.dispatchEvent(new Event('input')); };
        s('pp-width', '4'); s('pp-length', '3'); s('pp-light', 'full_sun'); s('pp-season', 'winter'); gsPPgoStep(4); s('pp-wishes', 'Tomaten, Salat <img src=x onerror="window.__pwned=1">'); s('pp-extra', 'ohne Kürbis'); gsPPverstehen();
        if (!/Tomate ab /.test(document.getElementById('pp-verstanden').textContent)) f.push('Live-Anzeige nennt Tomate nicht'); if (document.querySelectorAll('#pp-saison-chips button').length < 8) f.push('keine Auswahl „wächst jetzt"');
        window.callAI = async (m) => { rufe++; auftrag = m[0].content; throw new Error('Failed to fetch'); }; const res = document.getElementById('pp-plan-result');
        await gsPPrun(); if (!/Dein Plan steht trotzdem/.test(res.innerText)) f.push('kein Band beim Ausfall'); if (rufe !== 1 || !/ERLAUBT: /.test(auftrag) || !/VERBOTEN: Kürbis/.test(auftrag)) f.push('Auftrag: ' + rufe + ' · ' + auftrag.slice(0, 80));
        [['Simulation', /Simulation ansehen/], ['Wünsche', /Deine Wünsche — \d+ von \d+/], ['Beetplan', /Beetplan im Massstab/]].forEach(x => { if (!x[1].test(res.textContent)) f.push(x[0] + ' fehlt'); }); await new Promise(r => setTimeout(r, 60)); if (!res.querySelector('#gs-bb-feld canvas') || res.querySelectorAll('#gs-bb-feld .gs-bb-l span').length !== _gsBB.B.liste.length || Array.from(res.querySelectorAll('#gs-bb-feld .gs-bb-l span')).some(x => !x.textContent)) f.push('Beetplan ohne Beschriftung');
        window.callAI = async () => { rufe++; return '{"plants":[{"name":"Mangold","note":"passt"}],"summary":"Schöner Plan"}'; }; await gsPPrun(); if (/trotzdem/.test(res.innerText)) f.push('Band trotz Antwort'); if (!_gsPP.plan.plants.some(p => p.name === 'Mangold')) f.push('Mangold der KI fehlt');
        rufe = 0; await gsPPRefine('ohne Tomaten, mehr Salat'); const salat = _gsPP.plan.plants.reduce((a, p) => a + (p.name === 'Salat' ? p.count : 0), 0); if (rufe) f.push('verstandener Wunsch fragt die KI'); if (_gsPP.plan.plants.some(p => p.name === 'Tomate' || (p.folge || []).some(q => q.name === 'Tomate'))) f.push('Tomate noch da');
        const kn = Array.from(res.querySelectorAll('.gs-p4-mini')).filter(b => /^Salat entfernen/.test(b.getAttribute('aria-label')))[0]; if (!kn) f.push('Knopf „Salat entfernen" fehlt'); else { kn.click(); if (_gsPP.plan.plants.some(p => p.name === 'Salat')) f.push('Salat nach ✕ noch da'); }
        const g = _gsPP.plan.plants.length; gsPPClimateScenario('cold'); if (!_gsPP.data._szenario || rufe) f.push('Szenario nicht gerechnet'); if (window.__pwned) f.push('Fremdtext lief als Code');
        const kopie = JSON.parse(JSON.stringify(_gsPP.plan)); _gsPlanAufbereiten(kopie, _gsPP.data); if (JSON.stringify(kopie.plants.map(p => [p.name, p.x_m, p.y_m])) !== JSON.stringify(_gsPP.plan.plants.map(p => [p.name, p.x_m, p.y_m]))) f.push('ein gespeicherter Plan verschiebt sich beim Öffnen');
        return { ok: !f.length, warum: f.join(' · '), info: salat + '× Salat nach „mehr Salat", ' + g + ' Felder' };
      } finally { window.callAI = alt.ai; window.gsPPfetchWeather = alt.w; window.gsPPloadAgronomy = alt.a; if (alt.tw) localStorage.setItem('gs_garden_twin', alt.tw); closeModal('modal-planner-pro'); }
    },
  },
  {
    name: 'V4 · Garten-Scan: Vorhandenes bleibt stehen, Neues liegt in den gescannten Beeten und nie darauf, Sonnenhungriges nicht im gemessenen Schatten, wenn die Sonne reicht',
    lauf: () => {
      const f = [], alt = localStorage.getItem('gs_garden_twin'), t = { v: 1, uid: _gsPersonJetzt(), ts: Date.now(), bed: { width_m: 6, length_m: 3 }, plants: [{ id: 'a', name: 'Rosmarin', x_m: 0.2, y_m: 0.2, w_m: 0.5, h_m: 0.5 }], beds: [{ label: 'A', x_m: 0, y_m: 0, w_m: 1.2, h_m: 3 }, { label: 'B', x_m: 2, y_m: 0, w_m: 1.2, h_m: 3 }, { label: 'C', x_m: 4, y_m: 0, w_m: 1.6, h_m: 3 }], zones: [{ kind: 'Schatten', x_m: 0, y_m: 0, w_m: 1.2, h_m: 3 }] };
      localStorage.setItem('gs_garden_twin', JSON.stringify(t));
      try {
        const d = { width: 6, length: 3, shape: 'Rechteck', light: 'full_sun', soil: {}, level: 'medium', season: 'winter', wishes: 'Tomaten, Salat, Zucchini', extra: '', _twinPasst: true, _heute: new Date(2026, 11, 22) }, p = gsP4Plan(d); delete p._C; delete p._W; _gsPlanAufbereiten(p, d);
        const r = p.plants.filter(q => q.existing)[0]; if (!r || r.x_m !== 0.2 || r.y_m !== 0.2) f.push('Rosmarin verschoben');
        p.plants.filter(q => !q.existing).forEach(q => { const b = t.beds.filter(b => q.x_m >= b.x_m - 0.02 && q.x_m + q.w_m <= b.x_m + b.w_m + 0.03 && q.y_m + q.h_m <= 3.03)[0]; if (!b) f.push(q.name + ' neben den Beeten'); if (r && q.x_m < 0.7 && q.x_m + q.w_m > 0.2 && q.y_m < 0.7 && q.y_m + q.h_m > 0.2) f.push(q.name + ' auf dem Rosmarin'); if (b && b.label === 'A' && /Tomate|Zucchini/.test(q.name)) f.push(q.name + ' im Schattenbeet'); });
        ['Tomate', 'Salat', 'Zucchini'].forEach(n => { if (!p.plants.some(q => q.name === n)) f.push(n + ' fehlt'); }); if (!p._licht || !p._beete || p._beete.daneben.length || p._ohnePlatz.length) f.push('Prüfung: ' + JSON.stringify([p._licht, p._beete, p._ohnePlatz]).slice(0, 200));
        return { ok: !f.length, warum: f.join(' · '), info: p.plants.length + ' Felder in 3 Beeten' };
      } finally { if (alt) localStorage.setItem('gs_garden_twin', alt); else localStorage.removeItem('gs_garden_twin'); }
    },
  },
  {
    name: 'V4 · Nachprüfung und Suchlauf: ein gespeicherter Plan mit übereinander liegenden oder hinausragenden Feldern gilt nicht als gerechnet; von acht gewünschten Kulturen steht höchstens ein Gegenspieler-Paar zu nah, und der Plan sagt es',
    lauf: () => {
      const f = [], d = { width: 8, length: 6, shape: 'Rechteck', light: 'full_sun', soil: {}, level: 'medium', season: 'spring', wishes: '6 Tomaten, Kartoffeln, Fenchel, Salat, Zwiebeln, Erbsen, Bohnen, Karotten', extra: '', _heute: new Date(2027, 3, 1) }, p = gsP4Plan(d), P = p.plants; let paare = 0, nah = 0;
      if (!_gsP4Sauber(p)) f.push('guter Plan abgelehnt');
      P.forEach((a, i) => P.forEach((b, j) => { if (j > i && gsP4Paar(_gsP4K(a.name), _gsP4K(b.name)) < 0) { paare++; if (_gsAbstand(a, b) < 0.48) { nah++; if (!p.adjusted.some(t => t.indexOf(a.name) >= 0 && t.indexOf(b.name) >= 0)) f.push(a.name + ' neben ' + b.name + ' — und nichts gesagt'); } } }));
      if (nah > 1) f.push(nah + ' Gegenspieler-Paare zu nah'); if (paare < 3) f.push('nur ' + paare + ' Gegenspieler-Paare — misst nichts');
      const alt = [P[1].x_m, P[1].y_m]; P[1].x_m = P[0].x_m; P[1].y_m = P[0].y_m; if (_gsP4Sauber(p)) f.push('übereinander angenommen'); P[1].x_m = alt[0]; P[1].y_m = alt[1];
      P[0].x_m = 7.9; if (_gsP4Sauber(p)) f.push('hinausragend angenommen'); P[0].x_m = 'x'; if (_gsP4Sauber(p)) f.push('Lage ohne Zahl angenommen');
      return { ok: !f.length, warum: f.join(' · '), info: paare + ' gewünschte Gegenspieler-Paare auf 48 m², ' + nah + ' unter 50 cm und genannt' };
    },
  },
  {
    name: 'V4 · Umfeld des Plans: eine Vorlage landet nie in einem vergangenen Jahr und nimmt Vor- und Nachkultur mit; „Salat“ ist keine Gurke; ein umgesetzter Plan klagt sich nicht selbst an; Masse nennen ihre Herkunft; „Ohne Garten“ holt keinen alten Ort',
    lauf: () => {
      const f = [], S = {}, J = new Date().getFullYear(), merk = ['gs_garden_plans', 'gs_plantings', 'gs_ernte_log', 'gs_pp_garden_location', 'gs_garden_twin']; merk.forEach(k => { S[k] = localStorage.getItem(k); });
      const li = window.sbIsLoggedIn, og = window.gsPPopenSavedPlans, tt = window.gsToast, mp = myPlants, ga = gardens;
      try {
        window.sbIsLoggedIn = () => false; window.gsPPopenSavedPlans = () => {}; window.gsToast = () => {}; localStorage.removeItem('gs_garden_twin');
        const alt = J - 3; localStorage.setItem('gs_garden_plans', JSON.stringify([{ id: 'v4a', title: 'Alt', created: alt + '-03-01T10:00:00Z', plan: { plants: [{ name: 'Tomate', sow_date: alt + '-03-10', plant_date: alt + '-05-16', harvest_from: alt + '-07-20', harvest_to: alt + '-09-30', folge: [{ name: 'Spinat', plant_date: alt + '-10-01' }] }] } }]));
        const v = gsPPvorlageNaechstesJahr('v4a'), t = v && v.plan.plants[0], jn = t && +t.sow_date.slice(0, 4);
        if (!(jn >= J)) f.push('Vorlage im Jahr ' + jn); else if ([t.plant_date, t.harvest_to, t.folge[0].plant_date].some(x => +x.slice(0, 4) !== jn)) f.push('nicht alle Termine mitgenommen: ' + JSON.stringify(t).slice(0, 200));
        if (_gsFamilieVon('Salat') !== 'Korbblütler') f.push('Salat → ' + _gsFamilieVon('Salat')); if (_gsFamilieVon('Bohne') !== 'Hülsenfrüchte') f.push('Bohne → ' + _gsFamilieVon('Bohne')); if (_gsFamilieVon('Xyzkraut') !== null) f.push('Unbekanntes bekommt eine Familie'); { const ar = window._gsAgroRows; window._gsAgroRows = () => [{ crop: 'Bohnenkraut', family: 'Lippenblütler' }, { crop: 'Karotten', family: 'Doldenblütler' }, { crop: 'Tomate', family: 'Nachtschatten' }]; try { if (_gsAgroFind('Bohne') || (_gsAgroFind('Karotte') || {}).crop !== 'Karotten' || (_gsAgroFind('Tomate Cherry') || {}).crop !== 'Tomate') f.push('Kulturdaten: Bohne/Karotte/Tomate falsch zugeordnet'); } finally { window._gsAgroRows = ar; } }
        myPlants = []; localStorage.setItem('gs_ernte_log', '[]');
        const plan = () => ({ plants: [{ name: 'Tomate', family: 'Nachtschattengewächse', sow_date: J + '-03-10' }] }), pf = (o) => localStorage.setItem('gs_plantings', JSON.stringify([Object.assign({ id: 'x', name: 'Tomate', date: J + '-05-16' }, o)]));
        pf({ fromPlan: 'p' }); let p = plan(); _gsPlanFolge(p); if (p._folge && p._folge.konflikt.length) f.push('umgesetzter Plan klagt sich an');
        pf({ date: (J - 1) + '-05-16' }); p = plan(); _gsPlanFolge(p); if (!p._folge || p._folge.konflikt.length !== 1) f.push('Vorjahr nicht gemeldet: ' + JSON.stringify(p._folge));
        gardens = [{ id: 'g1', name: 'Süd<b>beet', width: 3.3, length: 2.2 }]; openGardenAI(); const h = document.getElementById('pp-twin-hint'); if (!/Süd<b>beet/.test(h.textContent) || h.style.display === 'none' || h.querySelector('b b')) f.push('Herkunft der Masse: ' + h.innerHTML);
        localStorage.setItem('gs_pp_garden_location', 'Altdorf-Test'); gsPlanOhneGarten(); document.getElementById('pp-location').value = ''; gsPPgoStep(3); if (/Altdorf-Test/.test(document.getElementById('pp-location').value)) f.push('alter Garten-Ort bei „Ohne Garten“');
        const wu = document.getElementById('pp-wishes'); wu.value = 'Tomaten'; gsPPverstehen(); const ch = () => document.getElementById('pp-saison-chips').textContent; const vor = /Zwiebel|Lauch|Schnittlauch/.test(ch()); wu.value = 'Tomaten, wir haben einen Hund'; gsPPverstehen(); if (!vor) f.push('Knöpfe: ohne Hund kein Lauchgewächs — misst nichts'); if (/Zwiebel|Lauch|Schnittlauch|Knoblauch/.test(ch())) f.push('Knöpfe bieten trotz Hund Lauchgewächse an'); wu.value = '';
        return { ok: !f.length, warum: f.join(' · '), info: 'Vorlage aus ' + alt + ' → ' + jn };
      } finally { window.sbIsLoggedIn = li; window.gsPPopenSavedPlans = og; window.gsToast = tt; myPlants = mp; gardens = ga; merk.forEach(k => { if (S[k] === null) localStorage.removeItem(k); else localStorage.setItem(k, S[k]); }); }
    },
  },
  {
    name: 'V4 · Giftlinie: keine der Kulturen steht in der Liste ab Stufe 3; „Tollkirsche“, „Stechäpfel“, „Roter Holunder“ werden nie zu Kirsche, Apfel, Holunder — als Wunsch gesagt, aus der KI mit Grund abgelehnt; keine giftige Art der Liste kommt über Name oder Latein in den Plan; die Kultur selbst bleibt erreichbar',
    lauf: () => {
      const f = [], K = _gsP4Kulturen(), G = DB.filter(s => _gsListenEintrag(s) && _gsArtAnzeige(s).tox >= 3);
      if (G.length < 250) f.push('nur ' + G.length + ' giftige Arten — misst nichts');
      K.forEach(k => { if (G.some(s => _gsNormLat(s.lat) === _gsNormLat(k.latin))) f.push(k.name + ' ist in der Liste giftig'); if (_gsP4Finde(k.name) !== k || _gsP4Finde(k.name, k.latin) !== k) f.push(k.name + ' nicht mehr erreichbar'); });
      G.forEach(s => { const k = _gsP4Finde(s.name, s.lat); if (k) f.push(s.name + ' → ' + k.name); });
      const W = gsP4Wunsch('Tollkirschen, 3 Stechäpfel, Roter Holunder, 2 Tomaten', ''); if (Object.keys(W.muss).join() !== 'Tomate' || W.giftig.length !== 3 || W.offen.length) f.push('Wunsch: ' + JSON.stringify([W.muss, W.giftig, W.offen]));
      const H = gsP4Wunsch('keine Tollkirsche, Kirschen, Holunder', ''); if (H.giftig.length || !H.muss.Kirsche || !H.muss.Holunder) f.push('harmlos: ' + JSON.stringify([H.muss, H.giftig]));
      const d = { width: 5, length: 4, shape: 'Rechteck', light: 'full_sun', soil: {}, level: 'medium', season: 'spring', wishes: 'Tollkirschen, Salat', extra: '', _heute: new Date(2027, 3, 1) }, e = gsP4Plan(d);
      const p = _gsP4KiEinarbeiten(e, { plants: [{ name: 'Tollkirsche', latin: 'Atropa belladonna' }, { name: 'Petersilie', latin: 'Conium maculatum' }, { name: 'Maiglöckchen', latin: 'Convallaria majalis' }, { name: 'Salat', sorte: 'Tollkirsche', note: 'Passt gut neben Stechapfel.' }] }, d);
      ['Tollkirsche', 'Petersilie', 'Maiglöckchen'].forEach(n => { if (!p.ki.rejected.some(a => a.name === n && a.grund === 'giftig')) f.push(n + ' nicht als giftig abgelehnt: ' + JSON.stringify(p.ki.rejected)); });
      if (/Atropa|Conium|Convallaria|Stechapfel/.test(JSON.stringify(p.plants)) || p.plants.some(x => /Tollkirsche/.test(x.name + x.variety))) f.push('giftiger Name im Plan'); if (!p.wish_check.some(w => w.z === 'nein' && /Tollkirschen/.test(w.t))) f.push('Wunsch-Prüfung sagt nichts zur Tollkirsche');
      return { ok: !f.length, warum: f.slice(0, 6).join(' · '), info: G.length + ' giftige Einträge, keiner wird eine Kultur · ' + K.length + ' Kulturen erreichbar' };
    },
  },
  {
    name: 'V4 · Sonnenstand gegen bekannte Werte (47° N: 66,4° am 21. Juni, 19,6° am 21. Dezember) und Schatten: hinter der Tomate weniger Stunden als davor',
    lauf: () => {
      const f = [], g = 180 / Math.PI, j = gsP4Sonne(new Date(2027, 5, 21), 12, 47).hoehe * g, d = gsP4Sonne(new Date(2027, 11, 21), 12, 47).hoehe * g; if (Math.abs(j - 66.4) > 0.6) f.push('Juni ' + j.toFixed(1)); if (Math.abs(d - 19.6) > 0.6) f.push('Dezember ' + d.toFixed(1));
      const m = gsP4Sonne(new Date(2027, 5, 21), 8, 47).azimut, a = gsP4Sonne(new Date(2027, 5, 21), 17, 47).azimut; if (!(m < 0 && a > 0)) f.push('Morgensonne nicht im Osten');
      const b = [{ x: 0, y: 1, w: 4, h: 0.6, hoch: 1.8 }], N = [0, -1], nord = gsP4Sonnenstunden(b, 2, 0.6, new Date(2027, 3, 20), 47, N, 0), sued = gsP4Sonnenstunden(b, 2, 2.2, new Date(2027, 3, 20), 47, N, 0), frei = gsP4Sonnenstunden([], 2, 1, new Date(2027, 3, 20), 47, N, 0); if (!(nord < sued - 2 && sued <= frei)) f.push('nördlich ' + nord + ' h, südlich ' + sued + ' h, frei ' + frei + ' h');
      return { ok: !f.length, warum: f.join(' · '), info: 'nördlich ' + nord + ' h · südlich ' + sued + ' h · frei ' + frei + ' h' };
    },
  },
  {
    name: 'V4 · Simulation: öffnet, wächst durchs Jahr, zoomt bis unter 40 cm an eine Pflanze, Karte und Sonnenstunden rechnen, Boden wird durchsichtig — und Schliessen gibt alles frei',
    lauf: async () => {
      const f = [], warte = ms => new Promise(r => setTimeout(r, ms)); if (typeof THREE === 'undefined') return { ok: false, warum: 'Three.js fehlt im Prüfstand' };
      const plan = gsP4Plan({ width: 3, length: 2, shape: 'Rechteck', light: 'full_sun', soil: {}, level: 'medium', season: 'winter', wishes: '3 Tomaten, Karotten', extra: '', _heute: new Date(2026, 11, 22) }); delete plan._C; delete plan._W; window._gsPP = { plan: plan, data: {} };
      gsSimOeffnen(plan); for (let i = 0; i < 60 && !window._gsSim; i++) await warte(100); const S = window._gsSim, weit = S ? S.kamera.r : 0; if (!S) return { ok: false, warum: 'geht nicht auf: ' + ((document.getElementById('gs-sim') || {}).innerText || '').slice(0, 120) };
      const i = S.besetzung.liste.findIndex(e => e.name === 'Tomate'), e = S.besetzung.liste[i], gr = d => { S.tag(d); return e.z.s; }, a = gr(e.von + 5), b = gr(e.von + 40), c = gr(e.ernte + 5), rf = e.z.reif; if (!(a < b && b < c && c > 0.85)) f.push('wächst nicht: ' + [a, b, c].map(x => x.toFixed(2))); if (rf < 0.9) f.push('zur Ernte nicht reif'); S.tag(e.von - 3); if (e.z.da) f.push('steht vor dem Pflanztag da');
      S.zu(i, true); S.zeichne(); { const p = S.pflanze(); if (!(S.kamera.r < weit * 0.75 && p.unten - p.oben > 200)) f.push('kein Anflug: ' + S.kamera.r.toFixed(1) + ' von ' + weit.toFixed(1) + ' m, Pflanze ' + Math.round(p.unten - p.oben) + ' px'); if (p.oben < p.frei - 40 || p.unten > p.karte + 40) f.push('Pflanze hinter Kopf oder Karte: ' + JSON.stringify(p)); } for (let k = 0; k < 12; k++) S.kamera.r *= 0.7; S.zeichne(); if (!(S.kamera.r <= 0.4)) f.push('Zoom endet bei ' + S.kamera.r.toFixed(2) + ' m'); if (!(S.dreiecke() > 1000)) f.push('nichts gezeichnet');
      const info = document.getElementById('gs-sim-info'); if (info.hidden || !/Tomate/.test(info.textContent) || !/Höhe jetzt/.test(info.textContent)) f.push('Karte fehlt');
      document.getElementById('gs-sim-sonne').click(); if (document.getElementById('gs-sim-legende').hidden || !(S.zustand.max > 8)) f.push('Sonnenkarte leer'); document.getElementById('gs-sim-wurzel').click(); if (!S.zustand.wurzel) f.push('Boden bleibt zu');
      const zu = gsZurueck(); await warte(50); if (document.getElementById('gs-sim') || window._gsSim) f.push('Zurück schliesst nicht (' + zu + ')');
      return { ok: !f.length, warum: f.join(' · '), info: 'Höhe ' + [a, b, c].map(x => Math.round(x * 100) + ' %').join(' → ') };
    },
  },
  // ── Voraussicht (docs/VORAUSSICHT.md): Tagesrechnung, Werkzeuge, Filme, drei Sichten ──
  {
    name: 'VS · Rechnung: ein normales Jahr trifft den Plan, Wärme zieht vor, Kälte bremst, Dürre kostet Wasser, später Frost trifft nur Empfindliches — und der Boden hinkt der Luft nach',
    lauf: () => {
      const f = [], plan = gsP4Plan({ width: 4, length: 3, shape: 'Rechteck', light: 'full_sun', soil: { type: 'loam' }, level: 'medium', season: 'winter', wishes: '4 Tomaten, Karotten, Zwiebeln, Buschbohnen', extra: '', _heute: new Date(2026, 11, 22) });
      const w = o => gsWelt(plan, Object.assign({ jahr: true }, o)), N = w(), l = W => W.kul.reduce((s, k) => s + k.liter, 0), er = (W, n) => W.kul.filter(k => k.e.name === n && !k.e.rolle)[0];
      N.kul.forEach(k => { if (!k.e.dauer && k.soll && k.ernteM != null && Math.abs(k.ernteM - k.er) > 6) f.push('normales Jahr: ' + k.e.name + ' ' + (k.ernteM - k.er) + ' Tage neben dem Plan'); });
      const t0 = er(N, 'Tomate').ernteM, tw = er(w({ szenario: 'warm' }), 'Tomate').ernteM, tk = er(w({ szenario: 'kalt' }), 'Tomate').ernteM; if (!(tw < t0 - 2) || (tk != null && !(tk > t0 + 2))) f.push('Tomate normal ' + t0 + ' · warm ' + tw + ' · kalt ' + tk);
      if (!(l(w({ szenario: 'trocken' })) > l(N) * 1.05)) f.push('trocken braucht nicht mehr Wasser'); if (!(l(w({ mulch: true })) < l(N) * 0.95)) f.push('Mulch spart nichts: ' + Math.round(l(w({ mulch: true }))) + ' statt ' + Math.round(l(N)) + ' l'); if (l(w({ giessen: 'regen' })) !== 0) f.push('„nur Regen“ giesst');
      const F = w({ szenario: 'spaetfrost' }); if (er(F, 'Tomate').kaputt == null || er(F, 'Zwiebel').kaputt != null || er(N, 'Tomate').kaputt != null) f.push('Spätfrost: Tomate ' + er(F, 'Tomate').kaputt + ', Zwiebel ' + er(F, 'Zwiebel').kaputt);
      const mi = (a, m) => { let s = 0, n = 0; for (let i = 0; i < N.tage; i++) { const d = N.datum(i); if (d.getFullYear() === 2027 && d.getMonth() === m) { s += a[i]; n++; } } return s / n; }; if (!(mi(N.bt, 0) < 5 && mi(N.bt, 6) > 16 && mi(N.bt, 9) > mi(N.t, 9))) f.push('Boden Jan ' + mi(N.bt, 0).toFixed(1) + ' Jul ' + mi(N.bt, 6).toFixed(1));
      ['t', 'bt', 'bw', 'r', 'et', 'pilz'].forEach(k => { for (let i = 0; i < N.tage; i++) if (!isFinite(N[k][i])) { f.push(k + ' ohne Zahl am Tag ' + i); break; } }); const b = N.band(), x = b.kul[N.kul.indexOf(er(N, 'Tomate'))].ernte; if (!x || !(x[0] <= x[1] && x[1] <= x[2] && x[2] - x[0] > 3)) f.push('keine Bandbreite');
      const h = gsWelt(Object.assign({}, plan, { klima: { lat: 46.8, lon: 9.8, hoehe_m: 1550 } }), { jahr: true }), ju = (() => { let s = 0, n = 0; for (let i = 0; i < h.tage; i++) if (h.datum(i).getMonth() === 6) { s += h.t[i]; n++; } return s / n; })(); if (!(ju < mi(N.t, 6) - 4)) f.push('Davos so warm wie Zürich: ' + ju.toFixed(1));
      return { ok: !f.length, warum: f.slice(0, 5).join(' · '), info: 'Tomate ' + _gsDatJ(N.datum(t0)) + ', warm ' + (tw - t0) + ' Tage' };
    },
  },
  {
    name: 'VS · Herkunft: der Sensor geht vor dem Wetterdienst, dieser vor dem Klima; eine alte Vorhersage, ein fremder Ort und ein unplausibler Wert zählen nicht',
    lauf: () => {
      const f = [], T = Date.now(), alt = ['gs_welt_wetter', 'gs_geraete', 'gs_messwerte'].map(k => [k, localStorage.getItem(k)]), g = { id: 'gVS', name: 'V', width: 3, length: 2, soil: 'loam', kind: 'freiland' };
      const c = { ts: T, lat: 47.4, lng: 8.5, hoehe: 440, t0: _gsDayKey(new Date(T - 20 * 864e5)), tx: Array(36).fill(9), tn: Array(36).fill(3), r: Array(36).fill(2), so: Array(36).fill(3), bt: Array(36).fill(7), bf: Array(36).fill(25) };
      const mach = () => gsWelt({ garten: g, heute: _gsPD(_gsDayKey()), bed: { width_m: 3, length_m: 2 }, beds: [{ x: 0, y: 0, w: 3, h: 2 }], plants: [{ name: 'Spinat', plant_date: _gsDayKey(new Date(T - 15 * 864e5)), x_m: 0, y_m: 0, w_m: 1, h_m: 1, count: 5, id: 'x' }], klima: { lat: 47.4, lon: 8.5 }, dinge: [], sensoren: [], faellig: {}, art: 'freiland' }), q = (W, d) => W.q[W.ix(_gsP4Plus(_gsPD(_gsDayKey()), d))];
      localStorage.removeItem('gs_welt_wetter'); localStorage.setItem('gs_geraete', '[]'); if ((q(mach(), -2) & 3) !== 3) f.push('ohne Daten nicht „Klima“');
      localStorage.setItem('gs_welt_wetter', JSON.stringify(c)); let W = mach(); if ((q(W, -2) & 3) !== 1 || (q(W, 3) & 3) !== 2 || (q(W, 40) & 3) !== 3) f.push('Wetterdienst: ' + [q(W, -2), q(W, 3), q(W, 40)]); if (Math.abs(W.t[W.ix(_gsP4Plus(_gsPD(_gsDayKey()), 3))] - 6) > 0.01) f.push('Vorhersage nicht übernommen');
      localStorage.setItem('gs_welt_wetter', JSON.stringify(Object.assign({}, c, { ts: T - 72 * 36e5 }))); if ((q(mach(), 3) & 3) !== 3) f.push('drei Tage alte Vorhersage gilt noch'); localStorage.setItem('gs_welt_wetter', JSON.stringify(Object.assign({}, c, { lat: 46 }))); if ((q(mach(), -2) & 3) !== 3) f.push('Wetter eines anderen Orts gilt'); localStorage.setItem('gs_welt_wetter', JSON.stringify(c));
      localStorage.setItem('gs_geraete', JSON.stringify([{ id: 'd1', kind: 'sensor', name: 'S', garden_id: 'gVS', status: 'active' }])); localStorage.setItem('gs_messwerte', JSON.stringify([[0, 11, 2], [1, 11, 2], [1, 55, 1]].map(x => ({ geraet_id: 'd1', metric: 'soil_temp', wert: x[1], quality: x[2], ts: new Date(T - x[0] * 864e5).toISOString() })))); W = mach(); const i = W.ix(_gsP4Plus(_gsPD(_gsDayKey()), -1)); if (Math.abs(W.bt[i] - 11) > 0.01 || _gsWeltQuelle(W, i, 'bt').t !== 'Sensor') f.push('Sensor: ' + W.bt[i] + ' ' + _gsWeltQuelle(W, i, 'bt').t); if (!gsFilmVorschlaege(W).some(x => x.id === 'sensor')) f.push('kein Film aus den Messwerten');
      alt.forEach(x => x[1] == null ? localStorage.removeItem(x[0]) : localStorage.setItem(x[0], x[1])); return { ok: !f.length, warum: f.join(' · ') };
    },
  },
  {
    name: 'VS · Nachbarn: jedes Paar hat einen Grund und sagt, wie sicher er ist; wer hilft, steht vorn — Tomate und Kartoffel stören sich, ein Prozentwert steht nirgends',
    lauf: () => {
      const f = [], K = n => _gsP4K(n), G = (a, b) => gsNachbarGrund(K(a), K(b)); let r = G('Kartoffel', 'Tomate'); if (r.q !== -1 || !/faeule|fäule/i.test(r.l[0].t)) f.push('Tomate/Kartoffel: ' + JSON.stringify(r.q)); r = G('Stangenbohne', 'Mais'); if (!r.l.some(x => x.von.name === 'Mais' && /Stütze/.test(x.t)) || !r.l.some(x => x.von.name === 'Stangenbohne' && /Stickstoff/.test(x.t))) f.push('Mais/Bohne'); r = G('Karotte', 'Zwiebel'); if (r.q !== 1 || r.l.some(x => x.s !== 'u')) f.push('Karotte/Zwiebel gilt als belegt');
      let n = 0; const L = _gsP4Kulturen(); L.forEach((a, i) => L.forEach((b, j) => { if (j <= i) return; const p = gsP4Paar(a, b), g = gsNachbarGrund(a, b); if (p && (!g.l.length || g.q !== p)) f.push(a.name + '/' + b.name + ' ohne Grund'); if (p < 0 && g.q !== -1) f.push(a.name + '/' + b.name + ' geschönt'); g.l.forEach(x => { n++; if (!GS_NACHBAR_SICHER[x.s] || String(x.t).length < 12 || /%|Prozent/.test(x.t)) f.push('Beleg fehlt: ' + x.t); }); })); return { ok: !f.length, warum: f.slice(0, 5).join(' · '), info: n + ' Gründe' };
    },
  },
  {
    name: 'VS · Animationen: die App versteht Boden, Wetter, Pflanze, Zeit und „ohne Giessen“, sagt es bei Unsinn, und ein Drehbuch aus fremder Hand kommt nur durchs Tor',
    lauf: () => {
      const f = [], plan = gsP4Plan({ width: 4, length: 3, shape: 'Rechteck', light: 'full_sun', soil: {}, level: 'medium', season: 'winter', wishes: '4 Tomaten, Karotten', extra: '', _heute: new Date(2026, 11, 22) }), W = gsWelt(plan), w = t => gsFilmWunsch(t, W), s0 = t => (w(t).film || { szenen: [{}] }).szenen[0], dat = s => _gsDayKey(_gsP4Plus(W.B.start, s));
      let s = s0('Bodentemperatur im April'); if (s.werk !== 'boden' || dat(s.von) !== '2027-04-01' || dat(s.bis) !== '2027-04-30') f.push('Boden April: ' + JSON.stringify([s.werk, dat(s.von), dat(s.bis)])); s = s0('Wie trocken wird es im August ohne Giessen?'); if (s.werk !== 'wasser' || s.giessen !== 'regen') f.push('ohne Giessen'); s = s0('Zeig mir die Tomaten'); if (s.pflanze !== 'Tomate' || s.blick !== 'pflanze') f.push('Pflanze'); s = s0('Was passiert bei Spätfrost?'); if (s.szenario !== 'spaetfrost') f.push('Szenario');
      if (w('blabla xyz').film || !w('blabla xyz').grund) f.push('Unsinn ergibt einen Film'); if (!/Aubergine/.test(JSON.stringify(w('Zeig mir die Auberginen im Juli').verstanden))) f.push('fehlende Kultur nicht genannt');
      const b = _gsFilmPruefen({ titel: '<img src=x onerror=alert(1)>Titel', szenen: [{ werk: 'constructor', von: '2027-05-01', bis: '2027-06-01', sek: 1e9, blick: '__proto__', szenario: 'x', text: 'Es sind 40 Grad' }, { von: 'gestern' }, null, { werk: 'boden', von: '1999-01-01', bis: '2099-01-01', stunde: 'x', text: 'Der Boden wird warm' }].concat(Array(30).fill({ von: 1, bis: 2 })) }, W, true);
      if (!b || b.szenen.length > 10 || b.szenen[0].werk !== null || b.szenen[0].sek > 24 || b.szenen[0].blick !== 'ganz' || b.szenen[0].text !== '' || /[<>]/.test(b.titel) || b.szenen[1].von !== 0 || b.szenen[1].bis !== W.B.tage || b.szenen[1].text !== 'Der Boden wird warm') f.push('Tor: ' + JSON.stringify(b && b.szenen.slice(0, 2)));
      const V = gsFilmVorschlaege(W); V.forEach(v => { const p = _gsFilmPruefen(v.film, W), r = p && _gsFilmPruefen(JSON.parse(JSON.stringify(_gsFilmRoh(p, W))), W); if (!p || p.szenen.length !== v.film.szenen.length) f.push(v.id + ' fällt durchs eigene Tor'); else if (JSON.stringify(r.szenen.map(x => [x.werk, Math.round(x.von), x.pflanze, x.szenario])) !== JSON.stringify(p.szenen.map(x => [x.werk, Math.round(x.von), x.pflanze, x.szenario]))) f.push(v.id + ' übersteht das Speichern nicht'); }); if (V.length < 6) f.push('nur ' + V.length + ' Vorschläge');
      return { ok: !f.length, warum: f.slice(0, 5).join(' · '), info: V.length + ' Vorschläge' };
    },
  },
  {
    name: 'VS · Umsetzen und Jahr: im Dezember geplant liegt alles im richtigen Jahr, in der richtigen Reihenfolge und am richtigen Wochentag; Haken bleiben; Fremdtext bleibt Text',
    lauf: () => {
      const f = [], d = { width: 4, length: 3, shape: 'Rechteck', light: 'full_sun', soil: { type: 'loam' }, level: 'medium', season: 'winter', wishes: '3 Tomaten, Erdbeeren, Salat, Karotten', extra: '' }, H = _gsPD(_gsDayKey()), plan = gsP4Plan(Object.assign({ _heute: new Date(H.getFullYear(), 11, 22) }, d)), J = H.getFullYear() + 1; delete plan._C; delete plan._W; const alt = _gsPP.plan; _gsPP.plan = plan; const W = gsPlanWelt(plan), S = gsPlanSchritte(plan, W), id = _gsPPplanId(plan) + '#schritte';
      S.forEach((s, i) => { if (i && s.d < S[i - 1].d) f.push('Reihenfolge: ' + s.titel); }); const erstP = S.filter(s => s.art === 'pflanzen')[0]; if (erstP.d.getFullYear() !== J) f.push('erste Pflanzung ' + _gsDayKey(erstP.d)); if (!S.some(s => s.art === 'bereit' && s.d <= erstP.d)) f.push('Einkauf nach dem Pflanzen'); S.filter(s => s.art === 'ernte').forEach(s => { const p = S.filter(x => /pflanzen|folge/.test(x.art) && x.wer === s.wer)[0]; if (p && p.d >= s.d) f.push(s.wer + ' geerntet vor dem Pflanzen'); }); if (new Set(S.map(s => s.id)).size !== S.length) f.push('Schritt-Kennungen doppelt');
      document.querySelectorAll('#gs-planschritte,#gs-ueberblick,#gs-jahr').forEach(x => x.remove());   // ein frueherer Fall liess seinen Plan stehen
      const box = document.createElement('div'); document.body.appendChild(box); box.innerHTML = gsPlanUeberblickBlock(plan) + gsPlanSchritteBlock(plan) + gsPlanJahrBlock(plan); const t = box.textContent; if (!t.includes('Dein Gartenjahr ' + J)) f.push('Titeljahr'); if (!t.includes('Frühling ' + J) || !t.includes('Sommer ' + J)) f.push('Jahreszeiten ohne Jahr'); box.querySelectorAll('[data-zeit],.gs-zk b,.gs-jt-k b').forEach(z => { if (!/\d{4}/.test(z.getAttribute('data-zeit') || z.textContent)) f.push('ohne Jahr: ' + z.textContent.slice(0, 20)); }); if (!new RegExp('Erdbeere.{0,60}ab \\d+\\. \\w+ ' + (J + 1)).test(t)) f.push('Erdbeere trägt nicht erst ' + (J + 1)); if (/undefined|NaN|Invalid|null/.test(t)) f.push('Unfug im Text: ' + t.match(/.{20}(undefined|NaN|Invalid|null).{10}/)); const wt = erstP.d.toLocaleDateString(gsLocale(), { weekday: 'short' }).replace('.', ''); if (_gsDatTag(erstP.d).slice(0, wt.length) !== wt) f.push('Wochentag ' + _gsDatTag(erstP.d));
      const y = [...box.querySelectorAll('.gs-jz-y')].map(x => x.textContent); if (!y.includes(String(J))) f.push('Achse ohne Jahr: ' + y); if (!box.querySelector('.gs-jz-s.ernte') || !box.querySelector('.gs-jz-boden')) f.push('Achse leer');
      gsPlanHaken(S[1].id); if (!_gsPPumgesetzt(id)[S[1].id] || !box.querySelector('.gs-sr.fertig') || !/1 von \d+ erledigt/.test(box.textContent)) f.push('Haken geht nicht'); gsPlanHaken(S[1].id); if (_gsPPumgesetzt(id)[S[1].id] || box.querySelector('.gs-sr.fertig')) f.push('Haken geht nicht weg');
      const boese = JSON.parse(JSON.stringify(plan)); boese.plants[0].name = '<img src=x onerror="window.__vs=1">'; boese.plants[0].icon = '"><img src=x onerror="window.__vs=1">'; boese.plants[0].color = 'red;background:url(//x)'; boese.wish_check = [{ z: 'ja', t: '<img src=x>', g: '' }]; box.innerHTML = gsPlanUeberblickBlock(boese) + gsPlanSchritteBlock(boese) + gsPlanJahrBlock(boese); if (box.querySelector('img') || /url\(/.test(box.innerHTML)) f.push('Fremdtext wird Code');
      box.innerHTML = ''; if (gsPlanSchritteBlock({ plants: [{ name: 'Tomate', x_m: 0, y_m: 0, w_m: 1, h_m: 1 }], bed: { width_m: 2, length_m: 2 } }) !== '') f.push('ohne Datum erfindet es Termine'); box.remove(); _gsPP.plan = alt; return { ok: !f.length, warum: f.slice(0, 5).join(' · '), info: S.length + ' Schritte' };
    },
  },
  {
    name: 'VS · Simulation: jedes Werkzeug färbt oder erklärt den Tag, „Was wäre wenn“ sagt den Unterschied, eine Animation läuft bis zum Schluss und stellt danach alles zurück',
    lauf: async () => {
      const f = [], warte = ms => new Promise(r => setTimeout(r, ms)), plan = gsP4Plan({ width: 3, length: 2, shape: 'Rechteck', light: 'full_sun', soil: {}, level: 'medium', season: 'winter', wishes: '3 Tomaten, Karotten, Zwiebeln', extra: '', _heute: new Date(2026, 11, 22) }); delete plan._C; delete plan._W; gsSimOeffnen(plan); for (let i = 0; i < 100 && !window._gsSim; i++) await warte(100); const S = window._gsSim; if (!S) return { ok: false, warum: 'geht nicht auf' }; const q = i => document.getElementById('gs-sim-' + i), tom = S.besetzung.liste.find(e => e.name === 'Tomate');
      S.tag(tom.ernte - 5); const texte = {}; Object.keys(GS_SIM_WERK).forEach(k => { q('w-' + k).click(); texte[k] = q('legende').textContent; if (q('legende').hidden || texte[k].length < 40 || q('w-' + k).getAttribute('aria-pressed') !== 'true') f.push(k + ' zeigt nichts'); if (GS_SIM_WERK[k].kurve && q('verlauf').hidden) f.push(k + ' ohne Kurve'); }); if (new Set(Object.values(texte)).size !== 7) f.push('gleiche Texte'); if (!/Klimamittel|Szenario/.test(texte.boden)) f.push('Herkunft fehlt');
      q('w-pilz').click(); if (S.zustand.werk !== null || !q('legende').hidden) f.push('zweiter Tipp schaltet nicht aus'); q('wenn').click(); if (q('tafel').hidden) f.push('Tafel zu'); q('tafel').querySelector('[data-t="sz:spaetfrost"]').click(); if (!/Erfroren: .*Tomate/.test(q('tafel').textContent)) f.push('Szenario: ' + q('tafel').textContent.slice(-160)); S.tag(tom.von + 60); if (!(tom.z.welk > 0.5)) f.push('erfrorene Tomate steht frisch da'); q('tafel').querySelector('[data-t="sz:"]').click(); S.tag(tom.von + 60); if (tom.z.welk > 0.3) f.push('normales Jahr welkt');
      q('filme').click(); if (q('tafel').querySelectorAll('.gs-sim-filmk').length < 5) f.push('zu wenige Filme'); q('wunsch').value = 'Boden im April'; q('tafel').querySelector('[data-t="bau"]').click(); const vorTag = tom.von + 60; if (q('film').hidden || S.zustand.werk !== 'boden' || !S.filmStand()) f.push('Film startet nicht'); for (let i = 0; i < 400 && S.filmStand() && !S.filmStand().zu; i++) S.filmSchritt(0.1); if (!S.filmStand().zu || !/°C/.test(q('film-satz').textContent)) f.push('Film endet nicht: ' + q('film-satz').textContent); q('film-merk').click(); if (!plan.filme || plan.filme.length !== 1) f.push('nicht gemerkt'); q('film-zu').click(); if (!q('film').hidden || S.zustand.werk !== null || Math.abs(S.zustand.d - vorTag) > 0.5) f.push('Zustand nicht zurück: ' + S.zustand.werk + ' ' + S.zustand.d + '/' + vorTag);
      gsSimZu(); await warte(50); return { ok: !f.length, warum: f.slice(0, 5).join(' · ') };
    },
  },
  {
    // CI 23.12.2026 (apk_check E11): ein Bild brauchte dort Sekunden, der Film lief je Bild hoechstens 0,1 s weiter — die Aufnahme wurde nie fertig
    name: 'VS · Video: auch auf einem langsamen Gerät (ein Bild je halbe Sekunde) dauert die Aufnahme so lang wie der Film, nicht fünfmal so lang',
    lauf: async () => {
      const warte = ms => new Promise(r => setTimeout(r, ms)), plan = gsP4Plan({ width: 2, length: 2, shape: 'Rechteck', light: 'full_sun', soil: {}, level: 'medium', season: 'winter', wishes: 'Salat', extra: '' }); delete plan._C; delete plan._W;
      const raf = window.requestAnimationFrame, sp = window.gsDateiSpeichern; let datei = null, bilder = 0;
      try {
        window.requestAnimationFrame = cb => setTimeout(() => { bilder++; cb(performance.now()); }, 500); window.gsDateiSpeichern = async (b, name, typ) => { datei = { n: b.size, name, typ }; return { state: 'gespeichert' }; };
        gsSimOeffnen(plan); for (let i = 0; i < 100 && !window._gsSim; i++) await warte(100); if (!window._gsSim) return { ok: false, warum: 'geht nicht auf' };
        window._gsSim.film({ titel: 'Kurz', szenen: [{ von: 20, bis: 22, sek: 3 }] }); const k = document.getElementById('gs-sim-film-video'); if (!k || k.hidden) return { ok: false, warum: 'kein Video-Knopf' };
        bilder = 0; const ab = performance.now(); k.click(); while (!datei && performance.now() - ab < 25000) await warte(100); const s = (performance.now() - ab) / 1000;
        return { ok: !!datei && datei.n > 0 && s < 9, warum: (datei ? 'fertig' : 'nicht fertig') + ' nach ' + s.toFixed(1) + ' s, ' + bilder + ' Bilder', info: '3-s-Film: ' + s.toFixed(1) + ' s, ' + bilder + ' Bilder' };
      } finally { window.requestAnimationFrame = raf; window.gsDateiSpeichern = sp; gsSimZu(); await warte(50); }
    },
  },
  {
    name: 'V5 · Beetplan: der Regler bewegt das Beet, jede Kultur liegt im Massstab an ihrem Platz und sagt, warum sie dort steht; ein fremder Name bleibt Text; der Tag überlebt ein Neuzeichnen',
    lauf: async () => {
      const f = [], warte = ms => new Promise(r => setTimeout(r, ms)), alt = { p: _gsPP.plan, d: _gsPP.data }, d = { width: 5, length: 4, shape: 'Rechteck', light: 'full_sun', soil: { type: 'loam' }, level: 'medium', season: 'spring', wishes: '6 Tomaten, Salat, Karotten, Basilikum, Bohnen', extra: '', weather: { lat: 47.4, lon: 8.5, hoehe: 450 }, _heute: new Date(2027, 2, 20) };
      const plan = gsP4Plan(d), box = document.createElement('div'); box.style.width = '360px'; plan.plants.filter(p => p.name === 'Salat').forEach(p => { p.name = 'Salat <img src=x onerror="window.__pwned=1">'; }); document.body.appendChild(box);
      try {
        _gsPP.plan = plan; _gsPP.data = d; box.innerHTML = gsPlanUeberblickBlock(plan); gsBeetStart(plan); const S = _gsBB, feld = document.getElementById('gs-bb-feld'); if (!S) return { ok: false, warum: 'kein Beetplan' };
        if (S.B.liste.length < plan.plants.filter(p => !p.existing).length) f.push('Kulturen fehlen'); const r0 = feld.getBoundingClientRect(); const da = S.B.liste.filter(e => e.knopf.offsetWidth); if (da.length < 3) f.push('nur ' + da.length + ' Kulturen zu sehen'); da.forEach(e => { const r = e.knopf.getBoundingClientRect(); if (Math.abs((r.left - r0.left) / r0.width * 5 - e.x) > 0.05 || Math.abs(r.width / r0.width * 5 - e.w) > 0.05 || Math.abs((r.top - r0.top) / r0.height * 4 - e.y) > 0.05) f.push(e.name.slice(0, 9) + ' liegt nicht im Massstab'); }); if (Math.abs(r0.width / r0.height - 5 / 4) > 0.03) f.push('Beet verzerrt');
        const bild = () => S.cv.toDataURL().length + '|' + S.cv.toDataURL().slice(3000, 5000), tx = () => document.getElementById('gs-bb-tag').textContent; gsBeetTag(20); const b1 = bild(), t1 = tx(); gsBeetTag(130); const b2 = bild(), t2 = tx(); if (b1 === b2) f.push('das Bild steht still'); if (t1 === t2 || !/2027/.test(t2)) f.push('Datum: ' + t1 + ' / ' + t2);
        const i = S.B.liste.findIndex(e => e.name === 'Basilikum'); S.B.liste[i].knopf.click(); const k = document.getElementById('gs-bb-karte').innerText; if (!/Basilikum/.test(k) || !/Sonne am Platz/.test(k) || !/von \d+(,\d)? möglichen Sonnenstunden|kein Licht weg/.test(k)) f.push('Warum: ' + k.slice(0, 120)); if (S.B.liste[i].knopf.getAttribute('aria-pressed') !== 'true') f.push('nicht markiert');
        const j = S.B.liste.findIndex(e => /^Salat/.test(e.name)); if (j >= 0) gsBeetWahl(j); await warte(120); if (window.__pwned || box.querySelector('img[src="x"]')) f.push('fremder Name lief als Code');
        box.innerHTML = gsPlanUeberblickBlock(plan); gsBeetStart(plan); if (Math.abs(_gsBB.d - 130) > 1 || _gsBB.wahl !== j) f.push('Tag oder Auswahl weg nach Neuzeichnen: ' + _gsBB.d);
        return { ok: !f.length, warum: f.join(' · '), info: S.B.liste.length + ' Plätze · ' + t1 + ' → ' + t2 };
      } finally { box.remove(); if (_gsBB) _gsBB.aus = true; _gsBB = null; _gsPP.plan = alt.p; _gsPP.data = alt.d; delete window.__pwned; }
    },
  },
  {
    name: 'V5 · derselbe Platz heisst überlappende Fläche: Kulturen nebeneinander beenden einander nicht, übereinander schon — und nur dort zählt der Stickstoff der Vorkultur',
    lauf: () => {
      const f = [], R = (x, w) => ({ x, y: 0, w, h: 1 }); if (_gsGleicherPlatz(R(0, 1), R(1, 1))) f.push('nebeneinander gilt als gleicher Platz'); if (!_gsGleicherPlatz(R(0, 1), R(0.2, 1))) f.push('übereinander gilt nicht'); if (_gsGleicherPlatz(R(0, 1), R(0.95, 1))) f.push('5 cm Überlappung gelten schon');
      const e = (n, nr, x, von, er, bis) => ({ name: n, nr, x, y: 0, w: 1, h: 1, von, ernte: er, bis, p: {} }), lauf = x => { const B = { tage: 300, liste: [e('A', 1, 0, 10, 80, 120), e('B', 1, x, 60, 150, 170)] }; _gsWeltAufBeet(B, { versatz: 0, kul: B.liste.map(l => ({ soll: 1, ernteM: l.ernte, kaputt: null })) }, B.liste.map(l => ({ ernte: l.ernte, bis: l.bis }))); return B.liste[0].bis; };
      if (lauf(1) !== 120) f.push('A endet am Tag ' + lauf(1) + ' statt 120, obwohl B daneben steht'); if (lauf(0) !== 59) f.push('A endet am Tag ' + lauf(0) + ' statt 59, obwohl B denselben Platz braucht');
      return { ok: !f.length, warum: f.join(' · '), info: 'daneben bis Tag 120, übereinander bis Tag 59' };
    },
  },
  {
    name: 'V5 · Andere Wege: kein Titel ohne gemessenen Vorsprung, kein schlechter erfüllter Wunsch, dieselben Kilo wie im Kopf; Nehmen und Rückgängig stellen Plan UND Angaben um; ein neuer Plan verwirft den Lauf',
    lauf: async () => {
      const f = [], alt = { p: _gsPP.plan, d: _gsPP.data, w: _gsPP.wege, s: localStorage.getItem('gs_garden_plan_current') }, m = (kg, l, h, sch) => ({ kg, l, h, erste: new Date(2027, 4, 10), arten: {}, schlecht: sch || 0 }), P = z => ({ wish_check: [{ t: 'Tomate', z }] }), ist = m(20, 1000, 30);
      const T = (x, z) => _gsWegeWaehlen(ist, P('ja'), [{ plan: P(z || 'ja'), m: x }]).map(o => o.t.map(t => t[1]).join('+')).join(); [['4 % mehr', T(m(20.8, 1000, 30)), ''], ['20 % mehr', T(m(24, 1000, 30)), 'Mehr Ernte'], ['mehr Wasser', T(m(20, 1300, 30)), ''], ['weniger Wasser', T(m(20, 800, 30)), 'Weniger giessen'], ['Wunsch schlechter', T(m(30, 500, 10), 'teil'), ''], ['Nachbarn schlechter', T(m(30, 500, 10, 1)), '']].forEach(x => { if (x[1] !== x[2]) f.push(x[0] + ': „' + x[1] + '“'); });
      const d = { width: 3, length: 2, shape: 'Rechteck', light: 'full_sun', soil: { type: 'loam' }, level: 'medium', season: 'spring', wishes: '', extra: 'mit Salat', weather: { lat: 47.4, lon: 8.5, hoehe: 450 }, _heute: new Date(2027, 2, 20) }, plan = gsP4Plan(d); let res = document.getElementById('pp-plan-result');
      try {
        _gsP4Zeigen(plan, d, { sichern: false }); await new Promise(r => setTimeout(r, 50)); const kopf = res.querySelector('.gs-ub-kopf .gs-kz-w').textContent, lauf = gsPlanWege(); await new Promise(r => setTimeout(r, 5)); if (!/von 6/.test(document.getElementById('gs-wege').textContent)) f.push('kein Fortschritt'); await lauf; const w = _gsPP.wege, el = document.getElementById('gs-wege');
        if (Math.abs(parseFloat(kopf.replace('~', '').replace(',', '.')) - w.ist.kg) > 0.06) f.push('Kopf ' + kopf + ', Vergleich ' + w.ist.kg.toFixed(1)); if (!w.l.length) return { ok: false, warum: 'kein Weg gefunden' }; if (el.querySelectorAll('.gs-weg').length !== w.l.length) f.push('Karten fehlen');
        w.l.forEach(o => o.t.forEach(t => { const x = o.x.m, i = w.ist, gut = { 'Mehr Ernte': x.kg >= i.kg * 1.08, 'Weniger Arbeit': x.h <= i.h * 0.92, 'Weniger giessen': x.l <= i.l * 0.92, 'Früher ernten': _gsTage(x.erste, i.erste) >= 10 }[t[1]]; if (!gut) f.push(t[1] + ' stimmt nicht'); }));
        const ziel = w.l[0].x; gsPlanWegNehmen(0); if (_gsPP.plan !== ziel.plan || !/^mit Salat\. /.test(_gsPP.data.extra)) f.push('nicht übernommen: ' + _gsPP.data.extra); gsP4Zurueck(); if (_gsPP.plan !== plan || _gsPP.data.extra !== 'mit Salat') f.push('Rückgängig lässt „' + _gsPP.data.extra + '“ stehen');
        _gsPP.wege = null; const l2 = gsPlanWege(); await new Promise(r => setTimeout(r, 40)); const neu = gsP4Plan(Object.assign({}, d, { wishes: 'Bohnen' })); _gsPP.plan = neu; await l2; if (_gsPP.wege && _gsPP.wege.laeuft == null) f.push('ein alter Vergleich läuft für den neuen Plan weiter');
        return { ok: !f.length, warum: f.join(' · '), info: w.l.map(o => o.t.map(t => t[1]).join(' + ')).join(' | ') + ' · Mulch −' + Math.round(w.mulch) + ' l' };
      } finally { res.innerHTML = ''; _gsPP.plan = alt.p; _gsPP.data = alt.d; _gsPP.wege = alt.w; _gsPP.zurueck = null; _gsPP.geaendert = ''; if (alt.s) localStorage.setItem('gs_garden_plan_current', alt.s); else localStorage.removeItem('gs_garden_plan_current'); }
    },
  },
  {
    name: 'V5 · Prüfwerk und Nachbarn: die Beet-Wechsel im eigenen Plan sind geprüft; derselbe Grund steht einmal da und nennt alle, denen er hilft',
    lauf: () => {
      const f = [], d = { width: 5, length: 4, shape: 'Rechteck', light: 'full_sun', soil: { type: 'loam' }, level: 'medium', season: 'spring', wishes: 'Tomaten, Salat, Karotten, Zucchini, Basilikum, Bohnen', extra: '', weather: { lat: 47.4, lon: 8.5, hoehe: 450 }, _heute: new Date(2027, 2, 20) }, plan = gsP4Plan(d), F = _gsPlanEigeneFolge(plan), W = gsPlanWelt(plan), P = gsNachbarPaare(W.B), Z = _gsNachbarZeilen(P.filter(p => p.q < 0), P.filter(p => p.q > 0));
      if (!F || !(F.n >= 5) || F.txt.length < 1 || F.gleich.length) f.push('Wechsel nicht gerechnet: ' + JSON.stringify(F).slice(0, 120)); const s = Z.map(z => z.q + z.von + z.l.t); if (new Set(s).size !== s.length) f.push('ein Grund steht doppelt'); if (!Z.length) f.push('keine Zeilen'); const A = { name: 'A', k: {} }, B = { name: 'B', k: {} }, C = { name: 'C', k: {} }, g = { von: A.k, t: 'hilft', s: 'b' }, y = _gsNachbarZeilen([], [{ a: A, b: B, q: 1, l: [g] }, { a: C, b: A, q: 1, l: [g] }]); if (y.length !== 1 || y[0].n.join() !== 'B,C') f.push('nicht gebündelt: ' + JSON.stringify(y));
      return { ok: !f.length, warum: f.join(' · '), info: Z.length + ' Zeilen aus ' + P.length + ' Paaren' };
    },
  },
  {
    name: 'V5 · Simulation im Hochformat: der ganze Garten liegt frei zwischen Knöpfen und Leiste, kein Name unter einem Knopf, der Regler gleitet zum Ziel',
    lauf: async () => {
      const f = [], warte = ms => new Promise(r => setTimeout(r, ms)), auf = async (p) => { gsSimOeffnen(p); for (let i = 0; i < 100 && !window._gsSim; i++) await warte(100); return window._gsSim; }, d = { width: 5, length: 4, shape: 'Rechteck', light: 'full_sun', soil: {}, level: 'medium', season: 'spring', wishes: 'Tomaten, Salat, Karotten, Zucchini', extra: '', _heute: new Date(2027, 2, 20) }; let S = await auf(gsP4Plan(d)); if (!S) return { ok: false, warum: 'geht nicht auf' };
      try {
        await warte(400); S.tag(110); S.zeichne(); const g = S.garten(), F = g.frei; if (!g.ecken.every(e => e.x >= F.l - 2 && e.x <= F.r + 2 && e.y >= F.t - 2 && e.y <= F.b + 2)) f.push('Ecken ausserhalb: ' + JSON.stringify(g)); const my = (Math.min(...g.ecken.map(e => e.y)) + Math.max(...g.ecken.map(e => e.y))) / 2; if (Math.abs(my - F.my) > 60) f.push('Garten sitzt bei ' + Math.round(my) + ' statt um ' + Math.round(F.my)); const br = Math.max(...g.ecken.map(e => e.x)) - Math.min(...g.ecken.map(e => e.x)); if (br < (F.r - F.l) * 0.7) f.push('Garten nur ' + Math.round(br) + ' px breit'); if (!g.land) f.push('keine Umgebung'); if (S.dreiecke() > 1.2e6) f.push('von weitem ' + S.dreiecke() + ' Dreiecke');
        const kn = Array.from(document.querySelectorAll('#gs-sim .gs-sim-seite button')).map(b => b.getBoundingClientRect()), sch = Array.from(document.querySelectorAll('.gs-sim-schild')).filter(s => s.offsetWidth && getComputedStyle(s).visibility !== 'hidden' && +getComputedStyle(s).opacity > 0.1); if (sch.length < 4) f.push('nur ' + sch.length + ' Schilder'); sch.forEach(s => { const r = s.getBoundingClientRect(); if (kn.some(k => r.right > k.left + 2 && r.left < k.right - 2 && r.bottom > k.top + 2 && r.top < k.bottom - 2)) f.push('„' + s.textContent + '“ liegt unter einem Knopf'); });
        const re = document.getElementById('gs-sim-d'); re.value = 200; re.oninput(); if (Math.abs(S.zustand.d - 110) > 1) f.push('springt'); for (let i = 0; i < 60 && S.zustand.d !== 200; i++) await warte(100); if (S.zustand.d !== 200) f.push('kommt nicht an: ' + S.zustand.d); if (+re.value !== 200) f.push('Regler steht auf ' + re.value); S.schaerfe(0.5); for (let i = 0; i < 40 && S.schaerfe() < 1; i++) await warte(100); if (S.schaerfe() !== 1) f.push('bleibt im Stillstand unscharf: ' + S.schaerfe());
        return { ok: !f.length, warum: f.join(' · '), info: Math.round(br) + ' von ' + Math.round(F.r - F.l) + ' px · ' + sch.length + ' Schilder' };
      } finally { gsSimZu(); }
    },
  },
  {
    name: 'V6 · Beetplan nah heran: ein schmales Beet liegt quer und beginnt gross genug, zoomen und schieben geht, ein Tipp knapp daneben trifft, Schieben wählt nichts aus; Massstab und Knöpfe stimmen in jedem Ausschnitt',
    lauf: async () => {
      const f = [], alt = { p: _gsPP.plan, d: _gsPP.data }, info = []; const box = document.createElement('div'); box.style.cssText = 'width:330px;position:fixed;left:0;top:0;z-index:99999'; document.body.appendChild(box); const warte = ms => new Promise(r => setTimeout(r, ms));
      try {
        for (const [w, l] of [[1, 8], [9, 1.2], [5, 4]]) {
          const n = w + '×' + l, d = { width: w, length: l, shape: 'Rechteck', light: 'full_sun', soil: { type: 'loam' }, level: 'medium', season: 'spring', wishes: 'Tomaten, Salat, Karotten, Kräuter', extra: '', weather: { lat: 47.4, lon: 8.5, hoehe: 450 }, _heute: new Date(2027, 2, 20) }, plan = _gsPP.plan = gsP4Plan(d); _gsPP.data = d; box.innerHTML = gsPlanUeberblickBlock(plan); gsBeetStart(plan);
          const S = _gsBB, feld = document.getElementById('gs-bb-feld'), ruhe = async () => { for (let i = 0; i < 60 && S.flug; i++) await warte(20); await warte(40); }, lang = w / l > 2.2 || l / w > 2.2, m = () => S.m0 * S.v.z; if (!S) return { ok: false, warum: 'kein Beetplan' };
          const passt = wo => S.B.liste.forEach(e => { if (!e.knopf.offsetWidth) return; const q = S.r(e), r = e.knopf, x = (q.x - S.v.x) * m(), x2 = x + q.w * m(); if (x2 > 2 && x < S.br - 2 && (Math.abs(r.offsetLeft - Math.max(0, x)) > 1.5 || Math.abs(r.offsetLeft + r.offsetWidth - Math.min(S.br, x2)) > 1.5)) f.push(n + ' ' + wo + ': Knopf ' + e.name + ' neben seinem Platz'); });
          const mass = wo => { const el = document.getElementById('gs-bb-mass'), t = el.textContent, met = parseFloat(t) / (/cm/.test(t) ? 100 : 1); if (Math.abs(el.querySelector('i').getBoundingClientRect().width - met * m()) > 1.5) f.push(n + ' ' + wo + ': Massstab ' + t + ' falsch'); };
          const kurz = Math.min(S.bw, S.bl) * m(); if (S.quer !== (l / w > 2.2)) f.push(n + ': Drehung'); if (lang ? !(kurz >= 140) : S.v.z !== 1) f.push(n + ': beginnt mit ' + Math.round(kurz) + ' px'); if (!lang && Math.abs(S.ho / S.br - l / w) > 0.01) f.push(n + ': verzerrt'); passt('Start'); mass('Start');
          if (S.quer) { const e = S.B.liste[0], q = S.r(e); if (Math.abs(q.x - e.y) > 1e-9 || Math.abs(q.y - (w - e.x - e.w)) > 1e-9) f.push('gedreht falsch gelegt'); if (!/rotate\(-90deg\)/.test(document.querySelector('.gs-bb-nord').getAttribute('style'))) f.push('Norden dreht nicht mit'); }
          const z0 = S.v.z; document.getElementById('gs-bb-plus').click(); await ruhe(); if (!(S.v.z > z0 * 1.5)) f.push(n + ': ＋ zoomt nicht'); passt('nah'); mass('nah');
          const r0 = feld.getBoundingClientRect(), pt = (t, x, y, id) => feld.dispatchEvent(new PointerEvent(t, { pointerId: id || 1, clientX: r0.left + x, clientY: r0.top + y, bubbles: true })), tipp = (x, y) => feld.dispatchEvent(new MouseEvent('click', { detail: 1, clientX: r0.left + x, clientY: r0.top + y, bubbles: true, cancelable: true }));
          S.v = _gsBBklemm(S, { z: S.v.z, x: 0, y: 0 }); _gsBBmalen(S); pt('pointerdown', 200, 60); pt('pointermove', 150, 55); pt('pointermove', 100, 50); pt('pointerup', 100, 50); tipp(100, 50); await warte(60); if (Math.abs(S.v.x * m() - 100) > 3) f.push(n + ': schiebt um ' + Math.round(S.v.x * m()) + ' statt 100 px'); if (S.wahl >= 0) f.push(n + ': Schieben wählt aus'); pt('pointerdown', 200, 60); pt('pointermove', 180, 60); pt('pointerup', 180, 60); { const o = S.B.liste.findIndex(e => e.knopf.offsetWidth); S.B.liste[o].knopf.click(); if (S.wahl !== o) f.push(n + ': Enter nach dem Schieben tut nichts'); gsBeetWahl(-1); S.v = _gsBBklemm(S, { z: S.v.z, x: 100 / m(), y: S.v.y }); _gsBBmalen(S); } passt('geschoben');
          const zz = S.v.z; pt('pointerdown', 100, 60, 1); pt('pointerdown', 140, 60, 2); pt('pointermove', 90, 60, 1); pt('pointermove', 150, 60, 2); pt('pointerup', 90, 60, 1); pt('pointerup', 150, 60, 2); await warte(60); if (S.zMax > zz * 1.05 && !(S.v.z > zz * 1.04)) f.push(n + ': zwei Finger zoomen nicht'); tipp(120, 60);
          document.getElementById('gs-bb-ganz').click(); await ruhe(); if (S.v.z !== 1 || !document.getElementById('gs-bb-minus').disabled) f.push(n + ': kein ganzes Beet'); if (S.wahl >= 0) gsBeetWahl(-1);
          const e = S.B.liste.find(o => o.z.da), q = S.r(e), y = (q.y + q.h / 2 - S.v.y) * m(), x = (q.x - S.v.x) * m() - 3, soll = _gsBBnah(S, x, y); if (soll < 0) f.push(n + ': nichts in der Nähe'); else { tipp(x, y); if (S.wahl !== soll) f.push(n + ': ein Tipp daneben trifft nicht'); }
          const sp = document.getElementById('gs-bb-spur'); if (sp.hidden || !sp.querySelector('button.an') || !/Boden und Wasser/.test(document.getElementById('gs-bb-karte').textContent) || !/Platz/.test(document.getElementById('gs-bb-karte').textContent)) f.push(n + ': Karte oder Platz-Streifen unvollständig');
          const ew = S.B.liste[S.wahl]; if (!ew.dauer) { gsBeetTag(Math.max(0, ew.von - 9)); if (ew.von > 9 && !/^kommt am/.test(document.getElementById('gs-bb-im').textContent)) f.push(n + ': davor „' + document.getElementById('gs-bb-im').textContent + '“'); gsBeetTag(S.B.tage); if (ew.bis < S.B.tage && document.getElementById('gs-bb-im').textContent !== 'schon abgeräumt') f.push(n + ': danach „' + document.getElementById('gs-bb-im').textContent + '“'); }
          info.push(n + ' ab ' + Math.round(kurz) + ' px');
        }
        return { ok: !f.length, warum: f.slice(0, 6).join(' · '), info: info.join(' · ') };
      } finally { box.remove(); if (_gsBB) _gsBB.aus = true; _gsBB = null; _gsPP.plan = alt.p; _gsPP.data = alt.d; }
    },
  },
  {
    name: 'V6 · Licht im Plan: ein Garten im Schatten bekommt keine „möglichen Sonnenstunden" vorgerechnet; ein erfundener Lichtwert fällt am Eingang weg',
    lauf: () => {
      const f = [], alt = { p: _gsPP.plan, d: _gsPP.data }, box = document.createElement('div'); box.style.width = '330px'; document.body.appendChild(box);
      try {
        for (const [li, wort] of [['full_sun', /Sonne am Platz/], ['part_sun', /liegt im Halbschatten/], ['shade', /liegt im Schatten/]]) { const d = { width: 3, length: 3, shape: 'Rechteck', light: li, soil: {}, level: 'medium', season: 'spring', wishes: 'Salat, Spinat', extra: '', _heute: new Date(2027, 2, 20) }, p = gsP4Plan(d); if (p.licht !== li) f.push(li + ' steht nicht im Plan'); _gsPP.plan = p; _gsPP.data = {}; box.innerHTML = gsPlanUeberblickBlock(p); gsBeetStart(p); gsBeetWahl(0); const t = document.getElementById('gs-bb-karte').innerText; if (!wort.test(t)) f.push(li + ': ' + t.slice(0, 120)); if (li !== 'full_sun' && /möglichen/.test(t)) f.push(li + ' rechnet mögliche Stunden vor'); }
        const p = gsP4Plan({ width: 3, length: 3, shape: 'Rechteck', light: 'constructor', soil: {}, level: 'medium', season: 'spring', wishes: '', extra: '', _heute: new Date(2027, 2, 20) }); if (p.licht) f.push('erfundener Wert im Plan: ' + p.licht);
        return { ok: !f.length, warum: f.join(' · ') };
      } finally { box.remove(); if (_gsBB) _gsBB.aus = true; _gsBB = null; _gsPP.plan = alt.p; _gsPP.data = alt.d; }
    },
  },
  {
    name: 'V6 · Andere Wege ehrlich: kein Gewinn, der als ±0 dasteht, keiner, der anderswo mehr kostet; jeder Weg zeigt sein Beet neben dem jetzigen, und alle sechs stehen mit ihrem Grund da',
    lauf: async () => {
      const f = [], alt = { p: _gsPP.plan, d: _gsPP.data, w: _gsPP.wege, s: localStorage.getItem('gs_garden_plan_current') }, m = (kg, l, h, e) => ({ kg, l, h, erste: new Date(2027, 4, e || 20), arten: {}, schlecht: 0 }), P = { wish_check: [] }, T = (ist, x) => _gsWegeWaehlen(ist, P, [{ plan: P, m: x }]).map(o => o.t.map(t => t[1]).join('+')).join();
      [['0,2 kg auf 1 kg', T(m(1, 1000, 30), m(1.2, 1000, 30)), ''], ['halbe Stunde', T(m(20, 1000, 3), m(20, 1000, 2.5)), ''], ['8 Liter', T(m(20, 40, 30), m(20, 32, 30)), ''], ['10 % Arbeit für 40 % Ernte', T(m(20, 1000, 30), m(12, 1000, 27)), ''], ['30 % Arbeit für 10 % Ernte', T(m(20, 1000, 30), m(18, 1000, 21)), 'Weniger Arbeit'], ['zwei kleine Verluste', T(m(20, 1000, 30), m(17.4, 1140, 24.9)), ''], ['12 Tage für 30 % Ernte', T(m(20, 1000, 30), m(14, 1000, 30, 8)), ''], ['12 Tage für 10 % Ernte', T(m(20, 1000, 30), m(18, 1000, 30, 8)), 'Früher ernten']].forEach(x => { if (x[1] !== x[2]) f.push(x[0] + ': „' + x[1] + '“ statt „' + x[2] + '“'); });
      const d = { width: 3, length: 2, shape: 'Rechteck', light: 'full_sun', soil: { type: 'loam' }, level: 'medium', season: 'spring', wishes: '', extra: 'mit Salat', weather: { lat: 47.4, lon: 8.5, hoehe: 450 }, _heute: new Date(2027, 2, 20) }, plan = gsP4Plan(d), res = document.getElementById('pp-plan-result'), M = document.getElementById('modal-planner-pro');
      try {
        M.classList.add('open'); gsPPgoStep(5); _gsP4Zeigen(plan, d, { sichern: false }); await new Promise(r => setTimeout(r, 60)); await gsPlanWege(); const w = _gsPP.wege, el = document.getElementById('gs-wege'), bunt = c => { const a = c.getContext('2d').getImageData(0, 0, c.width, c.height).data, s = new Set(); for (let i = 0; i < a.length; i += 397 * 4) s.add(a[i] >> 4 | a[i + 1] >> 4 << 4); return s.size; };
        if (!w.l.length) return { ok: false, warum: 'kein Weg gefunden' }; const cv = Array.from(el.querySelectorAll('canvas[data-weg]')); if (cv.length !== w.l.length * 2 || cv.some(c => c.offsetWidth < 60 || bunt(c) < 5)) f.push('Beetbilder fehlen oder sind leer'); if (cv.length > 1 && cv[0].toDataURL() === cv[1].toDataURL()) f.push('beide Bilder gleich');
        el.querySelector('.gs-weg-alle').open = true; const z = Array.from(el.querySelectorAll('.gs-weg-a')).map(x => x.innerText); if (z.length !== 6 || z.some(x => !/kg.*l.*h\. .+\.$/.test(x))) f.push('Liste: ' + JSON.stringify(z).slice(0, 200)); if (z.filter(x => /Oben gezeigt/.test(x)).length !== w.l.length) f.push('Liste und Karten widersprechen sich');
        return { ok: !f.length, warum: f.join(' · '), info: w.l.length + ' Wege, ' + cv.length + ' Bilder' };
      } finally { M.classList.remove('open'); res.innerHTML = ''; _gsPP.plan = alt.p; _gsPP.data = alt.d; _gsPP.wege = alt.w; if (alt.s) localStorage.setItem('gs_garden_plan_current', alt.s); else localStorage.removeItem('gs_garden_plan_current'); }
    },
  },
  {
    name: 'V6 · Simulation: ein grosser Garten (14 × 9 m) bleibt unter 1,5 Mio. Dreiecken und zeigt aus der Nähe trotzdem die feine Pflanze; kein Schild liegt auf einem anderen; die Karte ist kurz und zeigt auf Wunsch mehr',
    lauf: async () => {
      const f = [], warte = ms => new Promise(r => setTimeout(r, ms)), plan = gsP4Plan({ width: 14, length: 9, shape: 'Rechteck', light: 'full_sun', soil: {}, level: 'medium', season: 'spring', wishes: 'Kartoffeln, Karotten, Zwiebeln, Tomaten, Himbeeren, Lauch, Kohl', extra: '', _heute: new Date(2027, 2, 20) }); gsSimOeffnen(plan); for (let i = 0; i < 150 && !window._gsSim; i++) await warte(100); const S = window._gsSim; if (!S) return { ok: false, warum: 'geht nicht auf' };
      try {
        await warte(300); let max = 0; for (const t of [60, 110, 150]) { S.tag(t); S.zeichne(); max = Math.max(max, S.dreiecke()); } if (max > 1.5e6) f.push(Math.round(max / 1e4) / 100 + ' Mio. Dreiecke'); if (!S.sparsam().length) f.push('nichts vereinfacht'); S.tag(110); S.zeichne();
        const sch = Array.from(document.querySelectorAll('.gs-sim-schild')).filter(s => s.offsetWidth && getComputedStyle(s).visibility !== 'hidden' && +getComputedStyle(s).opacity > 0.1).map(s => [s.textContent, s.getBoundingClientRect()]); if (sch.length < 6) f.push('nur ' + sch.length + ' Schilder'); sch.forEach((a, i) => sch.slice(i + 1).forEach(b => { const x = Math.min(a[1].right, b[1].right) - Math.max(a[1].left, b[1].left), y = Math.min(a[1].bottom, b[1].bottom) - Math.max(a[1].top, b[1].top); if (x > 3 && y > 5) f.push(a[0] + ' auf ' + b[0]); }));
        const i = S.besetzung.liste.findIndex(e => S.sparsam().indexOf(e.k.name) >= 0 && e.von < 110 && e.bis > 110), e = S.besetzung.liste[i]; S.zu(i, true); S.zeichne(); for (let j = 0; j < 40 && !(e.fein && e.fein.laub && e.fein.laub.visible); j++) await warte(100); if (!e.fein || !Object.keys(e.fein).some(t => e.fein[t] && e.fein[t].visible && e.fein[t].count > 0)) f.push(e.name + ' bleibt aus der Nähe schlicht');
        const ik = document.getElementById('gs-sim-info'), zeilen = () => Array.from(ik.querySelectorAll('.gs-sim-daten > *')).filter(x => x.offsetHeight).length, k = ik.querySelector('button[aria-expanded]'), war = k.getAttribute('aria-expanded') === 'true'; if (!war) { const a = zeilen(), h = ik.offsetHeight; k.click(); if (!(zeilen() > a) || !(ik.offsetHeight > h)) f.push('„Mehr dazu“ zeigt nichts'); ik.querySelector('button[aria-expanded]').click(); if (zeilen() !== a) f.push('„Weniger“ klappt nicht zu'); } else if (innerWidth < 900 && innerHeight < 1000) f.push('Karte steht schon offen');
        return { ok: !f.length, warum: f.slice(0, 6).join(' · '), info: (max / 1e6).toFixed(2) + ' Mio. · vereinfacht: ' + S.sparsam().length + ' · ' + sch.length + ' Schilder' };
      } finally { gsSimZu(); }
    },
  },
  {
    name: 'V7 · Umstellen: jeder Wechsel im Beet bleibt ein gültiger Plan (nichts überlappt, nichts schrumpft, Bestand steht still); der Finger zieht, das Urteil stimmt, Abbrechen stellt alles zurück',
    lauf: async () => {
      const f = [], alt = { p: _gsPP.plan, d: _gsPP.data, s: localStorage.getItem('gs_garden_plan_current') }, info = [], warte = ms => new Promise(r => setTimeout(r, ms)), D = (w, l, sh, wi) => ({ width: w, length: l, shape: sh || 'Rechteck', light: 'full_sun', soil: { type: 'loam' }, level: 'medium', season: 'spring', wishes: wi || 'Tomaten, Salat, Karotten, Bohnen', extra: '', weather: { lat: 47.4, lon: 8.5, hoehe: 450 }, _heute: new Date(2027, 2, 20) }), res = document.getElementById('pp-plan-result'), box = document.createElement('div'); box.style.cssText = 'width:330px;position:fixed;left:0;top:0;z-index:99999'; document.body.appendChild(box);
      try {
        for (const [w, l, sh] of [[5, 4], [1.2, 4], [8, 1.2], [6, 5, 'L-Form'], [5, 5, 'Kreis']]) {
          const P = gsP4Plan(D(w, l, sh)), H = _gsBBhaupt({ B: _gsSimBesetzung(P) }), be = _gsBeetListe(P), k = Object.keys(H); let ja = 0, n = 0; H[k[0]].fix = true;
          for (const a of k) for (const c of k) { if (a === c) continue; const u = _gsBeetUmlegen(H, be, +a, H[c].x + H[c].w / 2, H[c].y + H[c].h / 2); if (a === k[0]) { if (!/steht schon in deinem Garten/.test(u.grund || '')) f.push('Bestand liess sich anheben'); continue; } n++; if (!u.los) { if (!u.grund) f.push('Nein ohne Grund'); continue; } ja++; if (u.los[k[0]]) f.push('Bestand wurde verschoben'); if (!u.los[a]) f.push('die angehobene Kultur blieb stehen'); const N = k.map(q => u.los[q] || H[q]);
            N.forEach((r, i) => { const o = H[k[i]]; if (Math.abs(r.w - o.w) > 1e-9 || Math.abs(r.h - o.h) > 1e-9) f.push('andere Grösse'); if (!be.some(b => r.x >= b.x - 0.03 && r.y >= b.y - 0.03 && r.x + r.w <= b.x + b.w + 0.03 && r.y + r.h <= b.y + b.h + 0.03)) f.push('neben dem Beet'); N.forEach((q, j) => { if (j > i && Math.min(r.x + r.w, q.x + q.w) - Math.max(r.x, q.x) > 0.031 && Math.min(r.y + r.h, q.y + q.h) - Math.max(r.y, q.y) > 0.031) f.push(w + '×' + l + ' überlappt'); }); }); }
          if (!sh && ja < n * 0.6) f.push(w + '×' + l + ': nur ' + ja + ' von ' + n + ' Wechseln gehen'); info.push(w + '×' + l + (sh || '') + ' ' + ja + '/' + n);
        }
        // der ganze Weg mit dem Finger
        const d = D(5, 4), plan = gsP4Plan(d); _gsPP.plan = plan; _gsPP.data = d; box.innerHTML = gsPlanUeberblickBlock(plan); gsBeetStart(plan); let S = _gsBB; const i = S.B.liste.findIndex(e => e.name === 'Tomate' && !e.rolle && e.z.da), feld = document.getElementById('gs-bb-feld'), lage = () => S.B.liste.map(e => e.name + ':' + e.x.toFixed(2) + ',' + e.y.toFixed(2)).join('|'), vor = lage(), tag = S.d; if (i < 0) return { ok: false, warum: 'keine Tomate' };
        gsBeetWahl(i); const kn = [...document.querySelectorAll('#gs-bb-karte button')].find(b => /Umstellen/.test(b.textContent)); if (!kn) return { ok: false, warum: 'kein Knopf „Umstellen“' }; kn.click(); for (let t = 0; t < 100 && !S.heb.fertig; t++) await warte(20); if (!S.heb.fertig) f.push('die Plätze werden nicht fertig gerechnet'); if (getComputedStyle(feld).touchAction !== 'none') f.push('beim Umstellen scrollt die Seite'); if (!document.getElementById('gs-bb-nimm').disabled) f.push('Übernehmen ohne Änderung');
        const pk = Object.keys(S.heb.punkte), ziel = pk.sort((a, b) => S.heb.punkte[a].d - S.heb.punkte[b].d)[0], mitte = e => { const r = S.r(e), m = S.m0 * S.v.z, q = feld.getBoundingClientRect(); return [q.left + (r.x + r.w / 2 - S.v.x) * m, q.top + (r.y + r.h / 2 - S.v.y) * m]; }, A = mitte(S.B.liste[i]), Z = mitte(S.B.liste.find(e => e.nr === +ziel && !e.rolle)), pt = (t, p) => feld.dispatchEvent(new PointerEvent(t, { pointerId: 7, clientX: p[0], clientY: p[1], bubbles: true })), U = () => document.getElementById('gs-bb-urteil').innerText;
        pt('pointerdown', A); for (let s = 1; s <= 6; s++) pt('pointermove', [A[0] + (Z[0] - A[0]) * s / 6, A[1] + (Z[1] - A[1]) * s / 6]); await warte(60); if (!U()) f.push('kein Urteil beim Ziehen'); if (lage() !== vor) f.push('der Plan ändert sich schon beim Ziehen'); pt('pointerup', Z); await warte(420); if (lage() === vor) f.push('Loslassen legt nichts ab'); if (S.B.liste.some(e => e.ox || e.oy)) f.push('das Gleiten endet nicht');
        // das Urteil gegen eine eigene Rechnung: Sonne je Kultur vorher und nachher
        { const v = _gsBeetLage(S, S.heb.R0), n = _gsBeetLage(S, _gsBBrecht(S)), t = U(); S.B.liste.forEach((e, j) => { const df = n.h[j] - v.h[j]; if (Math.abs(df) >= 2.5 && !S.B.liste.some((o, q) => q !== j && o.name === e.name) && t.split('\n').length < 9 && !t.includes(e.name)) f.push(e.name + ' verliert oder gewinnt ' + df.toFixed(1) + ' h, das Urteil schweigt'); }); if (!/Sonne/.test(t)) f.push('Urteil ohne Sonne: ' + t); }
        [...document.querySelectorAll('.gs-bb-hk button')].find(b => /Abbrechen/.test(b.textContent)).click(); if (lage() !== vor || S.heb) f.push('Abbrechen stellt nicht zurück');
        // antippen und uebernehmen: gleiche Kulturen, gleicher Tag, neuer Platz, rueckgaengig moeglich
        gsBeetHeben(i); for (let t = 0; t < 100 && !S.heb.fertig; t++) await warte(20); pt('pointerdown', Z); pt('pointerup', Z); feld.dispatchEvent(new MouseEvent('click', { detail: 1, clientX: Z[0], clientY: Z[1], bubbles: true, cancelable: true })); await warte(400); const soll = lage(), stk = P => P.plants.map(p => p.name + p.count).sort().join(); if (soll === vor) f.push('Antippen stellt nicht um'); const s0 = stk(plan); gsBeetAblegen(true); await warte(500); if (_gsPP.plan === plan) f.push('Übernehmen ändert den Plan nicht'); else { if (stk(_gsPP.plan) !== s0) f.push('beim Umstellen gingen Kulturen verloren'); const N = _gsSimBesetzung(_gsPP.plan).liste.map(e => e.name + ':' + e.x.toFixed(2) + ',' + e.y.toFixed(2)); soll.split('|').forEach(q => { if (!N.includes(q)) f.push('nicht übernommen: ' + q); }); }
        // bester Platz: nie schlechter als vorher
        S = null; for (const e0 of [0, 3, 6]) { const P = gsP4Plan(d); _gsPP.plan = P; _gsPP.data = d; box.innerHTML = gsPlanUeberblickBlock(P); gsBeetStart(P); S = _gsBB; const w0 = _gsBeetLage(S, _gsBBrecht(S)).wert; gsBeetHeben(e0); for (let t = 0; t < 100 && !S.heb.fertig; t++) await warte(20); document.getElementById('gs-bb-best').click(); await warte(350); const w1 = _gsBeetLage(S, _gsBBrecht(S)).wert; if (w1 < w0 - 1e-6) f.push('„Bester Platz“ macht es schlechter: ' + w0.toFixed(1) + ' → ' + w1.toFixed(1)); if (!U()) f.push('„Bester Platz“ sagt nichts'); gsBeetAblegen(false); }
        // das neue Wetter kommt mitten im Umstellen
        { const P = gsP4Plan(d); _gsPP.plan = P; _gsPP.data = d; P.filme = [{ t: 'x' }]; P.ferien = { von: '2027-07-10', bis: '2027-07-20' }; box.innerHTML = gsPlanUeberblickBlock(P); gsBeetStart(P); S = _gsBB; gsBeetHeben(0); const H = S.heb, wl = window.gsWeltWetterLaden; window.gsWeltWetterLaden = () => Promise.resolve(true); try { _gsPlanWetterNach(P); await warte(80); } finally { window.gsWeltWetterLaden = wl; } if (!_gsBB || _gsBB.heb !== H) f.push('das neue Wetter bricht das Umstellen ab'); for (let t = 0; t < 100 && !S.heb.fertig; t++) await warte(20); const q = Object.keys(S.heb.punkte)[0]; _gsBBhebLos(S, S.heb.punkte[q]); await warte(350); gsBeetAblegen(true); await warte(300); if (_gsPP.plan === P || !_gsPP.plan.filme || !_gsPP.plan.ferien) f.push('Animationen oder Feriendaten gehen beim Übernehmen verloren'); }
        // Urteil: gleichnamige Felder verstecken einander nicht; im Schatten keine Stunden; „1 Stunde“
        { const T = (h, li) => _gsBeetUrteil({ plan: { licht: li || 'full_sun' }, B: { liste: h.map(() => ({ name: 'Rettich' })) } }, { h: h.map(() => 9), gut: {}, schlecht: {} }, { h: h.map(x => 9 + x), gut: {}, schlecht: {} }).map(t => t[2]).join(' '); if (!/4,5 Stunden mehr/.test(T([4.5, -3.5])) || !/3,5 Stunden weniger/.test(T([4.5, -3.5]))) f.push('ein Feld versteckt das andere: ' + T([4.5, -3.5])); if (/Stunde/.test(T([-5], 'shade')) || !/weniger Licht/.test(T([-5], 'shade'))) f.push('Stunden im Schatten: ' + T([-5], 'shade')); if (!/rund 1 Stunde weniger/.test(T([-1]))) f.push(T([-1])); }
        // Schatten: die hohe Tomate suedlich vor dem Salat
        { const P = Object.assign({}, gsP4Plan(D(3, 3, '', 'Tomaten, Salat'))), B = _gsSimBesetzung(P), t = B.liste.find(e => e.name === 'Tomate'), s = B.liste.find(e => /salat/i.test(e.name) && !e.rolle) || B.liste.find(e => e.k.h < 0.5 && !e.rolle); if (t && s) { s.von = t.von; s.bis = t.bis; s.ernte = t.ernte; const Q = { plan: P, B: { liste: [t, s], start: B.start, tage: B.tage } }, R = (ty, sy) => [{ x: 0, y: ty, w: 3, h: 0.6 }, { x: 0, y: sy, w: 3, h: 0.6 }], N = _gsBeetLage(Q, R(0, 0.7)), Su = _gsBeetLage(Q, R(1.4, 0.7)); if (!(Su.h[1] < N.h[1] - 0.8)) f.push('Tomate im Süden nimmt keine Sonne: ' + Su.h[1] + ' / ' + N.h[1]); } }
        return { ok: !f.length, warum: [...new Set(f)].slice(0, 7).join(' · '), info: info.join(' · ') };
      } finally { box.remove(); if (_gsBB) _gsBB.aus = true; _gsBB = null; _gsPP.plan = alt.p; _gsPP.data = alt.d; if (alt.s) localStorage.setItem('gs_garden_plan_current', alt.s); else localStorage.removeItem('gs_garden_plan_current'); if (res) { res.innerHTML = ''; res.style.display = 'none'; } }
    },
  },
  {
    name: 'V7 · Pflanz-Begleiter: die Zentimeter in den Sätzen sind die Plätze aus dem Beetplan, jede Pflanze genau einmal; von gegenüber gespiegelt; Reihen abhaken hakt den Schritt ab',
    lauf: async () => {
      const f = [], alt = { p: _gsPP.plan, d: _gsPP.data }, u0 = localStorage.getItem('gs_pp_umgesetzt'); let info = '';
      try {
        for (const [w, l, sh] of [[5, 4], [1, 8], [5, 5, 'Kreis']]) {
          const d = { width: w, length: l, shape: sh || 'Rechteck', light: 'full_sun', soil: {}, level: 'medium', season: 'spring', wishes: 'Tomaten, Karotten, Radieschen, Salat, Zwiebeln', extra: '', _heute: new Date(2027, 2, 20) }, plan = gsP4Plan(d), L = gsPflanzplan(plan), be = _gsBeetListe(plan); let loch = 0; _gsPP.plan = plan; _gsPP.data = d;
          if (L.filter(x => x.art === 'beet').length !== be.length) f.push('Beete fehlen'); const soll = _gsSimBesetzung(plan).liste.filter(e => !e.p.existing).length; if (L.filter(x => x.e).length !== soll) f.push('Kulturen: ' + L.filter(x => x.e).length + ' statt ' + soll);
          for (const x of L.filter(x => x.e)) {
            const b = x.b, e = x.e; let n = 0; const orte = [];
            x.r.reihen.forEach((r, i) => { const T = _gsPflanzSatz(x, i, 0, plan), G = _gsPflanzSatz(x, i, 1, plan), za = t => (t.match(/(?:bei|von|zuletzt|letzte bei|bis|,|und) (\d+)(?= cm|,| und| bis)/g) || []).map(q => +q.match(/\d+/)[0]), s0 = +T[0].match(/Schnur (\d+) cm/)[1], s1 = +G[0].match(/Schnur (\d+) cm/)[1], quer = x.r.inX, ges = Math.round((quer ? b.h : b.w) * 100); if (Math.abs(s0 + s1 - ges) > 1) f.push(e.name + ': gegenüber ' + s0 + ' + ' + s1 + ' statt ' + ges);
              n += r.s.length; r.s.forEach(v => orte.push(quer ? [v, r.p] : [r.p, v])); const z = za(T[1]), rand = Math.round(((quer ? b.w : b.h)) * 100), ist = r.s.map(v => Math.round((quer ? v - b.x : b.y + b.h - v) * 100)).sort((a, c) => a - c); if (z[0] !== ist[0]) f.push(e.name + ': „' + T[1] + '“ beginnt nicht bei ' + ist[0]); if (r.s.length > 1 && !z.includes(ist[ist.length - 1])) f.push(e.name + ': „' + T[1] + '“ endet nicht bei ' + ist[ist.length - 1]); if (ist.some(q => q < 0 || q > rand)) f.push(e.name + ' ausserhalb des Beets'); if (/undefined|NaN|null/.test(T.join() + G.join())) f.push('Lücke im Satz: ' + T.join(' ')); });
            if (x.r.reihen.length > 1 && x.r.ab > x.r.reihen[1].p - x.r.reihen[0].p + 0.02) f.push(e.name + ': die Reihe läuft quer zu den Abständen'); if (n !== e.n) f.push(e.name + ': ' + n + ' Löcher für ' + e.n + ' Stück'); loch += n; const a = Math.max(0.03, e.k.a, e.k.r); _gsSimPlaetze(e).forEach(q => { if (!orte.some(o => Math.hypot(o[0] - q.x, o[1] - q.y) < a * 0.3 + 0.01)) f.push(e.name + ': im Beetplan steht eine Pflanze, wo kein Loch ist'); });
          } info += w + '×' + l + ' ' + loch + ' Löcher · ';
        }
        // bedienen
        // (der Prüfling wird gesucht: dieselbe Kultur am selben Tag an zwei Plätzen, gleich wie der Planer die Beete einteilt)
        let plan = _gsPP.plan, L = gsPflanzplan(plan); const mehr = q => L.filter(y => y.e && y.e.name === q.e.name && +y.d === +q.d).length > 1;
        for (const [w, l] of [[5, 4], [6, 5], [8, 4], [10, 6], [4, 4]]) { if (L.some(q => q.e && q.n > 1 && mehr(q))) break; const d = Object.assign({}, _gsPP.data, { width: w, length: l, shape: 'Rechteck' }); _gsPP.data = d; plan = _gsPP.plan = gsP4Plan(d); L = gsPflanzplan(plan); }
        const key = _gsPPplanId(plan), x = L.find(q => q.e && q.n > 1 && mehr(q)) || L.find(q => q.e && q.n > 1); if (!mehr(x)) f.push('Prüfling: keine Kultur an zwei Plätzen'); gsPflanzhilfe(x.e.name + '|' + _gsDayKey(x.d)); const el = document.getElementById('gs-pflanzhilfe'); if (!el) return { ok: false, warum: 'öffnet nicht' }; if (!el.innerText.includes(x.titel)) f.push('öffnet nicht bei der gewählten Kultur'); if (!/<svg/.test(el.innerHTML)) f.push('kein Bild');
        const gl = L.filter(q => q.e && q.e.name === x.e.name && +q.d === +x.d), n = gl.reduce((t, q) => t + q.n, 0); for (let i = 0; i < gl[0].n; i++) document.getElementById('gs-ph-ok').click(); if (Object.keys(_gsPPumgesetzt(key + '#hilfe')).length !== gl[0].n) f.push('nicht jede Reihe gemerkt'); const s = gsPlanSchritte(plan, gsPlanWelt(plan)).find(q => (q.art === 'pflanzen' || q.art === 'folge') && q.wer === x.e.name && _gsDayKey(q.d) === _gsDayKey(x.d)); if (!s) f.push('kein Schritt zu ' + x.e.name); else { if (gl.length > 1 && _gsPPumgesetzt(key + '#schritte')[s.id]) f.push('Schritt zu früh abgehakt'); gl.slice(1).forEach(q => { gsPflanzhilfeZu(L.findIndex(y => y.id === q.id)); for (let i = 0; i < q.n; i++) document.getElementById('gs-ph-ok').click(); }); if (!_gsPPumgesetzt(key + '#schritte')[s.id]) f.push('Schritt nicht abgehakt nach ' + n + ' Reihen'); }
        { const hk = L.find(q => q.e && !q.e.rolle && !plan.plants[q.e.nr].existing), p0 = plan.plants[hk.e.nr], id = hk.id, x0 = p0.x_m; p0.x_m = x0 + 0.3; const neu = gsPflanzplan(plan).some(q => q.id === id); p0.x_m = x0; if (neu) f.push('nach dem Umstellen gilt der alte Haken weiter'); }
        gsDismissOverlay(el); await new Promise(r => setTimeout(r, 400)); if (document.getElementById('gs-pflanzhilfe')) f.push('schliesst nicht'); gsPflanzhilfe(); const erst = _gsPH.L[_gsPH.i]; if (_gsPH.alle(erst)) f.push('öffnet bei etwas Erledigtem'); // voller Speicher: nichts abhaken, was nicht gespeichert ist
        const r0 = _gsPH.i + ':' + _gsPH.r; const echt = _gsPPumgesetztSetz; window._gsPPumgesetztSetz = () => false; document.getElementById('gs-ph-ok').click(); window._gsPPumgesetztSetz = echt; if (_gsPH.zu(_gsPH.L[+r0.split(':')[0]], +r0.split(':')[1])) f.push('voller Speicher: trotzdem abgehakt'); gsDismissOverlay(document.getElementById('gs-pflanzhilfe'));
        return { ok: !f.length, warum: [...new Set(f)].slice(0, 7).join(' · '), info };
      } finally { const e = document.getElementById('gs-pflanzhilfe'); if (e) e.remove(); _gsPP.plan = alt.p; _gsPP.data = alt.d; if (u0) localStorage.setItem('gs_pp_umgesetzt', u0); }
    },
  },
  {
    name: 'V7 · Ferien-Rechner: mit den genannten Giesstagen hat in vier von fünf Wetterverläufen keine Kultur Durst, mit einem weniger schon; länger weg heisst nie weniger giessen; ohne Beet keine Zahl',
    lauf: async () => {
      const f = [], alt = { p: _gsPP.plan, d: _gsPP.data }, info = [];
      try {
        const d = { width: 5, length: 4, shape: 'Rechteck', light: 'full_sun', soil: { type: 'sand' }, level: 'medium', season: 'spring', wishes: '6 Tomaten, viel Salat, Karotten, Zucchini, Zwiebeln', extra: '', weather: { lat: 47.4, lon: 8.5, hoehe: 450 }, _heute: new Date(2027, 2, 20) }, plan = gsP4Plan(d); _gsPP.plan = plan; _gsPP.data = d; const W = gsPlanWelt(plan), J = W.B.start.getFullYear(), T = (m, t) => new Date(J, m - 1, t);
        const nach = (r, l) => { const a = _gsTage(W.start, r.von), b = _gsTage(W.start, r.bis), voll = {}; voll[_gsTage(W.start, r.vor.d)] = 1; l.forEach(x => { voll[_gsTage(W.start, x)] = 1; }); let gut = 0; for (let s = 1; s <= 20; s++) { const w = _gsWeltRechnen(W.B, W.umwelt, Object.assign({}, W.opt, { saat: s, kurz: true, tage: b + 2, pause: { a, b, voll } })); if (!w.kul.some(k => k.pT && k.pT.length)) gut++; } return gut; };
        let vorher = -1; for (const [n, v, b] of [['1 Woche', T(7, 10), T(7, 17)], ['2 Wochen', T(7, 10), T(7, 24)], ['4 Wochen', T(7, 10), T(8, 7)]]) { const r = await gsFerienRechnen(plan, v, b); info.push(n + ': ' + r.besuche.length); if (r.viel) { f.push(n + ': täglich'); continue; } const g = nach(r, r.besuche.map(x => x.d)); if (g < 16 || g !== r.sicher) f.push(n + ': hält nur in ' + g + ' von 20, gesagt ' + r.sicher); if (r.besuche.length) { const h = nach(r, r.besuche.slice(0, -1).map(x => x.d)); if (h >= 16) f.push(n + ': der letzte Giesstag ist unnötig'); } if (r.besuche.length < vorher) f.push(n + ': weniger Giesstage als kürzer'); vorher = r.besuche.length; r.besuche.forEach(x => { if (x.d < v || x.d > b) f.push('Giesstag ausserhalb der Ferien'); if (!(x.l > 0) || !x.je.length) f.push('Giesstag ohne Liter'); }); if (r.mulch != null && !(r.mulch < r.besuche.length)) f.push('Mulch hilft nicht und steht doch da'); }
        if (!(vorher >= 2)) f.push('vier Wochen Hochsommer auf Sand und nur ' + vorher + ' Giesstage'); const w = await gsFerienRechnen(plan, T(3, 21), T(3, 26)); if (w.besuche && w.besuche.length) f.push('im März giessen'); const l = await gsFerienRechnen(plan, new Date(J + 2, 0, 1), new Date(J + 2, 0, 9)); if (!l.leer) f.push('nach der Planzeit steht eine Zahl');
        { const jz = _gsTage(W.start, T(7, 5)), jung = W.kul.filter(k => !k.e.dauer).sort((x, y) => Math.abs(x.von - jz) - Math.abs(y.von - jz))[0], a = jung.von - 3, w = _gsWeltRechnen(W.B, W.umwelt, Object.assign({}, W.opt, { saat: 3, kurz: true, tage: a + 40, pause: { a, b: a + 38, voll: {} } })); if (w.kul.some(k => k.von >= a && k.pT)) f.push('was erst in den Ferien gesät würde, zählt als durstig'); if (!w.kul.some(k => k.pT)) f.push('Prüfling: niemand hat Durst'); }
        // die Tagesrechnung ohne Ferien bleibt, wie sie war, und die Ferien vergiften den Zwischenspeicher nicht
        const a = _gsWeltRechnen(W.B, W.umwelt, Object.assign({}, W.opt)), b = gsPlanWelt(plan); if (Math.abs(a.liter - b.liter) > 1e-6) f.push('die normale Rechnung hat sich verschoben'); if (await gsFerienRechnen(plan, T(7, 10), T(7, 24), () => false)) f.push('rechnet weiter, obwohl der Plan gewechselt hat');
        // sechs bis acht Wochen auf Sand: alle Tage bis zur Rueckkehr, nicht abgeschnitten
        { const r = await gsFerienRechnen(plan, T(7, 10), T(9, 5)), l = [r.vor.d].concat(r.besuche.map(x => x.d), [r.bis]); if (r.viel || r.besuche.length < 10) f.push('acht Wochen: ' + r.besuche.length + ' Tage, täglich ' + r.viel); if (r.sicher < 16) f.push('acht Wochen: nur ' + r.sicher + ' von 20'); if (_gsTage(l[l.length - 2], r.bis) > 14) f.push('der Zettel endet zu früh: ' + _gsDatKurz(l[l.length - 2])); }
        // Quellen beim Namen: ohne Ort und Boden sagt er das; unter Glas kein Regen; Giftiges und Unbekanntes nie unter „reif“
        { const h = _gsFerienHtml(await gsFerienRechnen(gsP4Plan(Object.assign({}, d, { soil: {}, weather: null })), T(7, 10), T(7, 24))); if (!/deiner fehlt im Plan/.test(h) || !/dein Ort fehlt im Plan/.test(h)) f.push('ohne Ort und Boden: ' + h.slice(-200)); const G = gsP4Plan(Object.assign({}, d, { gartenKind: 'gewaechshaus', greenhouse: true })), g = _gsFerienHtml(await gsFerienRechnen(G, T(7, 10), T(7, 24))); if (/geregnet/.test(g)) f.push('Regen im Gewächshaus');
          const X = gsP4Plan(d); X.plants = X.plants.map(p => p.name === 'Tomate' ? Object.assign({}, p, { name: 'Roter Fingerhut', latin: 'Digitalis purpurea', yield_kg: 3 }) : p); const r = await gsFerienRechnen(X, T(7, 10), T(8, 7)); if (r.ernte.some(x => /Fingerhut/.test(x.n))) f.push('Fingerhut soll geerntet werden'); if (!r.ernte.length) f.push('Prüfling: nichts reif'); }
        // ein alter Bestand verschiebt den Plan nicht aus der Rechnung
        { const P = gsP4Plan(d); P.plants.push({ name: 'Himbeere', count: 1, existing: true, x_m: 0, y_m: 1.12, w_m: 0.3, h_m: 0.3, plant_date: '2020-04-01' }); const r = await gsFerienRechnen(P, T(7, 10), T(7, 24)); if (r.leer || !r.besuche.length) f.push('mit einer Himbeere von 2020: ' + (r.leer || 'kein Giesstag')); if (_gsSimBesetzung(P).start.getFullYear() !== J) f.push('der Plan beginnt ' + _gsSimBesetzung(P).start.getFullYear()); }
        // Eingabe
        const box = document.createElement('div'); box.innerHTML = _gsFerienBlock(plan); document.body.appendChild(box); const setz = (a, b) => { document.getElementById('gs-fe-von').value = a; document.getElementById('gs-fe-bis').value = b; }, aus = () => document.getElementById('gs-fe-aus').innerText, jz = new Date().getFullYear() + 1; await gsFerien(); if (!/beide Daten/.test(aus())) f.push('leer: ' + aus()); setz(jz + '-07-20', jz + '-07-10'); await gsFerien(); if (!/nach der Abreise/.test(aus())) f.push('verdreht: ' + aus()); setz('2020-07-01', '2020-07-10'); await gsFerien(); if (!/Vergangenheit/.test(aus())) f.push('vergangen: ' + aus()); setz(jz + '-06-01', jz + '-09-10'); await gsFerien(); if (!/zwei Monate/.test(aus())) f.push('zu lang: ' + aus()); box.remove();
        const r = await gsFerienRechnen(plan, T(7, 10), T(8, 7)), t = gsFerienText(r); r.besuche.forEach(x => { if (!t.includes(_gsDatTag(x.d))) f.push('Zettel ohne ' + _gsDatTag(x.d)); }); if (/undefined|NaN|…/.test(t + _gsFerienHtml(r))) f.push('Lücke im Zettel'); return { ok: !f.length, warum: [...new Set(f)].slice(0, 7).join(' · '), info: info.join(' · ') };
      } finally { _gsPP.plan = alt.p; _gsPP.data = alt.d; }
    },
  },
  {
    name: 'V6 · Überblick aus einem Guss: der Kopf nennt denselben ersten Schritt wie „Als Nächstes", Zahlen stehen mit Komma, kein doppeltes „…", die Pillen führen zu ihrem Abschnitt',
    lauf: async () => {
      const f = [], alt = { p: _gsPP.plan, d: _gsPP.data, s: localStorage.getItem('gs_garden_plan_current') }, M = document.getElementById('modal-planner-pro'), res = document.getElementById('pp-plan-result');
      try {
        for (const [w, l, wu, h] of [[5, 4, '6 Tomaten, Salat, Karotten, Zucchini, Basilikum, Erdbeeren, Bohnen', [2027, 1, 1]], [4, 3, 'Tomaten, Salat', [2026, 11, 24]]]) {
          const d = { width: w, length: l, shape: 'Rechteck', light: 'full_sun', soil: { type: 'loam' }, level: 'medium', season: 'spring', wishes: wu, extra: '', weather: { lat: 47.4, lon: 8.5, hoehe: 450 }, _heute: new Date(...h) }, p = gsP4Plan(d); M.classList.add('open'); gsPPgoStep(5); _gsP4Zeigen(p, d, { sichern: false }); await new Promise(r => setTimeout(r, 80)); const kopf = res.querySelector('.gs-ub-kopf').innerText, next = document.querySelector('#gs-planschritte') || res, S = gsPlanSchritte(p, gsPlanWelt(p))[0];
          if (kopf.indexOf(S.titel) < 0) f.push('Kopf nennt „' + S.titel + '“ nicht: ' + kopf.slice(0, 160)); const t = res.innerText; if (/… …/.test(t)) f.push('doppeltes …'); const z = t.match(/.{12}\d\.\d+ Pflege.{8}/); if (z) f.push('Punkt statt Komma: ' + z[0]);
          const pi = Array.from(res.querySelectorAll('.gs-ub-p')); if (pi.length < 3) f.push('Pillen fehlen'); for (const b of pi) { const id = (b.getAttribute('onclick') || '').match(/gsPlanHin\('([\w-]+)'\)/); if (!id || !document.getElementById(id[1])) f.push('„' + b.innerText + '“ führt nirgends hin'); else { b.click(); if (document.activeElement.id !== id[1]) f.push('Fokus nicht auf ' + id[1]); } }
        }
        return { ok: !f.length, warum: f.slice(0, 6).join(' · ') };
      } finally { M.classList.remove('open'); res.innerHTML = ''; _gsPP.plan = alt.p; _gsPP.data = alt.d; if (alt.s) localStorage.setItem('gs_garden_plan_current', alt.s); else localStorage.removeItem('gs_garden_plan_current'); }
    },
  },
  {
    name: 'V5 · jeder Text im Plan ist in allen Tabs hell und dunkel lesbar (4,5:1), und kein Datum steht als 2027-03-20 da',
    lauf: async () => {
      const f = [], war = document.body.classList.contains('dark'), px = c => { const m = c.match(/[\d.]+/g).map(Number); return m.length > 3 ? m : [...m, 1]; }, L = c => { const g = c.slice(0, 3).map(v => { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }); return .2126 * g[0] + .7152 * g[1] + .0722 * g[2]; };
      let zahl = 0; const M = document.getElementById('modal-planner-pro');
      try {
        for (const dunkel of [false, true]) {
          document.body.classList.toggle('dark', dunkel); M.classList.add('open'); gsPPgoStep(5);
          const d = { width: 4, length: 3, shape: 'Rechteck', light: 'full_sun', soil: { type: 'loam' }, level: 'medium', season: 'spring', wishes: 'Tomaten, Salat, Erdbeeren', extra: '', _heute: new Date(2027, 2, 20) }, p = gsP4Plan(d);
          p.notifications = [['high', '2027-03-20'], ['medium', '2027-03-21'], ['low', 'KW 14']].map(x => ({ priority: x[0], when: x[1], title: 'Probe', body: 'Text' })); _gsP4Zeigen(p, d, { sichern: false });
          for (const k of ['overview', 'umsetzen', 'jahr', 'plants', 'schedule', 'care']) {
            gsPPShowTab(document.getElementById('pp-plan-result'), k); await new Promise(r => setTimeout(r, 250)); document.getAnimations().forEach(a => { try { a.finish(); } catch (e) {} });   /* ein Tab-Knopf mitten im Farbwechsel ist nicht die Farbe, die man liest */
            M.querySelectorAll('details').forEach(x => { x.open = true; });
            const iso = (document.getElementById('pp-plan-result').innerText.match(/\b20\d\d-\d\d-\d\d\b/g) || []); if (iso.length) f.push(k + ': Datum roh ' + iso[0]);
            M.querySelectorAll('*').forEach(e => {
              if (!e.offsetWidth || e.disabled || e.closest('svg') || e.closest('#gs-beetbild') || ![...e.childNodes].some(x => x.nodeType === 3 && /[\p{L}\d]/u.test(x.data))) return;
              let q = e, bild = false; while (q && !(px(getComputedStyle(q).backgroundColor)[3] > .95)) { const g = getComputedStyle(q).backgroundImage; if (g !== 'none' && (/url\(|rgb\(/.test(g) || !q.matches('.pp-planbox'))) bild = true; q = q.parentElement; } if (!q || bild || getComputedStyle(q).backgroundImage !== 'none') return;   // Verlauf: nicht rechenbar
              const x = L(px(getComputedStyle(e).color)), y = L(px(getComputedStyle(q).backgroundColor)), v = (Math.max(x, y) + .05) / (Math.min(x, y) + .05); zahl++; if (v < 4.5) f.push((dunkel ? 'dunkel ' : 'hell ') + k + ' ' + v.toFixed(2) + ' „' + e.textContent.trim().slice(0, 30) + '“');
            });
          }
        }
        if (zahl < 600) f.push('nur ' + zahl + ' Texte gemessen');
        return { ok: !f.length, warum: [...new Set(f)].slice(0, 8).join(' · '), info: zahl + ' Texte' };
      } finally { document.body.classList.toggle('dark', war); M.classList.remove('open'); }
    },
  },
];

(async () => {
  // WebGL ohne Grafikkarte: die Simulation (V4) zeichnet wirklich
  const br = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const ctx = await br.newContext({ viewport: { width: 412, height: 915 } });
  const p = await ctx.newPage();
  const errs = [];
  p.on('pageerror', e => errs.push(e.message.split('\n')[0]));
  await p.route('**', r => r.request().url().startsWith('file:') ? r.continue() : r.abort());
  await p.addInitScript(SEED);
  await p.goto('file://' + path.resolve(__dirname, '..', 'index.html'), { waitUntil: 'domcontentloaded', timeout: 120000 });
  await p.waitForTimeout(4000);

  await p.addScriptTag({ path: path.resolve(__dirname, '..', 'assets', 'three.min.js') });   // file:// kennt /assets nicht
  // Die zwei Werkzeuge, die jeder Fall benutzt. Sie leben im Seitenkontext.
  await p.evaluate(({ agro, muster }) => {
    document.documentElement.classList.remove('gs-preauth');
    window.gsRequire = function () { return true; };
    window.gsToast = function () {}; window.showProfileToast = function () {};
    window._PF_AGRO = agro;
    window._PF_MUSTER = muster;

    // Ausgangslage: Zwilling mit Beeten + optionale alte Plaene.
    window._pfAufbau = function (o) {
      window._gsPPagroCache = { rows: JSON.parse(JSON.stringify(window._PF_AGRO)) };
      var t = {
        v: 1, ts: Date.now(), photo: null,
        bed: { width_m: 4, length_m: 3 },
        plants: (o.zwillingPflanzen || []).map(function (x, i) {
          return { id: 'p' + i, name: x.name, latin: '', emoji: '🌿',
                   x_m: x.x_m, y_m: x.y_m, w_m: x.w_m, h_m: x.h_m,
                   bed: '', light: '', confidence: 0.9, ix: null, iy: null };
        }),
        beds: (o.beete || []).map(function (b, i) {
          return { id: 'b' + i, label: b.label, x_m: b.x_m, y_m: b.y_m, w_m: b.w_m, h_m: b.h_m };
        }),
        zones: [], summary: '',
      };
      localStorage.setItem('gs_garden_twin', JSON.stringify(t));
      localStorage.setItem('gs_garden_plans', JSON.stringify(o.altePlaene || []));
      localStorage.removeItem('gs_plantings');
      localStorage.removeItem('gs_ernte_log');
      window.myPlants = [];
    };

    // Ein Plan aus einer knappen Liste — durchgerechnet wie im Ernstfall.
    window._pfPlan = function (pflanzen, ohnePruefwerk) {
      var plan = {
        summary: 'Prüfstand', bed: { width_m: 4, length_m: 3 },
        plants: pflanzen.map(function (x) {
          return { name: x.name, latin: '', count: 1, w_m: x.w_m, h_m: x.h_m,
                   x_m: x.x_m, y_m: x.y_m, light: '',
                   sow_date: x.sow_date || '', harvest_from: x.harvest_from || '',
                   harvest_to: x.harvest_to || '' };
        }),
      };
      _gsSanitizePlannerPlan(plan, { width: 4, length: 3 });   // (kw) FR-6: die Flaeche aus dem Formular, wie _gsPlanAufbereiten sie reicht
      if (!ohnePruefwerk) _gsPlanPruefwerk(plan, { width: 4, length: 3 });
      else _gsPlanPruefwerk(plan, {});
      return plan;
    };
  }, { agro: SEED.AGRONOMIE, muster: SEED.MUSTERPLAN });

  console.log('\n=== planer_check — rechnet der Planer, was er behauptet?');
  let kaputt = 0;
  const NUR = process.argv[2];   // Teil des Namens: nur diese Faelle
  for (const f of FAELLE.filter(x => !NUR || x.name.includes(NUR))) {
    let r;
    try {
      r = await p.evaluate(new Function('return (' + f.lauf.toString() + ')()'));
    } catch (e) { r = { ok: false, warum: 'Ausnahme: ' + e.message.split('\n')[0] }; }
    if (r && r.ok) console.log('  ok   ' + f.name + (r.info ? '   [' + r.info + ']' : ''));
    else { kaputt++; console.log('  !!   ' + f.name + '\n         → ' + ((r && r.warum) || 'unbekannt')); }
  }
  console.log('  ---');
  console.log('  Fälle geprueft: ' + FAELLE.filter(x => !NUR || x.name.includes(NUR)).length + ' · davon kaputt: ' + kaputt);
  console.log('  JS-Fehler waehrend der Pruefung: ' + (errs.length ? errs.length + ' (' + errs.slice(0, 2).join(' | ') + ')' : 'keine'));
  await br.close();
  process.exitCode = kaputt ? 1 : 0;
})();
