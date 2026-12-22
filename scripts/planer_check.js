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
];

(async () => {
  const br = await chromium.launch();
  const ctx = await br.newContext({ viewport: { width: 412, height: 915 } });
  const p = await ctx.newPage();
  const errs = [];
  p.on('pageerror', e => errs.push(e.message.split('\n')[0]));
  await p.route('**', r => r.request().url().startsWith('file:') ? r.continue() : r.abort());
  await p.addInitScript(SEED);
  await p.goto('file://' + path.resolve(__dirname, '..', 'index.html'), { waitUntil: 'domcontentloaded', timeout: 120000 });
  await p.waitForTimeout(4000);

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
  for (const f of FAELLE) {
    let r;
    try {
      r = await p.evaluate(new Function('return (' + f.lauf.toString() + ')()'));
    } catch (e) { r = { ok: false, warum: 'Ausnahme: ' + e.message.split('\n')[0] }; }
    if (r && r.ok) console.log('  ok   ' + f.name + (r.info ? '   [' + r.info + ']' : ''));
    else { kaputt++; console.log('  !!   ' + f.name + '\n         → ' + ((r && r.warum) || 'unbekannt')); }
  }
  console.log('  ---');
  console.log('  Fälle geprueft: ' + FAELLE.length + ' · davon kaputt: ' + kaputt);
  console.log('  JS-Fehler waehrend der Pruefung: ' + (errs.length ? errs.length + ' (' + errs.slice(0, 2).join(' | ') + ')' : 'keine'));
  await br.close();
  process.exitCode = kaputt ? 1 : 0;
})();
