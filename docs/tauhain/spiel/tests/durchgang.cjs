// Ganzer Weg im Browser: alter Garten → Umzug → Kapitel 1 → Wiese → Besuch → neu geöffnet.
// `node tests/durchgang.cjs [bilderordner]` nach `npm run build`. Keine Netzanfrage ausser der Seite.
const {chromium}=require('playwright'),fs=require('fs'),assert=require('assert')
const html=fs.readFileSync(__dirname+'/../dist/index.html','utf8'),bilder=process.argv[2]
;(async()=>{
 const browser=await chromium.launch(),fehler=[],fremd=[]
 const context=await browser.newContext({viewport:{width:390,height:844},deviceScaleFactor:bilder?2:1,hasTouch:true,reducedMotion:'reduce'})
 await context.route('**/*',r=>{const u=r.request().url();if(u==='https://tauhain.test/')return r.fulfill({body:html,contentType:'text/html'});if(!/^(data|blob):/.test(u))fremd.push(u);r.abort()})
 const page=await context.newPage()
 page.on('pageerror',e=>fehler.push(e.message));page.on('console',m=>{if(m.type()==='error')fehler.push(m.text())})
 const now=Date.now(),alt={version:1,name:'Mein Hof',xp:1234,coins:99,wood:11,water:5,levels:{house:2,well:2,hive:1},beds:[{id:'sunflower',start:now-300000,end:now+300000,watered:true},null,{id:'strawberry',start:now-180000,end:now+180000,watered:true},null,null,null],open:5,found:['bee'],collection:['carrot','strawberry','lavender'],day:'2027-01-01',stats:{planted:9,harvested:7,watered:4,scans:0,visitors:1,days:3},daily:{missions:[{id:'harvest',value:0,claimed:false},{id:'water',value:0,claimed:false},{id:'plant',value:0,claimed:false}],chest:false,scan:false},trip:null,regenAt:now}
 const raw=JSON.stringify(alt)
 await context.addInitScript(raw=>{if(!localStorage.getItem('gesetzt')){localStorage.setItem('gesetzt','1');localStorage.setItem('greenscan.tauhain.v1',raw)}},raw)
 const stand=()=>page.evaluate(()=>({v1:localStorage.getItem('greenscan.tauhain.v1'),sicherung:localStorage.getItem('greenscan.tauhain.v1.sicherung'),v2:JSON.parse(localStorage.getItem('greenscan.tauhain.v2'))}))
 const klick=async a=>page.click((await page.isVisible("#sheet")?"#sheet ":"")+`[data-action="${a}"]:visible`)
 const bild=async n=>{if(bilder){await page.waitForTimeout(900);await page.screenshot({path:bilder+'/'+n+'.png'})}}
 // Jeder sichtbare Knopf in HUD, Markern und Fenster: mindestens 44×44 und im Bild (nur die neuen).
 const gross=async sel=>{for(const el of await page.$$(sel)){const b=await el.boundingBox();if(!b)continue;assert.ok(b.width>=44&&b.height>=44,sel+' zu klein: '+JSON.stringify(b));assert.ok(b.x>=0&&b.x+b.width<=page.viewportSize().width,sel+' ragt aus dem Bild: '+JSON.stringify(b))}}
 const start=async()=>{await page.goto('https://tauhain.test/');await page.waitForSelector('#loading',{state:'hidden'})}
 await start()
 let s=await stand();assert.equal(s.v1,raw,'V1 verändert');assert.equal(s.sicherung,raw,'Sicherung');assert.equal(s.v2.version,2);assert.equal(s.v2.name,'Mein Hof');assert.equal(s.v2.coins,99)
 assert.match(await page.textContent('.goal'),/Neu: Wildblumenwiese/);await bild('1-garten');await gross('.goal')
 await klick('chapter/wiese');await bild('2-kapitel');await klick('open/wiese')
 assert.match(await page.textContent('#sheet'),/Wildblumenwiese besuchen/);await klick('ort/wiese');await page.waitForSelector('.month')
 await bild('3-wiese-leer');await gross('.goal');await gross('.month button');await gross('#pins button')
 for(const [feld,id] of [[0,'W022'],[1,'P069'],[2,'P156']]){await klick('field/'+feld);if(!feld)await bild('4-saat');await klick(`wild/${feld}/${id}`)}
 await klick('bau');await bild('5-nisthilfe');await klick('nestBuild/hecke')
 await klick('month/4');await klick('month/3');assert.equal((await page.textContent('.month b')).trim(),'März');await klick('month/4')
 await klick('field/3');await klick('wild/3/P015');await klick('month/5');await klick('month/6')
 s=await stand();assert.deepEqual(s.v2.gebiete.wiese.fields,['W022','P069','P156','P015']);assert.deepEqual(s.v2.gebiete.wiese.bauten,['hecke']);assert.deepEqual([...s.v2.gebiete.wiese.guests].sort(),['bee','bumblebee','butterfly']);assert.equal(s.v2.gebiete.wiese.month,6)
 await page.waitForTimeout(3500);await bild('6-wiese-bluht');await gross('#pins button')
 await klick('guest/bumblebee');assert.match(await page.textContent('#sheet'),/Wildhecke/);await klick('close')
 const vorher=s.v2
 await page.reload();await page.waitForSelector('#loading',{state:'hidden'})
 s=await stand();assert.deepEqual(s.v2.gebiete.wiese,vorher.gebiete.wiese);assert.equal(s.v2.ort,'wiese');assert.equal(s.v2.coins,vorher.coins,'doppelt belohnt');assert.equal(s.v1,raw)
 assert.equal(await page.locator('.pin.guest').count(),3);assert.equal((await page.textContent('.month b')).trim(),'Juni')
 await klick('land');await bild('7-ziel');assert.match(await page.textContent('#sheet'),/Blütenpfad steht|Bienen verbinden/);await klick('close')
 await klick('album');await klick('visitors');assert.match(await page.textContent('#sheet'),/Hummel/);await klick('close')
 await klick('ort/garten');await page.waitForSelector('.quest');await bild('8-garten-mit-weg')
 assert.equal((await stand()).v2.ort,'garten')
 // Kapitel 3: Stufe 23 erreicht (Testvorgabe), Wald öffnen, ansiedeln, neu öffnen.
 await page.evaluate(()=>{const v=JSON.parse(localStorage.getItem('greenscan.tauhain.v2'));v.xp=2300;v.coins=300;v.wood=30;localStorage.setItem('greenscan.tauhain.v2',JSON.stringify(v))})
 await start();assert.match(await page.textContent('.goal'),/Neu: Wald/);await klick('chapter/wald');await klick('open/wald');await klick('ort/wald');await page.waitForSelector('.month')
 await gross('.travel');await klick('bau');await klick('nestBuild/totholz')
 for(const [feld,id] of [[0,'M038'],[1,'F012'],[2,'F040'],[3,'F002']]){await klick('field/'+feld);if(!feld)await bild('a-wald-saat');await klick(`wild/${feld}/${id}`)}
 await page.waitForTimeout(3500);await bild('b-wald-pilzpfad');await gross('#pins button')
 s=await stand();assert.equal(s.v2.gebiete.wald.done,true);assert.deepEqual([...s.v2.gebiete.wald.guests].sort(),['assel','beetle','snail'])
 await klick('month/8');await klick('month/7');await klick('month/6');await klick('month/5');await bild('c-wald-geflecht')
 await page.reload();await page.waitForSelector('#loading',{state:'hidden'});assert.equal((await stand()).v2.ort,'wald');assert.equal(await page.locator('.pin.guest').count(),3)
 await klick('map');await bild('d-orte');await klick('ort/garten');await page.waitForSelector('.quest')
 // schmal und quer
 for(const v of [{width:320,height:568},{width:844,height:390},{width:1280,height:800}]){await page.setViewportSize(v);await klick('map');await klick('ort/wiese');await page.waitForSelector('.month');await page.waitForTimeout(500);await gross('.goal');await gross('.month button');await bild('9-wiese-'+v.width);await klick('ort/garten');await page.waitForSelector('.quest')}
 assert.deepEqual(fehler,[]);assert.deepEqual(fremd,[])
 await browser.close();console.log('Durchgang in Ordnung')
})().catch(e=>{console.error(e);process.exit(1)})
