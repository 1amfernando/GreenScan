// fährt einzelne reine Seiten-Fälle aus scan_check.js: node fahr.js <App-Ordner> <N1n,N1i,…>
const fs=require('fs'),path=require('path'),{chromium}=require('playwright');
const q=fs.readFileSync('/tmp/claude-0/s/470543910103/scratchpad/r9/scan_neu.js','utf8');
(async()=>{const b=await chromium.launch(),p=await(await b.newContext()).newPage();await p.route('**/*',r=>r.request().url().startsWith('file:')?r.continue():r.abort());
await p.goto('file://'+path.resolve(process.argv[2])+'/index.html',{waitUntil:'domcontentloaded'});await p.waitForFunction(()=>typeof _gsNotfallStufe==='function'&&DB.length>4000,null,{timeout:60000});
for(const n of process.argv[3].split(',')){const i=q.indexOf("name: '"+n+' ');if(i<0){console.log(n+': nicht gefunden');continue;}
 const l=q.indexOf('lauf:',i),e=q.indexOf('\n  },\n',l);let src=q.slice(l+5,e).trim().replace(/,$/,'');
 const t0=Date.now();try{const r=await p.evaluate('('+src+')()');console.log((r.ok?'GRUEN ':'ROT   ')+n+' · '+(r.ok?r.info:r.warum)+'  ['+(Date.now()-t0)+' ms]');}catch(x){console.log('FEHLER '+n+': '+x.message.split('\n')[0]);}}
await b.close();})();
