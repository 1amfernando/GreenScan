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

// Attribute in der Form, die der Dienst am 23.12.2026 lieferte: die Inventare
// ausser Jagdbann schreiben „refobjblat“ (ein t), Wildruhezonen nur url_kanton.
const BLATT = (ebene) => 'https://api3.geo.admin.ch/featureattachments/' + ebene + '/objectsheets/2025revision/nr4.pdf';
const inventar = (kurz, mehr) => g('ch.bafu.bundesinventare-' + kurz,
  { name: 'Fanel', objnummer: 4, refobjblat: BLATT('ch.bafu.bundesinventare-' + kurz), label: 'Fanel', ...mehr });
const ruhe = (best_de, schutzzeit) => g('ch.bafu.wrz-wildruhezonen_portal',
  { wrz_name: 'Engelberg (Nr. 21.Steinig-Stalden)', schutzs_de: 'rechtsverbindlich', best_de, schutzzeit, kanton: 'OW',
    url_kanton: 'https://www.ow.ch/de/verwaltung/dienstleistungen/?dienst_id=2069', label: 'Engelberg' });
const BEST = 'Zutrittsverbot abseits der eingezeichneten Wege, Leinenpflicht';

const heute = () => new Intl.DateTimeFormat('de-CH', { timeZone: 'Europe/Zurich', day: '2-digit', month: '2-digit', year: 'numeric' }).format(new Date());

