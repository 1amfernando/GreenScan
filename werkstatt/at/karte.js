// Kartenbild einer Ansicht: nur die Zeichenfläche, ohne Knöpfe. node karte.js <worktree> <szene> <ziel.png> [kamera=abstand,winkel,hoehe] [t] [folge]
const { chromium } = require('/opt/node22/lib/node_modules/playwright'), path = require('path');
(async () => {
  const [W, szene, ziel, kamera, t, folge] = process.argv.slice(2), br = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), p = await br.newPage({ viewport: { width: 960, height: 720 }, deviceScaleFactor: 1 });
  const q = new URLSearchParams({ szene, sprache: 'de', still: '1', stufe: '2', dpr: '1' }); await p.goto('file://' + path.join(W, 'scripts/atelier/buehne.html') + '?' + q); await p.waitForFunction(() => window.__bereit, null, { timeout: 60000 });
  await p.evaluate(([k, f]) => { const A = GSAtelier; if (k) { const x = k.split(',').map(Number), o = { abstand: x[0] || undefined, winkel: isNaN(x[1]) ? undefined : x[1], hoehe: isNaN(x[2]) ? undefined : x[2] }; if (x.length > 5) o.auf = x.slice(3, 6); A._tu('kamera', o); } if (f) A._tu('folge', f); }, [kamera || '', folge || '']);
  await p.evaluate((t) => GSAtelier._still(t), Number(t || 4)); await p.waitForTimeout(350); await p.evaluate(() => GSAtelier._still(0));
  await p.addStyleTag({ content: '#gs-atelier *{visibility:hidden!important}#gs-atelier canvas{visibility:visible!important}' }); console.log(JSON.stringify(await p.evaluate(() => { const z = GSAtelier._pruef(), c = document.querySelector('#gs-atelier canvas').getBoundingClientRect(); return { kamera: z.kamera, fehler: z.fehler, canvas: [c.width, c.height] }; })));
  await p.screenshot({ path: ziel }); await br.close();
})();
