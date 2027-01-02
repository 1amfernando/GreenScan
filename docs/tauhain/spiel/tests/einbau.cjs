// Einbau in GreenScan: das Repo wird wie beim Hoster ausgeliefert (CSP aus _headers, Ordner → index.html).
// Menü → Spiel → offline neu laden → zurück → Abmelden: Spielstand bleibt. `node tests/einbau.cjs`
const {chromium}=require('playwright'),fs=require('fs'),path=require('path'),http=require('http'),assert=require('assert')
const W=path.resolve(__dirname,'../../../..'),csp=fs.readFileSync(W+'/_headers','utf8').match(/Content-Security-Policy:\s*(.+)/)[1].replace(/;\s*upgrade-insecure-requests/,'')
const TYP={'.html':'text/html; charset=utf-8','.js':'text/javascript','.css':'text/css','.json':'application/json','.woff2':'font/woff2','.png':'image/png','.webp':'image/webp','.svg':'image/svg+xml'}
const server=http.createServer((q,r)=>{let p=decodeURIComponent(q.url.split('?')[0]);if(p.endsWith('/'))p+='index.html';const f=path.join(W,p)
 if(!f.startsWith(W)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);return r.end()}
 r.writeHead(200,{'Content-Type':TYP[path.extname(f)]||'application/octet-stream','Content-Security-Policy':csp});r.end(fs.readFileSync(f))})
;(async()=>{
 await new Promise(ok=>server.listen(0,'127.0.0.1',ok));const basis='http://127.0.0.1:'+server.address().port
 const browser=await chromium.launch(),context=await browser.newContext({viewport:{width:390,height:844},reducedMotion:'reduce'})
 await context.route(u=>!u.href.startsWith(basis)&&!/^(data|blob):/.test(u.href),r=>r.abort())
 const page=await context.newPage(),fehler=[],csp_=[]
 page.on('console',m=>{const t=m.text();if(/Content Security Policy/.test(t)&&page.url().includes('/tauhain/'))csp_.push(t)})
 page.on('pageerror',e=>{if(page.url().includes('/tauhain/'))fehler.push(e.message)})
 const spiel=async()=>{await page.waitForSelector('#loading',{state:'hidden',timeout:60000});assert.match(page.url(),/\/assets\/tauhain\/1\/$/)}
 await page.goto(basis+'/index.html',{waitUntil:'domcontentloaded'})
 await page.waitForFunction(()=>typeof gsTauhainOeffnen==='function'&&document.getElementById('mi-tauhain'),null,{timeout:60000})
 await page.evaluate(()=>navigator.serviceWorker.register('/sw.js').then(()=>navigator.serviceWorker.ready))
 await page.waitForFunction(async()=>{for(const k of await caches.keys())if(await (await caches.open(k)).match('/assets/tauhain/1/'))return true;return false},null,{timeout:60000,polling:500})
 await page.evaluate(()=>document.getElementById('mi-tauhain').click());await spiel()
 const kopf=await page.textContent('.player');assert.match(kopf,/Tauhain/)
 const stand=await page.evaluate(()=>localStorage.getItem('greenscan.tauhain.v2'));assert.ok(stand,'gespeichert')
 // Offline: die Spielseite, nicht die App-Shell.
 await context.setOffline(true);await page.reload({waitUntil:'domcontentloaded'});await spiel();await context.setOffline(false)
 await page.click('[data-action="backApp"]');await page.waitForFunction(()=>typeof gsClearUserDataKeys==='function',null,{timeout:60000})
 assert.equal(new URL(page.url()).pathname,'/')
 // Abmelden räumt Nutzerdaten, der Garten bleibt.
 const nach=await page.evaluate(()=>{localStorage.setItem('gs_pflanzen_stimme','u1');gsClearUserDataKeys();return [localStorage.getItem('gs_pflanzen_stimme'),localStorage.getItem('greenscan.tauhain.v2')]})
 assert.equal(nach[0],null);assert.ok(nach[1],'Spielstand nach Abmelden')
 await page.evaluate(()=>gsTauhainOeffnen());await spiel()
 assert.deepEqual(fehler,[]);assert.deepEqual(csp_,[])
 await browser.close();server.close();console.log('Einbau in Ordnung')
})().catch(e=>{console.error(e);process.exit(1)})
