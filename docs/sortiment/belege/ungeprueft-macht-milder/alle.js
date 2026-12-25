// Fuer ALLE ungeprueften Eintraege: was sagt das Pruefwerk bei "essbar, Stufe 0" der KI und brauchbarem Foto? Nur lesend.
const path = require('path'), fs = require('fs');
const { chromium } = require(process.env.GS_PW || '/opt/node22/lib/node_modules/playwright');
const REPO = '/home/user/GreenScan';
const SEED = require(path.join(REPO, 'scripts', '_seed.js'));
(async () => {
  let br; try { br = await chromium.launch(); } catch (e) { br = await chromium.launch({ executablePath: '/usr/bin/google-chrome' }); }
  const ctx = await br.newContext({ viewport: { width: 412, height: 915 } }); const p = await ctx.newPage();
  await p.route('**', (r) => (r.request().url().startsWith('file:') ? r.continue() : r.abort()));
  await p.addInitScript(SEED);
  await p.goto('file://' + path.join(REPO, 'index.html'), { waitUntil: 'domcontentloaded', timeout: 120000 });
  await p.waitForFunction(() => typeof gsMatchScanToDb === 'function' && window.DB && window.DB.length > 4000, null, { timeout: 60000 });
  await p.waitForTimeout(4500);
  const o = await p.evaluate(() => {
    const o = {}; const U = DB.filter((s) => s && s._unverified);
    const qual = { messbar: true, quality: 80, blur: 100, light: 68 };
    const zahl = {}, finden = {}, bsp = {};
    U.forEach((s) => {
      const res = { name: s.name, latin: s.lat, category: s.cat, edible: true, toxic: false, toxicity: 0, confidence: 92, alternatives: [] };
      const af = _gsScanArtFinden(res); const fk = af ? (af._nur_ungeprueft ? (af.art.id === s.id ? 'nur_ungeprueft_selbst' : 'nur_ungeprueft_anderer') : 'BELEG_geprueft') : 'kein_treffer';
      finden[fk] = (finden[fk] || 0) + 1;
      const pw = _gsScanPruefwerk(res, qual); const k = (pw.stufe && pw.stufe.label) + ' | ' + pw.regeln.filter((r) => r.id === 'art' || r.id === 'gift').map((r) => r.id + ':' + r.zustand).join(',');
      zahl[k] = (zahl[k] || 0) + 1; (bsp[k] = bsp[k] || []).length < 4 && bsp[k].push(s.id + ' ' + s.name + ' / ' + s.lat + (af && !af._nur_ungeprueft ? ' → ' + af.id + ' tox ' + af.tox : ''));
    });
    o.finden = finden; o.stufen = zahl; o.beispiele = bsp;
    // geprueft Geschwister der Gattung: was sagt die Liste selbst zur Gattung?
    const gatt = (g) => DB.filter((s) => s && !s._unverified && !s._eigen && String(s.lat || '').toLowerCase().indexOf(g + ' ') === 0).map((s) => s.id + ' ' + s.name + ' / ' + s.lat + ' tox ' + s.tox + (s.warning ? ' w: ' + String(s.warning).slice(0, 70) : ''));
    o.gattung = {}; ['nicotiana', 'fritillaria', 'narcissus', 'galanthus', 'coronilla', 'securigera', 'lathyrus', 'aesculus', 'tamus', 'dioscorea', 'gratiola', 'calla', 'lupinus', 'robinia', 'tulipa', 'iris'].forEach((g) => { o.gattung[g] = gatt(g).slice(0, 6); });
    // Schreibweisen, wie eine KI sie heute liefert
    const m = (n, l) => { const a = _gsScanArtFinden({ name: n, latin: l }); const pw = _gsScanPruefwerk({ name: n, latin: l, edible: true, toxic: false, toxicity: 0, confidence: 92, alternatives: [] }, qual); return (a ? (a._nur_ungeprueft ? 'NUR_UNGEPRUEFT ' + a.art.id + ' ' + a.art.lat : 'BELEG ' + a.id + ' ' + a.lat + ' tox ' + a.tox) : 'kein Treffer') + ' → ' + (pw.stufe && pw.stufe.label); };
    o.schreibweisen = { 'Virginischer Tabak/Nicotiana tabacum': m('Virginischer Tabak', 'Nicotiana tabacum'), 'Bauern-Tabak/Nicotiana rustica': m('Bauern-Tabak', 'Nicotiana rustica'), 'Kaiserkrone/Fritillaria imperialis': m('Kaiserkrone', 'Fritillaria imperialis'), 'Osterglocke/Narcissus pseudonarcissus': m('Osterglocke', 'Narcissus pseudonarcissus'),
      'Schneeglöckchen/Galanthus nivalis': m('Kleines Schneeglöckchen', 'Galanthus nivalis'), 'Robinie/Robinia pseudoacacia': m('Robinie', 'Robinia pseudoacacia'), 'Gnadenkraut/Gratiola officinalis': m('Gottes-Gnadenkraut', 'Gratiola officinalis'), 'Schmerwurz/Dioscorea communis': m('Schmerwurz', 'Dioscorea communis'), 'Schmerwurz/Tamus communis': m('Schmerwurz', 'Tamus communis'),
      'Sumpf-Calla/Calla palustris': m('Sumpf-Calla', 'Calla palustris'), 'Bunte Kronwicke/Securigera varia': m('Bunte Kronwicke', 'Securigera varia'), 'Garten-Tulpe/Tulipa gesneriana': m('Garten-Tulpe', 'Tulipa gesneriana'), 'Gelbe Lupine/Lupinus luteus': m('Gelbe Lupine', 'Lupinus luteus'), 'Giftbeere/Nicandra physalodes': m('Giftbeere', 'Nicandra physalodes'),
      'Froschlöffel/Alisma plantago-aquatica': m('Gewöhnlicher Froschlöffel', 'Alisma plantago-aquatica'), 'Bärentraube/Arctostaphylos uva-ursi': m('Echte Bärentraube', 'Arctostaphylos uva-ursi') };
    // schlechte Bildgrundlage / keine Messung: bleibt der Unterschied?
    const pwq = (l, q) => { const pw = _gsScanPruefwerk({ name: 'x', latin: l, edible: true, toxic: false, toxicity: 0, confidence: 92, alternatives: [] }, q); return pw.stufe && pw.stufe.label; };
    o.bildgrundlage = { tabak_gut: pwq('Nicotiana tabacum', qual), tabak_schlecht: pwq('Nicotiana tabacum', { messbar: true, quality: 30, blur: 20, light: 30 }), tabak_ohne: pwq('Nicotiana tabacum', null), keine_gut: pwq('Zzzphyto testiana', qual), keine_schlecht: pwq('Zzzphyto testiana', { messbar: true, quality: 30, blur: 20, light: 30 }), keine_ohne: pwq('Zzzphyto testiana', null) };
    return o;
  });
  fs.writeFileSync(path.join(__dirname, 'alle.out.json'), JSON.stringify(o, null, 1));
  console.log(JSON.stringify(o, null, 1));
  await br.close();
})().catch((e) => { console.error('ABBRUCH', e); process.exit(1); });
