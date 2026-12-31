// node prob.js <app> <Datei oder „-“ für stdin> — Stufe | wen | Nummernfolge | Satz
const fs=require('fs'),path=require('path'),{chromium}=require('playwright');const L=fs.readFileSync(process.argv[3]==='-'?0:process.argv[3],'utf8').split('\n').map(s=>s.trim()).filter(s=>s&&!s.startsWith('#'));
(async()=>{const b=await chromium.launch(),p=await(await b.newContext()).newPage();await p.route('**/*',r=>r.request().url().startsWith('file:')?r.continue():r.abort());p.on('pageerror',e=>console.log('FEHLER',e.message));
await p.goto('file://'+path.resolve(process.argv[2])+'/index.html',{waitUntil:'domcontentloaded'});await p.waitForFunction(()=>typeof _gsNotfallStufe==='function'&&DB.length>4000,null,{timeout:60000});
const R=await p.evaluate((L)=>L.map((s)=>{const N=GS_NOTFALL_NUMMERN,x=_gsNotfallSatz(s);return [_gsNotfallStufe(s.toLowerCase()),_gsNotfallWen(s)||'-',[N.notruf,N.tox,N.eu].map(n=>[x.search(new RegExp('(?<![0-9])'+n+'(?![0-9])')),n]).filter(y=>y[0]>=0).sort((a,b)=>a[0]-b[0]).map(y=>y[1]).join(' ')];}),L);
L.forEach((s,i)=>console.log(R[i][0].padEnd(9)+R[i][1].padEnd(7)+R[i][2].padEnd(13)+s.slice(0,170)));await b.close();})();
