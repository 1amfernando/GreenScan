// Darf-ich-hier-Ampel: Was sagt die Auswertung zu einer nachgestellten
// identify-Antwort? Gemessen wird die echte Funktion in der geladenen App.
// Jeder Fall: [was, results, erwarteter Zustand].
'use strict';
const HEUTE = '23.12.2026';
const K = { layerBodId: 'ch.swisstopo.swissboundaries3d-kanton-flaeche.fill', attributes: { ak: 'VS' } };
const g = (layer, attributes) => ({ layerBodId: layer, attributes });
const park = (kategorie) => g('ch.bafu.schutzgebiete-paerke_nationaler_bedeutung', { name: 'Park', kategorie });
const schiess = (tage, kein, von, bis) => g('ch.vbs.schiessanzeigen',
  { bezeichnung: 'Platz', url_de: 'https://example.org/s', belegungsdatum: tage, kein_schiessen: kein, zeit_von: von, zeit_bis: bis });
const JAGD = g('ch.bafu.bundesinventare-jagdbanngebiete',
  { gebietsname: 'Aletschwald', refobjblatt: 'https://example.org/nr32.pdf', label: 'anderes' });

const messen = (seite, liste) => seite.evaluate(([l, heute]) => l.map(r => _gsDihAuswerten(r, heute)), [liste, HEUTE]);

function zustaende(name, faelle) {
  return {
    name,
    lauf: async (seite) => {
      const erg = await messen(seite, faelle.map(f => f[1]));
      const falsch = faelle.map((f, i) => erg[i].zustand === f[2] ? null : f[0] + ': ' + erg[i].zustand + ' statt ' + f[2]).filter(Boolean);
      return falsch.length ? { ok: false, warum: falsch.join(' · ') } : { ok: true, info: faelle.length + ' Antworten' };
    },
  };
}

