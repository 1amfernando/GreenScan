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
];
