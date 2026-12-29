// Startet die App aus einem Arbeitsbaum DIR (git worktree) unter https://green-scan.ch ohne Netz; Aufruf: await start(DIR).
const { chromium } = require(process.env.GS_PW);
const fs = require('fs'), path = require('path');
const MIME = { html:'text/html', js:'text/javascript', css:'text/css', json:'application/json', png:'image/png', svg:'image/svg+xml', webp:'image/webp', woff2:'font/woff2', ico:'image/x-icon', mjs:'text/javascript' };
exports.start = async function (DIR, opts) {
  opts = opts || {};
  const SEED = require(path.join(DIR, 'scripts/_seed.js'));
  const br = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const ctx = await br.newContext({ viewport: { width: opts.w || 390, height: opts.h || 800 }, serviceWorkers: 'block', deviceScaleFactor: 1, geolocation: { latitude: 47.37, longitude: 8.54 }, permissions: ['geolocation'] });
  const p = await ctx.newPage();
  const errs = [], cons = [], reqs = [];
  p.on('pageerror', e => errs.push(String(e.message).slice(0, 300)));
  p.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') cons.push(m.type() + ': ' + m.text().slice(0, 200)); });
  await p.route('**', async r => {
    const req = r.request(); const u = new URL(req.url());
    if (u.origin === 'https://api3.geo.admin.ch' && opts.swisstopo) { reqs.push({ url: req.url(), method: req.method(), body: req.postData() }); return opts.swisstopo(r, req); }
    if (u.origin !== 'https://green-scan.ch') { reqs.push({ url: req.url(), method: req.method(), blocked: true, body: req.postData() }); return r.abort(); }
    let f = path.join(DIR, decodeURIComponent(u.pathname === '/' ? '/index.html' : u.pathname));
    if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) return r.fulfill({ status: 404, body: '' });
    r.fulfill({ status: 200, contentType: MIME[f.split('.').pop()] || 'application/octet-stream', body: fs.readFileSync(f) });
  });
  await p.addInitScript(SEED);
  if (opts.init) await p.addInitScript(opts.init, opts.initArg);
  await p.goto('https://green-scan.ch/');
  await p.waitForFunction(() => window.DB && DB.length > 100 && typeof gsTrackOpenList === 'function', null, { timeout: 60000 });
  await p.waitForTimeout(1500);
  return { br, ctx, p, errs, cons, reqs };
};