module.exports = [
  zustaende('Ampel · keine Antwort, unlesbar oder kein Kanton ist „unklar“, nur ein leerer Kantonstreffer ist „grau“', [
    ['null', null, 'unklar'],
    ['kein Feld', undefined, 'unklar'],
    ['Objekt statt Liste', {}, 'unklar'],
    ['leer', [], 'unklar'],
    ['kaputter Eintrag', [K, null], 'unklar'],
    ['Gebiet ohne Kanton', [JAGD], 'unklar'],
    ['Eintrag ohne layerBodId', [K, { attributes: {} }], 'unklar'],
    ['Kanton ohne Kürzel', [g(K.layerBodId, {})], 'unklar'],
    ['nur Kanton', [K], 'grau'],
  ]),
  zustaende('Ampel · Nationalpark rot, jedes andere Gebiet gelb (auch eine unbekannte Ebene)', [
    ['SNP', [K, park('SNP')], 'rot'],
    ['anderer Park', [K, park('RNP')], 'gelb'],
    ['Jagdbann', [K, JAGD], 'gelb'],
    ['unbekannte Ebene', [K, g('constructor', {})], 'gelb'],
    ['rot gewinnt, egal in welcher Reihenfolge', [park('SNP'), JAGD, K], 'rot'],
  ]),
  zustaende('Ampel · Schiessanzeige: rot nur mit Schiessen heute, sonst gelb — nie grau', [
    ['heute', [K, schiess([HEUTE], [false])], 'rot'],
    ['heute kein Schiessen', [K, schiess([HEUTE], [true])], 'gelb'],
    ['nur der Text „false“ statt false: die vorsichtigere gewinnt', [K, schiess([HEUTE], ['false'])], 'rot'],
    ['anderer Tag', [K, schiess(['24.12.2026'], [false])], 'gelb'],
    ['ohne Datum', [K, schiess(null, null)], 'gelb'],
    ['zweites Fenster desselben Tags schiesst', [K, schiess([HEUTE, HEUTE], [true, false])], 'rot'],
    ['Angabe fehlt: die vorsichtigere gewinnt', [K, schiess([HEUTE], null)], 'rot'],
  ]),
  {
    name: 'Ampel · Kanton, Art, Name, Link und Zeiten kommen an',
    lauf: async (seite) => {
      const erg = await messen(seite, [
        [K, JAGD, park('SNP'), g('ch.bafu.wrz-wildruhezonen_portal', { wrz_name: 'Ruhe', label: 'x' })],
        [K, schiess(['22.12.2026', HEUTE, HEUTE, HEUTE], [false, false, true, false], ['0700', '0800', '1000', '1330'], ['0900', '1130', '1100', '1700'])],
        [K, schiess(null, null, null, null)],
      ]);
      const soll = [
        { zustand: 'rot', kanton: 'VS', gebiete: [
          { art: 'jagdbann', name: 'Aletschwald', link: 'https://example.org/nr32.pdf', zeiten: [] },
          { art: 'nationalpark', name: 'Park', link: '', zeiten: [] },
          { art: 'wildruhe', name: 'Ruhe', link: '', zeiten: [] }] },
        { zustand: 'rot', kanton: 'VS', gebiete: [
          { art: 'schiessen', name: 'Platz', link: 'https://example.org/s', zeiten: ['0800–1130', '1330–1700'] }] },
        { zustand: 'gelb', kanton: 'VS', gebiete: [
          { art: 'schiessen', name: 'Platz', link: 'https://example.org/s', zeiten: [] }] },
      ];
      const falsch = soll.map((s, i) => JSON.stringify(erg[i]) === JSON.stringify(s) ? null : 'Antwort ' + (i + 1) + ': ' + JSON.stringify(erg[i])).filter(Boolean);
      return falsch.length ? { ok: false, warum: falsch.join(' · ') } : { ok: true, info: '3 Antworten vollständig verglichen' };
    },
  },
  {
    name: 'Ampel · „art“ je Ebene, eine unbekannte („constructor“) ist „gebiet“',
    lauf: async (seite) => {
      const soll = {
        'ch.bafu.bundesinventare-jagdbanngebiete': 'jagdbann',
        'ch.bafu.wrz-wildruhezonen_portal': 'wildruhe',
        'ch.bafu.waldreservate': 'waldreservat',
        'ch.pronatura.naturschutzgebiete': 'pronatura',
        'ch.bafu.schutzgebiete-paerke_nationaler_bedeutung': 'park',
        'ch.bafu.bundesinventare-hochmoore': 'hochmoor',
        'ch.bafu.bundesinventare-flachmoore': 'flachmoor',
        'ch.bafu.bundesinventare-auen': 'aue',
        'ch.vbs.schiessanzeigen': 'schiessen',
        constructor: 'gebiet',
      };
      const ebenen = Object.keys(soll);
      const erg = await messen(seite, ebenen.map(e => [K, g(e, {})]));
      const falsch = ebenen.map((e, i) => (erg[i].gebiete[0] || {}).art === soll[e] ? null : e + ': ' + JSON.stringify(erg[i].gebiete)).filter(Boolean);
      return falsch.length ? { ok: false, warum: falsch.join(' · ') } : { ok: true, info: ebenen.length + ' Ebenen' };
    },
  },
  {
    name: 'Ampel · die Abfrage nennt alle zehn Ebenen und den ungerundeten Punkt',
    lauf: async (seite) => {
      const adresse = await seite.evaluate(() => _gsDihUrl(46.123456789, 7.987654321));
      const u = new URL(adresse);
      const soll = {
        geometryType: 'esriGeometryPoint', sr: '4326', geometry: '7.987654321,46.123456789', tolerance: '0',
        imageDisplay: '1000,1000,96', mapExtent: '5.9,45.8,10.6,47.9', returnGeometry: 'false', lang: 'de',
        layers: 'all:ch.bafu.bundesinventare-jagdbanngebiete,ch.bafu.wrz-wildruhezonen_portal,ch.bafu.waldreservate,'
          + 'ch.pronatura.naturschutzgebiete,ch.bafu.schutzgebiete-paerke_nationaler_bedeutung,ch.bafu.bundesinventare-hochmoore,'
          + 'ch.bafu.bundesinventare-flachmoore,ch.bafu.bundesinventare-auen,ch.vbs.schiessanzeigen,ch.swisstopo.swissboundaries3d-kanton-flaeche.fill',
      };
      const falsch = Object.keys(soll).filter(k => u.searchParams.get(k) !== soll[k]).map(k => k + '=' + u.searchParams.get(k));
      if (u.origin + u.pathname !== 'https://api3.geo.admin.ch/rest/services/all/MapServer/identify') falsch.push(u.origin + u.pathname);
      return falsch.length ? { ok: false, warum: falsch.join(' · ') } : { ok: true, info: '10 Ebenen, Punkt genau' };
    },
  },
  {
    name: 'Ampel · offline, HTTP-Fehler, unlesbar oder ohne „results“ ist „unklar“, eine gute Antwort kommt durch',
    lauf: async (seite) => {
      const erg = await seite.evaluate(async (kanton) => {
        const echt = window._gsFetch;
        const antwort = (ok, json) => async () => ({ ok, status: ok ? 200 : 400, json });
        const wege = {
          offline: async () => { throw new TypeError('Failed to fetch'); },
          'HTTP 400': antwort(false, async () => ({ results: [kanton] })),
          'kein JSON': antwort(true, async () => { throw new SyntaxError('kaputt'); }),
          'null': antwort(true, async () => null),
          'ohne results': antwort(true, async () => ({})),
          gut: antwort(true, async () => ({ results: [kanton] })),
        };
        const aus = {};
        let gesehen = null;
        try {
          for (const [was, f] of Object.entries(wege)) {
            window._gsFetch = (url, init, ms) => { gesehen = { url: String(url), ms }; return f(); };
            aus[was] = await _gsDihPruefen(46.5, 7.5).then(r => r.zustand, e => 'wirft: ' + e.message);
          }
        } finally { window._gsFetch = echt; }
        return { aus, gesehen, adresse: _gsDihUrl(46.5, 7.5) };
      }, K);
      const falsch = Object.entries(erg.aus).filter(([was, z]) => z !== (was === 'gut' ? 'grau' : 'unklar')).map(([was, z]) => was + ': ' + z);
      if (!erg.gesehen || erg.gesehen.url !== erg.adresse || erg.gesehen.ms !== 10000) falsch.push('Aufruf: ' + JSON.stringify(erg.gesehen));
      return falsch.length ? { ok: false, warum: falsch.join(' · ') } : { ok: true, info: Object.keys(erg.aus).length + ' Wege' };
    },
  },
  {
    name: 'Ampel · „heute“ ist der Tag in Zürich (TT.MM.JJJJ), auch kurz nach Mitternacht',
    lauf: async (seite) => {
      // [Uhr in UTC, Tag in Zuerich, Tag davor]
      const uhren = [
        ['2026-12-23T23:30:00Z', '24.12.2026', '23.12.2026'],
        ['2026-06-30T22:30:00Z', '01.07.2026', '30.06.2026'],
        ['2027-01-04T23:05:00Z', '05.01.2027', '04.01.2027'],
      ];
      const erg = await seite.evaluate(async ([liste, kanton]) => {
        const echtFetch = window._gsFetch, EchtDate = window.Date;
        const lauf = async (uhr, tag) => {
          window._gsFetch = async () => ({ ok: true, status: 200, json: async () => ({ results: [kanton,
            { layerBodId: 'ch.vbs.schiessanzeigen', attributes: { belegungsdatum: [tag], kein_schiessen: [false] } }] }) });
          window.Date = class extends EchtDate { constructor(...a) { if (a.length) super(...a); else super(uhr); } static now() { return new EchtDate(uhr).getTime(); } };
          return (await _gsDihPruefen(46.5, 7.5)).zustand;
        };
        const aus = [];
        try {
          for (const [uhr, heute, gestern] of liste) aus.push([await lauf(uhr, heute), await lauf(uhr, gestern)]);
        } finally { window._gsFetch = echtFetch; window.Date = EchtDate; }
        return aus;
      }, [uhren, K]);
      const falsch = erg.map((e, i) => e[0] === 'rot' && e[1] === 'gelb' ? null : uhren[i][0] + ': heute ' + e[0] + ', gestern ' + e[1]).filter(Boolean);
      return falsch.length ? { ok: false, warum: falsch.join(' · ') } : { ok: true, info: uhren.length + ' Uhrzeiten nach Mitternacht' };
    },
  },
];