// Das Karten-Popup echt oeffnen: Leaflet laden, Karte bauen, auf einen Punkt tippen.
// _gsFetch wird gestellt und jede Anfrage in window.__dih gemerkt.
const karte = (seite) => seite.evaluate(async () => {
  // Auch das Stylesheet: unter file:// zeigt /assets/leaflet.css ins Leere, ohne es liegt das Popup irgendwo.
  if (!window.__leafletCss) await new Promise(res => { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = 'assets/leaflet.css'; l.onload = l.onerror = () => { window.__leafletCss = true; res(); }; document.head.appendChild(l); });
  if (typeof L === 'undefined') await new Promise(res => { const s = document.createElement('script'); s.src = 'assets/leaflet.js'; s.onload = res; s.onerror = res; document.head.appendChild(s); });
  try { switchTab('map'); } catch (e) {}
  await new Promise(res => setTimeout(res, 300));
  if (!gsMap) gsCreateMap();
  await new Promise(res => setTimeout(res, 900));
  if (!window.__dihEcht) window.__dihEcht = window._gsFetch;
  window.__dih = [];
  window.__tipp = async (lat, lng) => { gsMap.fire('click', { latlng: L.latLng(lat, lng) }); await new Promise(res => setTimeout(res, 350)); return gsMap._popup.getElement(); };
  window.__antwort = (results) => ({ ok: true, status: 200, json: async () => ({ results }) });
  window.__warte = () => new Promise(res => setTimeout(res, 100));
});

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
          { art: 'schiessen', name: 'Platz', link: 'https://example.org/s', zeiten: [], grund: 'ohne_zeiten' }] },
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
        'ch.bafu.bundesinventare-vogelreservate': 'vogelreservat',
        'ch.bafu.bundesinventare-trockenwiesen_trockenweiden': 'trockenwiese',
        'ch.bafu.bundesinventare-amphibien': 'amphibien',
        'ch.bafu.bundesinventare-moorlandschaften': 'moorlandschaft',
        constructor: 'gebiet',
      };
      const ebenen = Object.keys(soll);
      const erg = await messen(seite, ebenen.map(e => [K, g(e, {})]));
      const falsch = ebenen.map((e, i) => (erg[i].gebiete[0] || {}).art === soll[e] ? null : e + ': ' + JSON.stringify(erg[i].gebiete)).filter(Boolean);
      return falsch.length ? { ok: false, warum: falsch.join(' · ') } : { ok: true, info: ebenen.length + ' Ebenen' };
    },
  },
  zustaende('Ampel · ein Schiessdatum, das nicht TT.MM.JJJJ ist, macht „unklar“ — nie milder, Rot bleibt Rot', [
    ['ISO-Datum', [K, schiess(['2026-12-23'], [false])], 'unklar'],
    ['ohne führende Null', [K, schiess(['3.1.2027'], [false])], 'unklar'],
    ['leerer Text', [K, schiess([''], [false])], 'unklar'],
    ['null in der Liste', [K, schiess([null], [false])], 'unklar'],
    ['unlesbar neben einem anderen Tag', [K, schiess(['24.12.2026', 'morgen'], [false, false])], 'unklar'],
    ['unlesbar neben einem anderen Gebiet', [K, JAGD, schiess(['morgen'], [false])], 'unklar'],
    ['unlesbar, aber heute wird geschossen', [K, schiess(['morgen', HEUTE], [false, false])], 'rot'],
    ['unlesbar, aber Nationalpark', [park('SNP'), schiess(['morgen'], [false]), K], 'rot'],
  ]),
  {
    name: 'Ampel · die vier Inventare sind gelb, mit Name und Blatt („refobjblat“) — auch Moore und Auen',
    lauf: async (seite) => {
      const kurz = ['vogelreservate', 'trockenwiesen_trockenweiden', 'amphibien', 'moorlandschaften', 'hochmoore', 'flachmoore', 'auen'];
      const erg = await messen(seite, kurz.map(k => [K, inventar(k)]));
      const falsch = kurz.map((k, i) => {
        const x = erg[i].gebiete[0] || {};
        return erg[i].zustand === 'gelb' && x.name === 'Fanel' && x.link === BLATT('ch.bafu.bundesinventare-' + k) ? null : k + ': ' + JSON.stringify(erg[i]);
      }).filter(Boolean);
      return falsch.length ? { ok: false, warum: falsch.join(' · ') } : { ok: true, info: kurz.length + ' Inventare' };
    },
  },
  {
    name: 'Ampel · Popup: neue Arten benannt, Wildruhezone mit Bestimmung, Schutzzeit und Kantonslink, Schiessplatz sagt warum gelb',
    lauf: async (seite, h) => {
      await karte(seite);
      const r = await seite.evaluate(async (lagen) => {
        const aus = {};
        try {
          for (const [was, results] of Object.entries(lagen)) {
            gsMap.closePopup();
            window._gsFetch = async () => window.__antwort(results);
            const pop = await window.__tipp(46.85663, 8.39572);
            pop.querySelector('#gs-dih-btn').click(); await window.__warte();
            const ziel = pop.querySelector('#gs-dih');
            aus[was] = { text: ziel.textContent, imgs: ziel.querySelectorAll('img').length, links: Array.from(ziel.querySelectorAll('a')).map(a => a.getAttribute('href')) };
          }
        } finally { window._gsFetch = window.__dihEcht; }
        return aus;
      }, {
        neu: [K, inventar('vogelreservate'), inventar('trockenwiesen_trockenweiden'), inventar('amphibien'), inventar('moorlandschaften')],
        ruhe: [K, ruhe(BEST, '01.12. - 30.04.')],
        boese: [K, ruhe(h.BOESE, '<b>immer</b>')],
        kein: [K, schiess([heute()], [true])],
        anders: [K, schiess(['01.01.2000'], [false])],
        ohne: [K, schiess(null, null)],
      });
      const falsch = [];
      const hat = (was, ...t) => t.filter(x => !r[was].text.includes(x)).forEach(x => falsch.push(was + ': „' + x + '“ fehlt'));
      hat('neu', 'Wasser- und Zugvogelreservat', 'Trockenwiese oder -weide', 'Amphibienlaichgebiet', 'Moorlandschaft', 'Fanel');
      hat('ruhe', BEST, 'Schutzzeit: 01.12. - 30.04.');
      hat('boese', h.BOESE, '<b>immer</b>');
      hat('kein', 'Für heute kein Schiessen gemeldet.');
      hat('anders', 'Für heute kein Schiessen gemeldet.');
      hat('ohne', 'Keine Zeiten veröffentlicht.');
      if (r.ohne.text.includes('Für heute kein') || r.kein.text.includes('Keine Zeiten')) falsch.push('Grund verwechselt');
      if (JSON.stringify(r.ruhe.links) !== '["https://www.ow.ch/de/verwaltung/dienstleistungen/?dienst_id=2069"]') falsch.push('Kantonslink: ' + JSON.stringify(r.ruhe.links));
      if (r.boese.imgs || (await h.pwned()) !== null) falsch.push('Servertext wird ausgeführt');
      return falsch.length ? { ok: false, warum: falsch.join(' · ') } : { ok: true, info: '6 Antworten im echten Popup' };
    },
  },
  {
    name: 'Ampel · Popup: „Stand: TT.MM.JJJJ, HH:MM“ in Zürcher Zeit steht bei der Quelle, derselbe Augenblick wie „heute“',
    lauf: async (seite) => {
      await karte(seite);
      // [Uhr in UTC, Tag in Zuerich, Stand]
      const uhren = [
        ['2026-12-23T23:05:00Z', '24.12.2026', 'Stand: 24.12.2026, 00:05'],
        ['2026-06-30T12:07:00Z', '30.06.2026', 'Stand: 30.06.2026, 14:07'],
      ];
      const r = await seite.evaluate(async ([liste, kanton]) => {
        const EchtDate = window.Date;
        const aus = [];
        try {
          for (const [uhr, tag] of liste) {
            gsMap.closePopup();
            window._gsFetch = async () => window.__antwort([kanton, { layerBodId: 'ch.vbs.schiessanzeigen', attributes: { belegungsdatum: [tag], kein_schiessen: [false] } }]);
            const pop = await window.__tipp(46.5, 7.5);
            window.Date = class extends EchtDate { constructor(...a) { if (a.length) super(...a); else super(uhr); } static now() { return new EchtDate(uhr).getTime(); } };
            pop.querySelector('#gs-dih-btn').click(); await window.__warte();
            window.Date = EchtDate;
            aus.push([pop.querySelector('#gs-dih > div > div:last-child').textContent, pop.querySelector('#gs-dih').textContent]);
          }
        } finally { window._gsFetch = window.__dihEcht; window.Date = EchtDate; }
        return aus;
      }, [uhren, K]);
      const falsch = r.map((x, i) => x[0].includes(uhren[i][2]) && x[0].includes('swisstopo') && x[1].includes('Hier heute nicht') ? null : uhren[i][0] + ': ' + x[0]).filter(Boolean);
      return falsch.length ? { ok: false, warum: falsch.join(' · ') } : { ok: true, info: uhren.length + ' Uhrzeiten' };
    },
  },
  {
    name: 'Ampel · die Abfrage nennt alle vierzehn Ebenen und den ungerundeten Punkt',
    lauf: async (seite) => {
      const adresse = await seite.evaluate(() => _gsDihUrl(46.123456789, 7.987654321));
      const u = new URL(adresse);
      const soll = {
        geometryType: 'esriGeometryPoint', sr: '4326', geometry: '7.987654321,46.123456789', tolerance: '0',
        imageDisplay: '1000,1000,96', mapExtent: '5.9,45.8,10.6,47.9', returnGeometry: 'false', lang: 'de',
        layers: 'all:ch.bafu.bundesinventare-jagdbanngebiete,ch.bafu.wrz-wildruhezonen_portal,ch.bafu.waldreservate,'
          + 'ch.pronatura.naturschutzgebiete,ch.bafu.schutzgebiete-paerke_nationaler_bedeutung,ch.bafu.bundesinventare-hochmoore,'
          + 'ch.bafu.bundesinventare-flachmoore,ch.bafu.bundesinventare-auen,ch.vbs.schiessanzeigen,'
          + 'ch.bafu.bundesinventare-vogelreservate,ch.bafu.bundesinventare-trockenwiesen_trockenweiden,'
          + 'ch.bafu.bundesinventare-amphibien,ch.bafu.bundesinventare-moorlandschaften,ch.swisstopo.swissboundaries3d-kanton-flaeche.fill',
      };
      const falsch = Object.keys(soll).filter(k => u.searchParams.get(k) !== soll[k]).map(k => k + '=' + u.searchParams.get(k));
      if (u.origin + u.pathname !== 'https://api3.geo.admin.ch/rest/services/all/MapServer/identify') falsch.push(u.origin + u.pathname);
      return falsch.length ? { ok: false, warum: falsch.join(' · ') } : { ok: true, info: '14 Ebenen, Punkt genau' };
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
  {
    name: 'Ampel · Popup: vor dem Knopf keine Anfrage, der Hinweis steht da, jeder Zustand zeigt Satz, Schontage-Satz und Quelle, der Knopf geht danach wieder',
    lauf: async (seite, h) => {
      await karte(seite);
      h.anfragen();
      const r = await seite.evaluate(async ([kanton, jagd, snp, schuss]) => {
        const aus = { zustaende: {} };
        const antworten = { rot: [kanton, snp], schiessen: [kanton, schuss], gelb: [kanton, jagd], grau: [kanton], unklar: null };
        try {
          for (const [was, results] of Object.entries(antworten)) {
            let los;
            window._gsFetch = (url, init, ms) => { if (!String(url).includes('MapServer/identify')) return window.__dihEcht(url, init, ms); window.__dih.push(String(url)); return new Promise(res => { los = () => res(window.__antwort(results)); }); };
            const vorher = window.__dih.length;
            const pop = await window.__tipp(46.5, 7.5);
            const knopf = pop.querySelector('#gs-dih-btn');
            if (!knopf) return { fehler: 'kein Knopf im Popup' };
            const vor = { anfragen: window.__dih.length - vorher, text: pop.textContent, knopf: knopf.textContent };
            knopf.click();
            const laedt = { text: pop.querySelector('#gs-dih').textContent, gesperrt: knopf.disabled };
            los(); await window.__warte();
            aus.zustaende[was] = { vor, laedt, text: pop.querySelector('#gs-dih').textContent, gesperrt: knopf.disabled,
              links: Array.from(pop.querySelectorAll('#gs-dih a')).map(a => a.getAttribute('href')), punkt: window.__dih[window.__dih.length - 1] };
          }
        } finally { window._gsFetch = window.__dihEcht; }
        return aus;
      }, [K, JAGD, park('SNP'), schiess([heute()], [false], ['0800'], ['1130'])]);
      if (r.fehler) return { ok: false, warum: r.fehler };
      if (h.anfragen().some(u => u.includes('api3.geo.admin.ch'))) return { ok: false, warum: 'echte Anfrage an swisstopo' };
      const soll = {
        rot: ['Hier heute nicht sammeln.', 'Nationalpark', 'Park', 'Sammeln ist hier verboten.'],
        schiessen: ['Hier heute nicht sammeln.', 'Schiessanzeige', 'Platz', '08:00–11:30'],
        gelb: ['Hier gilt etwas Besonderes. Regeln dort prüfen.', 'Jagdbanngebiet', 'Aletschwald', 'Kanton VS'],
        grau: ['Nichts gefunden. Das ist keine Erlaubnis.'],
        unklar: ['Nicht prüfbar.'],
      };
      const immer = ['Kantonale und kommunale Schutzgebiete, Schontage und Höchstmengen sind nicht geprüft.', 'swisstopo / geo.admin.ch'];
      const falsch = [];
      for (const [was, z] of Object.entries(r.zustaende)) {
        if (z.vor.anfragen !== 0) falsch.push(was + ': Anfrage vor dem Knopf');
        if (!z.vor.text.includes('Der genaue Punkt geht an swisstopo.')) falsch.push(was + ': Hinweis fehlt');
        if (z.vor.knopf.trim() !== 'Darf ich hier sammeln?') falsch.push(was + ': Knopf heisst ' + z.vor.knopf);
        if (!z.laedt.text.includes('wird abgefragt') || !z.laedt.gesperrt) falsch.push(was + ': Ladezeile ' + JSON.stringify(z.laedt));
        soll[was].concat(immer).filter(t => !z.text.includes(t)).forEach(t => falsch.push(was + ': „' + t + '“ fehlt'));
        if (/gr(ü|ue)n|erlaubt\b/i.test(z.text)) falsch.push(was + ': sagt „erlaubt“/grün');
        if (z.gesperrt) falsch.push(was + ': Knopf bleibt gesperrt');
        if (!z.punkt.includes('geometry=7.5%2C46.5')) falsch.push(was + ': Punkt ' + z.punkt);
      }
      if (JSON.stringify(r.zustaende.gelb.links) !== '["https://example.org/nr32.pdf"]') falsch.push('Link: ' + JSON.stringify(r.zustaende.gelb.links));
      return falsch.length ? { ok: false, warum: falsch.join(' · ') } : { ok: true, info: '5 Antworten im echten Popup' };
    },
  },
  {
    name: 'Ampel · Popup: Name und Link vom Server werden Text, „javascript:“ wird kein Link',
    lauf: async (seite, h) => {
      await karte(seite);
      const r = await seite.evaluate(async ([kanton, boese]) => {
        window._gsFetch = async () => window.__antwort([kanton,
          { layerBodId: 'ch.bafu.waldreservate', attributes: { name: boese, url_de: 'javascript:window.__pwned=2' } },
          { layerBodId: 'ch.bafu.waldreservate', attributes: { name: 'zwei', url_de: 'https://example.org/"onmouseover="window.__pwned=3' } }]);
        try {
          const pop = await window.__tipp(46.5, 7.5);
          pop.querySelector('#gs-dih-btn').click(); await new Promise(res => setTimeout(res, 300));
          const ziel = pop.querySelector('#gs-dih');
          return { text: ziel.textContent, imgs: ziel.querySelectorAll('img').length,
            links: Array.from(ziel.querySelectorAll('a')).map(a => a.getAttribute('href')), on: ziel.querySelectorAll('[onmouseover]').length };
        } finally { window._gsFetch = window.__dihEcht; }
      }, [K, h.BOESE]);
      const p = await h.pwned();
      const ok = p === null && r.imgs === 0 && r.on === 0 && r.text.includes(h.BOESE) && r.links.every(l => /^https:/.test(l)) && r.links.length === 1;
      return ok ? { ok: true, info: 'Text, 1 sauberer Link' } : { ok: false, warum: JSON.stringify({ p, r }) };
    },
  },
  {
    name: 'Ampel · Popup: die Antwort zu einem früheren Punkt oder Konto erscheint nicht',
    lauf: async (seite) => {
      await karte(seite);
      const r = await seite.evaluate(async ([kanton, jagd, snp]) => {
        const offen = [];
        window._gsFetch = () => new Promise(res => offen.push(results => res(window.__antwort(results))));
        const uid = gsStore.get('gs_sb_uid', null);
        const aus = {};
        try {
          // 1) zwei Punkte, die erste Antwort kommt zuletzt
          let pop = await window.__tipp(46.5, 7.5);
          pop.querySelector('#gs-dih-btn').click();
          pop = await window.__tipp(46.6, 7.6);
          pop.querySelector('#gs-dih-btn').click();
          offen[1]([kanton, jagd]); await window.__warte();
          offen[0]([kanton, snp]); await window.__warte();
          aus.zwei = pop.querySelector('#gs-dih').textContent;
          // 2) neuer Punkt ohne Knopfdruck: das neue Popup bleibt leer
          pop.querySelector('#gs-dih-btn').click();
          pop = await window.__tipp(46.7, 7.7);
          offen[2]([kanton, snp]); await window.__warte();
          aus.ohne = pop.querySelector('#gs-dih').textContent;
          // 3) die Person wechselt, waehrend die Antwort unterwegs ist
          pop.querySelector('#gs-dih-btn').click();
          gsStore.set('gs_sb_uid', 'jemand-anderes');
          offen[3]([kanton, snp]); await window.__warte();
          aus.konto = pop.querySelector('#gs-dih').textContent;
          aus.kontoOffen = gsMap._popup.isOpen();
        } finally { window._gsFetch = window.__dihEcht; gsStore.set('gs_sb_uid', uid); }
        return aus;
      }, [K, JAGD, park('SNP')]);
      const falsch = [];
      if (!r.zwei.includes('Aletschwald') || r.zwei.includes('Nationalpark')) falsch.push('zwei Punkte: ' + r.zwei);
      if (r.ohne !== '') falsch.push('ohne Knopfdruck: ' + r.ohne);
      if (r.konto.includes('Nationalpark')) falsch.push('Kontowechsel: ' + r.konto);
      if (r.kontoOffen) falsch.push('Kontowechsel: Popup bleibt offen: ' + r.konto);
      return falsch.length ? { ok: false, warum: falsch.join(' · ') } : { ok: true, info: '3 Lagen' };
    },
  },
  {
    name: 'Ampel · eine Antwort, deren Rumpf hängt, endet nach 10 s als „unklar“',
    lauf: async (seite) => {
      const r = await seite.evaluate(async () => {
        const echt = window._gsFetch;
        window._gsFetch = async () => ({ ok: true, status: 200, json: () => new Promise(() => {}) });
        const start = Date.now();
        try {
          const zustand = await Promise.race([_gsDihPruefen(46.5, 7.5).then(x => x.zustand), new Promise(res => setTimeout(() => res('haengt'), 14000))]);
          return { zustand, ms: Date.now() - start };
        } finally { window._gsFetch = echt; }
      });
      return r.zustand === 'unklar' && r.ms >= 9500 ? { ok: true, info: r.ms + ' ms' } : { ok: false, warum: r.zustand + ' nach ' + r.ms + ' ms' };
    },
  },
  {
    name: 'Ampel · kleines Telefon (360×640): Hinweis vor dem Knopf, Antwortkopf und Quelle liegen sichtbar auf der Karte',
    lauf: async (seite) => {
      await seite.setViewportSize({ width: 360, height: 640 });
      try {
        await karte(seite);
        const falsch = await seite.evaluate(async ([kanton, jagd, snp]) => {
          const falsch = [];
          const warte = (ms) => new Promise(res => setTimeout(res, ms));
          const rollen = (el) => { for (let p = el.parentElement; p; p = p.parentElement) if (/auto|scroll/.test(getComputedStyle(p).overflowY) && p.scrollHeight > p.clientHeight) return p; return null; };
          const sichtbar = (el) => {
            const r = el.getBoundingClientRect(), m = document.getElementById('gs-map').getBoundingClientRect();
            // am linken Rand geprobt: dort liegen die Zoom-Knoepfe ueber dem Popup
            const oben = document.elementFromPoint(r.left + 3, r.top + Math.min(r.height / 2, 10));
            return r.height > 0 && r.top >= m.top && r.bottom <= m.bottom && r.left >= m.left && r.right <= m.right && !!oben && el.contains(oben);
          };
          const lang = { layerBodId: 'ch.bafu.wrz-wildruhezonen_portal', attributes: { wrz_name: 'Engelberg (Nr. 21.Steinig-Stalden)', best_de: 'Zutrittsverbot abseits der eingezeichneten Wege, Leinenpflicht', schutzzeit: '01.12. - 30.04.', url_kanton: 'https://www.ow.ch/' } };
          const lagen = { grau: [kanton], 'fünf Gebiete': [kanton, snp, jagd, jagd, jagd, jagd], 'Wildruhezone mit Bestimmung': [kanton, lang] };
          try {
            gsMap.invalidateSize(false); await warte(300);
            for (const [was, results] of Object.entries(lagen)) {
              gsMap.closePopup(); await warte(300);
              window._gsFetch = async () => window.__antwort(results);
              // am rechten Rand getippt: die Karte rueckt das Popup dorthin, wo der Kompass liegt
              const ecke = gsMap.containerPointToLatLng([gsMap.getSize().x - 15, gsMap.getSize().y / 2]);
              const pop = await window.__tipp(ecke.lat, ecke.lng); await warte(600);
              const knopf = pop.querySelector('#gs-dih-btn');
              const hinweis = Array.from(pop.querySelectorAll('div')).find(d => d.textContent === 'Der genaue Punkt geht an swisstopo.');
              // so weit rollen, dass der Knopf eben zur Haelfte erscheint: antippbar heisst, der Hinweis war zu sehen
              let box = rollen(knopf);
              if (box) { const k = knopf.getBoundingClientRect(); box.scrollTop += (k.top + k.height / 2) - box.getBoundingClientRect().bottom + 2; await warte(100); }
              if (!sichtbar(hinweis)) falsch.push(was + ': Hinweis nicht sichtbar, wenn der Knopf erscheint');
              knopf.click(); await warte(800);
              const kopf = pop.querySelector('#gs-dih > div > div');
              const quelle = pop.querySelector('#gs-dih > div > div:last-child');
              if (!sichtbar(kopf)) falsch.push(was + ': Antwortkopf nicht sichtbar');
              // der Kompass liegt ueber der Karte: er darf den ✕ nirgends beruehren, nicht nur in der Mitte nicht
              const z = document.querySelector('.leaflet-popup-close-button').getBoundingClientRect();
              const kompass = document.getElementById('gs-map-compass'), c = kompass.getBoundingClientRect();
              if (getComputedStyle(kompass).visibility !== 'hidden' && c.width && c.left < z.right && c.right > z.left && c.top < z.bottom && c.bottom > z.top) falsch.push(was + ': Kompass liegt auf dem ✕');
              box = rollen(quelle);
              if (box) { box.scrollTop = box.scrollHeight; await warte(100); }
              if (!sichtbar(quelle)) falsch.push(was + ': Quelle nicht sichtbar');
              if (document.getElementById('gs-map').scrollTop) falsch.push(was + ': die Karte selbst wurde gerollt');
            }
          } finally { window._gsFetch = window.__dihEcht; }
          gsMap.closePopup(); await warte(300);
          if (getComputedStyle(document.getElementById('gs-map-compass')).visibility === 'hidden') falsch.push('Kompass bleibt nach dem Schliessen unsichtbar');
          return falsch;
        }, [K, JAGD, park('SNP')]);
        return falsch.length ? { ok: false, warum: falsch.join(' · ') } : { ok: true, info: '3 Antworten, Rechtecke gegen #gs-map' };
      } finally {
        await seite.setViewportSize({ width: 412, height: 915 });
        await seite.evaluate(() => { gsMap.closePopup(); gsMap.invalidateSize(false); });
      }
    },
  },
  {
    name: 'Ampel · Abmelden schliesst das Karten-Popup, ob die Abfrage läuft oder die Antwort steht',
    lauf: async (seite) => {
      await karte(seite);
      const r = await seite.evaluate(async ([kanton, snp]) => {
        const aus = {};
        try {
          window._gsFetch = async () => window.__antwort([kanton, snp]);
          let pop = await window.__tipp(46.5, 7.5);
          pop.querySelector('#gs-dih-btn').click(); await window.__warte();
          _gsAbmeldenFenster();
          aus.antwort = gsMap._popup.isOpen();
          window._gsFetch = () => new Promise(() => {});
          pop = await window.__tipp(46.6, 7.6);
          pop.querySelector('#gs-dih-btn').click();
          gsClearUserDataKeys();
          aus.laeuft = gsMap._popup.isOpen();
        } finally { window._gsFetch = window.__dihEcht; }
        return aus;
      }, [K, park('SNP')]);
      return !r.antwort && !r.laeuft ? { ok: true, info: '2 Lagen' } : { ok: false, warum: 'Popup bleibt offen: ' + JSON.stringify(r) };
    },
  },
];
