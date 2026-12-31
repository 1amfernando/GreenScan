// node md.js <App> <Datei>: was die Mundart-Lesart und die Er-Form aus einem Satz machen
const path=require('path'),fs=require('fs'),{chromium}=require('playwright');
(async()=>{const L=fs.readFileSync(process.argv[3],'utf8').split('\n').filter(s=>s.trim()&&s[0]!=='#');const b=await chromium.launch(),p=await(await b.newContext()).newPage();
await p.route('**/*',r=>r.request().url().startsWith('file:')?r.continue():r.abort());await p.goto('file://'+path.resolve(process.argv[2])+'/index.html',{waitUntil:'domcontentloaded'});
await p.waitForFunction(()=>typeof _gsNotfallStufe==='function'&&DB.length>4000,null,{timeout:60000});
(await p.evaluate(L=>L.map(s=>{const t=s.toLowerCase(),m=_gsMundart(t);return s+'\n     md: '+m+'\n     er: '+_gsNotfallErForm(t,false)+' | '+_gsNotfallErForm(m,true)+'\n     tx: '+_gsNotfallText(t).replace(_gsNotfallRegeln().verneint,' [-] ');}),L)).forEach(x=>console.log(x));await b.close();})();
