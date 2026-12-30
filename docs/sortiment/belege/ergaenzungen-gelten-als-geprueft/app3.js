// Dritter Lauf: drei Artseiten, bei denen der EIGENE Warntext des Eintrags „nicht belegt“ sagt, die Plakette aber „✅ Ungiftig“. Nur lesend.
const path = require('path'), fs = require('fs');
const { chromium } = require('/opt/node22/lib/node_modules/playwright');
const REPO = '/home/user/GreenScan';
const SEED = require(path.join(REPO, 'scripts', '_seed.js'));
(async () => {
  const br = await chromium.launch(); const ctx = await br.newContext({ viewport: { width: 390, height: 844 } }); const p = await ctx.newPage();
  await p.route('**', (r) => (r.request().url().startsWith('file:') ? r.continue() : r.abort()));
  await p.addInitScript(SEED);
  await p.goto('file://' + path.join(REPO, 'index.html'), { waitUntil: 'domcontentloaded', timeout: 120000 });
  await p.waitForFunction(() => typeof gsMatchScanToDb === 'function' && window.DB && window.DB.length > 4000, null, { timeout: 60000 });
  await p.waitForTimeout(4500);
  const aus = {};
  for (const id of ['HP617', 'HP498', 'HP452', 'G048']) {
    aus[id] = await p.evaluate(async (id) => {
      openDetail(id); await new Promise((r) => setTimeout(r, 700));
      const el = document.getElementById('detail-modal'); const s = DB.find((x) => x.id === id);
      const quiz = _gsQuizArt(s) ? (s.tox === 0 ? 'Nicht giftig ✅ gilt als richtig' : 'im Pool, Stufe ' + s.tox) : 'nicht im Pool';
      return { name: s.name, lat: s.lat, tox: s.tox, edible: s.edible, warning: s.warning, bookRef: s.bookRef || '', quiz, kopf: el.innerText.replace(/\n{2,}/g, '\n').slice(0, 330) };
    }, id);
    await p.screenshot({ path: path.join(__dirname, 'artseite-' + id + '.png') });
  }
  fs.writeFileSync(path.join(__dirname, 'app3.out.json'), JSON.stringify(aus, null, 1)); await br.close(); console.log(JSON.stringify(aus, null, 1));
})().catch((e) => { console.error('ABBRUCH', e); process.exit(1); });
