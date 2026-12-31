// node stufe.js <App-Ordner> <Satzdatei: eine Zeile je Satz, # = Titel>  → Stufe je Satz
const path = require('path'), fs = require('fs'), { chromium } = require('playwright');
(async () => {
  const ordner = path.resolve(process.argv[2]), saetze = fs.readFileSync(process.argv[3], 'utf8').split('\n').map(s => s.trim()).filter(Boolean);
  const b = await chromium.launch(), p = await (await b.newContext()).newPage();
  await p.route('**/*', r => r.request().url().startsWith('file:') ? r.continue() : r.abort());
  await p.goto('file://' + ordner + '/index.html', { waitUntil: 'domcontentloaded' });
  await p.waitForFunction(() => typeof _gsNotfallStufe === 'function' && typeof DB !== 'undefined' && DB.length > 4000, null, { timeout: 60000 });
  const e = await p.evaluate(l => l.map(s => s[0] === '#' ? s : [_gsNotfallStufe(s.toLowerCase()), s]), saetze);
  for (const x of e) console.log(typeof x === 'string' ? '\n' + x : String(typeof x[0] === 'object' && x[0] ? JSON.stringify(x[0]) : x[0]).padEnd(10) + ' ' + x[1]);
  await b.close();
})().catch(e => { console.error(e); process.exit(1); });
